'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { parseUnits, zeroAddress } from 'viem';
import { useHanumPay } from '@/lib/hanumpay-store';
import {
  DEPLOYED_CONTRACTS,
  sendWalletWriteContract,
  shortenAddress,
} from '@/lib/qday';
import {
  AGENT_SESSION_VAULT_ABI,
  PAK_JOKO_SUPPLIER_ADDRESS,
} from '@/lib/x402-protocol';
import { COPY, formatTusd8Plain } from '../copy';
import { mapVaultError } from '../errors';
import type { SpendCardHolder } from '../_hooks/useSpendCards';
import { SpendCard } from './SpendCard';

function safeParseTusd8(input: string): bigint {
  const cleaned = input.trim();
  if (!cleaned || Number.isNaN(Number(cleaned)) || Number(cleaned) < 0) {
    return BigInt(0);
  }
  try {
    return parseUnits(cleaned, 6);
  } catch {
    return BigInt(0);
  }
}

export function CardComposer(props: {
  allowance: bigint;
  approving: boolean;
  serverAgentWallet: `0x${string}` | null;
  hasExistingCards: boolean;
  onApproveVault: (amountRaw: bigint) => Promise<`0x${string}`>;
  onCreated: () => Promise<void>;
  onCancel?: () => void;
}) {
  const {
    allowance,
    approving,
    serverAgentWallet,
    hasExistingCards,
    onApproveVault,
    onCreated,
    onCancel,
  } = props;

  const { wallet, identities, resolveERC8004OnChain } = useHanumPay();

  const [holder, setHolder] = useState<SpendCardHolder>('self');
  const [pinMode, setPinMode] = useState<'pinned' | 'any'>('pinned');
  const [supplierHandle, setSupplierHandle] = useState<string>(
    'Pak Joko Distributor'
  );
  const [resolvedSupplier, setResolvedSupplier] = useState<`0x${string}` | null>(
    PAK_JOKO_SUPPLIER_ADDRESS
  );
  const [resolving, setResolving] = useState<boolean>(false);
  const [maxPerTxInput, setMaxPerTxInput] = useState<string>('1.00');
  const [dailyLimitInput, setDailyLimitInput] = useState<string>('2.00');
  const [durationSeconds, setDurationSeconds] = useState<number>(3600);
  const [requireOfficial, setRequireOfficial] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowSec, setNowSec] = useState<number>(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = window.setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const registeredSuppliers = useMemo(
    () => identities.filter((id) => id.category === 'supplier' && id.active),
    [identities]
  );

  const maxPerTxRaw = safeParseTusd8(maxPerTxInput);
  const dailyLimitRaw = safeParseTusd8(dailyLimitInput);

  const needsApproveStep =
    dailyLimitRaw > BigInt(0) && allowance < dailyLimitRaw;

  const targetAgent =
    holder === 'server' && serverAgentWallet
      ? serverAgentWallet
      : wallet.address;

  const targetSupplier: `0x${string}` | null =
    pinMode === 'any' ? zeroAddress : resolvedSupplier;

  const disabledReason: string | null = useMemo(() => {
    if (approving || creating) return COPY.composer.reasons.busy;
    if (maxPerTxRaw <= BigInt(0) || dailyLimitRaw <= BigInt(0)) {
      return COPY.composer.reasons.invalidAmounts;
    }
    if (maxPerTxRaw > dailyLimitRaw) {
      return COPY.composer.reasons.perTxExceedsDaily;
    }
    if (pinMode === 'pinned' && !resolvedSupplier) {
      return COPY.composer.reasons.unresolvedSupplier;
    }
    return null;
  }, [
    approving,
    creating,
    dailyLimitRaw,
    maxPerTxRaw,
    pinMode,
    resolvedSupplier,
  ]);

  async function handleResolveHandle() {
    const trimmed = supplierHandle.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'pak joko distributor') {
      setResolvedSupplier(PAK_JOKO_SUPPLIER_ADDRESS);
      setErrorMsg(null);
      return;
    }

    setResolving(true);
    setErrorMsg(null);
    try {
      const res = await resolveERC8004OnChain(trimmed);
      if (res.found && res.wallet) {
        setResolvedSupplier(res.wallet);
      } else {
        setResolvedSupplier(null);
        setErrorMsg(`Supplier "${trimmed}" belum terdaftar di ERC-8004.`);
      }
    } finally {
      setResolving(false);
    }
  }

  async function handlePrimaryAction(e: React.FormEvent) {
    e.preventDefault();
    if (!wallet.address || disabledReason) return;
    setErrorMsg(null);

    if (needsApproveStep) {
      try {
        await onApproveVault(dailyLimitRaw);
      } catch (err) {
        setErrorMsg(mapVaultError(err).message);
      }
      return;
    }

    if (!targetAgent || !targetSupplier) return;

    setCreating(true);
    try {
      await sendWalletWriteContract({
        account: wallet.address,
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'createSession',
        args: [
          targetAgent,
          targetSupplier,
          maxPerTxRaw,
          dailyLimitRaw,
          BigInt(durationSeconds),
          requireOfficial,
        ],
      });
      await onCreated();
    } catch (err) {
      setErrorMsg(mapVaultError(err).message);
    } finally {
      setCreating(false);
    }
  }

  const previewExpiresAt = nowSec + durationSeconds;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <form
        onSubmit={handlePrimaryAction}
        className="rounded-[24px] border border-[#ECEEF0] bg-white p-6 shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)] space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#15171A]">
              {COPY.composer.heading}
            </h2>
            <p className="mt-1 text-xs text-[#5B636C]">
              {needsApproveStep
                ? COPY.composer.stepApprove
                : allowance >= dailyLimitRaw && dailyLimitRaw > BigInt(0)
                  ? COPY.composer.stepSingle
                  : COPY.composer.stepCreate}
            </p>
          </div>

          {hasExistingCards && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-[12px] border border-[#ECEEF0] px-3 py-1.5 text-xs font-semibold text-[#5B636C] hover:text-[#15171A] cursor-pointer"
            >
              {COPY.composer.cancelComposerBtn}
            </button>
          )}
        </div>

        {/* Holder selection */}
        <div className="space-y-1.5 text-xs">
          <label className="block font-medium text-[#15171A]">
            {COPY.composer.holderLabel}
          </label>
          <select
            value={holder}
            onChange={(e) => setHolder(e.target.value as SpendCardHolder)}
            className="w-full rounded-[12px] border border-[#ECEEF0] bg-[#EEF0F2]/60 px-3.5 py-2.5 text-xs font-medium text-[#15171A]"
          >
            <option value="self">
              {COPY.composer.holderSelfOption(
                shortenAddress(wallet.address ?? '')
              )}
            </option>
            {serverAgentWallet && (
              <option value="server">
                {COPY.composer.holderServerOption(
                  shortenAddress(serverAgentWallet)
                )}
              </option>
            )}
          </select>
        </div>

        {/* Supplier target */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <label className="font-medium text-[#15171A]">
              {COPY.composer.supplierLabel}
            </label>
            <div className="inline-flex rounded-[12px] bg-[#EEF0F2] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setPinMode('pinned')}
                className={`rounded-[10px] px-2.5 py-1 font-medium cursor-pointer ${
                  pinMode === 'pinned'
                    ? 'bg-white text-[#15171A]'
                    : 'text-[#5B636C]'
                }`}
              >
                Supplier tertentu
              </button>
              <button
                type="button"
                onClick={() => setPinMode('any')}
                className={`rounded-[10px] px-2.5 py-1 font-medium cursor-pointer ${
                  pinMode === 'any'
                    ? 'bg-white text-[#15171A]'
                    : 'text-[#5B636C]'
                }`}
              >
                {COPY.composer.supplierAnyOption}
              </button>
            </div>
          </div>

          {pinMode === 'pinned' && (
            <>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={supplierHandle}
                  onChange={(e) => {
                    setSupplierHandle(e.target.value);
                    setResolvedSupplier(null);
                  }}
                  placeholder={COPY.composer.supplierHandlePlaceholder}
                  className="flex-1 rounded-[12px] border border-[#ECEEF0] bg-[#EEF0F2]/60 px-3.5 py-2.5 text-xs text-[#15171A]"
                />
                <button
                  type="button"
                  disabled={resolving || !supplierHandle.trim()}
                  onClick={handleResolveHandle}
                  className="rounded-[12px] border border-[#ECEEF0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#15171A] hover:bg-[#EEF0F2]/50 disabled:opacity-50 cursor-pointer"
                >
                  {resolving
                    ? COPY.composer.resolvingBtn
                    : COPY.composer.resolveBtn}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSupplierHandle('Pak Joko Distributor');
                    setResolvedSupplier(PAK_JOKO_SUPPLIER_ADDRESS);
                    setErrorMsg(null);
                  }}
                  className="rounded-full bg-[#E3F3EA] px-2.5 py-1 text-[11px] font-medium text-[#16733F] cursor-pointer"
                >
                  Pak Joko Distributor
                </button>
                {registeredSuppliers
                  .filter(
                    (s) => s.name.toLowerCase() !== 'pak joko distributor'
                  )
                  .map((sup) => (
                    <button
                      key={sup.name}
                      type="button"
                      onClick={() => {
                        setSupplierHandle(sup.name);
                        setResolvedSupplier(sup.wallet);
                        setErrorMsg(null);
                      }}
                      className="rounded-full bg-[#E3F3EA] px-2.5 py-1 text-[11px] font-medium text-[#16733F] cursor-pointer"
                    >
                      {sup.name}
                    </button>
                  ))}
              </div>

              {resolvedSupplier && (
                <p className="text-[11px] text-[#16733F]">
                  Terdaftar ERC-8004 ·{' '}
                  <span className="font-mono">
                    {shortenAddress(resolvedSupplier)}
                  </span>
                </p>
              )}
            </>
          )}
        </div>

        {/* Spend limits + duration */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <label className="block space-y-1">
            <span className="font-medium text-[#15171A]">
              {COPY.composer.maxPerTxLabel}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={maxPerTxInput}
              onChange={(e) => setMaxPerTxInput(e.target.value)}
              className="w-full rounded-[12px] border border-[#ECEEF0] bg-[#EEF0F2]/60 px-3 py-2.5 text-xs font-medium text-[#15171A] tabular-nums"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-[#15171A]">
              {COPY.composer.dailyLimitLabel}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={dailyLimitInput}
              onChange={(e) => setDailyLimitInput(e.target.value)}
              className="w-full rounded-[12px] border border-[#ECEEF0] bg-[#EEF0F2]/60 px-3 py-2.5 text-xs font-medium text-[#15171A] tabular-nums"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-[#15171A]">
              {COPY.composer.durationLabel}
            </span>
            <select
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(Number(e.target.value))}
              className="w-full rounded-[12px] border border-[#ECEEF0] bg-[#EEF0F2]/60 px-3 py-2.5 text-xs font-medium text-[#15171A]"
            >
              {COPY.composer.durationOptions.map((opt) => (
                <option key={opt.seconds} value={opt.seconds}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Official Aevum registry toggle */}
        <label className="flex items-center gap-2.5 rounded-[16px] bg-[#EEF0F2]/70 p-3 text-xs text-[#15171A] cursor-pointer">
          <input
            type="checkbox"
            checked={requireOfficial}
            onChange={(e) => setRequireOfficial(e.target.checked)}
            className="h-4 w-4 rounded accent-[#2448D8]"
          />
          <span>{COPY.composer.officialRegistryLabel}</span>
        </label>

        {/* Allowance summary when step 1 is needed */}
        {needsApproveStep && (
          <div className="rounded-[16px] border border-[#ECEEF0] bg-[#EEF0F2]/60 p-3.5 text-xs text-[#5B636C]">
            <p>
              Izin vault saat ini{' '}
              <strong className="text-[#15171A] tabular-nums">
                {formatTusd8Plain(allowance)} tUSD8
              </strong>
              , sedangkan batas harian kartu{' '}
              <strong className="text-[#15171A] tabular-nums">
                {formatTusd8Plain(dailyLimitRaw)} tUSD8
              </strong>
              .
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-[16px] border border-[#F3C4C4] bg-rose-50 px-4 py-3 text-xs text-[#15171A]">
            {errorMsg}
          </div>
        )}

        {/* Primary two-step button + mandatory visible reason when disabled */}
        <div className="space-y-2">
          <button
            type="submit"
            disabled={Boolean(disabledReason)}
            className="w-full min-h-[44px] rounded-[14px] bg-[#2448D8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D3BB8] disabled:opacity-50 cursor-pointer"
          >
            {approving
              ? COPY.allowanceGate.approvingBtn
              : creating
                ? COPY.composer.creatingBtn
                : needsApproveStep
                  ? COPY.composer.approveActionBtn
                  : COPY.composer.createActionBtn}
          </button>

          {disabledReason && (
            <p className="text-xs text-[#5B636C]">{disabledReason}</p>
          )}
        </div>
      </form>

      <SpendCard
        preview={{
          maxPerTx: maxPerTxRaw,
          dailyLimit: dailyLimitRaw,
          allowedSupplier: targetSupplier,
          pinnedSupplierHandle:
            pinMode === 'any' ? null : supplierHandle.trim() || null,
          requireOfficialERC8004: requireOfficial,
          expiresAtUnix: previewExpiresAt,
          holder,
          agentAddress: targetAgent,
        }}
      />
    </div>
  );
}
