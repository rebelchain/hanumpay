'use client';

import React, { useState } from 'react';
import { zeroAddress } from 'viem';
import { shortenAddress } from '@/lib/qday-constants';
import {
  computeNextUtcMidnightWib,
  COPY,
  formatMinutesLeft,
  formatTusd8Plain,
  formatWibTime,
} from '../copy';
import type {
  SpendCardData,
  SpendCardHolder,
  SpendCardStatus,
} from '../_hooks/useSpendCards';

export interface SpendCardPreviewValues {
  maxPerTx: bigint;
  dailyLimit: bigint;
  allowedSupplier: `0x${string}` | null;
  pinnedSupplierHandle: string | null;
  requireOfficialERC8004: boolean;
  expiresAtUnix: number;
  holder: SpendCardHolder;
  agentAddress: `0x${string}` | null;
}

export function SpendCard(props: {
  card?: SpendCardData | null;
  preview?: SpendCardPreviewValues;
  allCards?: SpendCardData[];
  nowUnixSec?: number;
  revoking?: boolean;
  onRevoke?: (sessionId: `0x${string}`) => Promise<void>;
  onSelectCard?: (sessionId: `0x${string}`) => void;
  onRequestNewCard?: () => void;
}) {
  const {
    card,
    preview,
    allCards = [],
    nowUnixSec,
    revoking = false,
    onRevoke,
    onSelectCard,
    onRequestNewCard,
  } = props;

  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const isPreview = Boolean(preview && !card);
  const status: SpendCardStatus = card?.status ?? 'active';
  const dimmed = status === 'expired';

  const maxPerTx = card?.maxPerTx ?? preview?.maxPerTx ?? BigInt(0);
  const dailyLimit = card?.dailyLimit ?? preview?.dailyLimit ?? BigInt(0);
  const spentToday = card?.spentToday ?? BigInt(0);
  const allowedSupplier =
    card?.allowedSupplier ?? preview?.allowedSupplier ?? zeroAddress;
  const pinnedHandle =
    card?.pinnedSupplierHandle ?? preview?.pinnedSupplierHandle ?? null;
  const requireOfficial =
    card?.requireOfficialERC8004 ?? preview?.requireOfficialERC8004 ?? false;
  const expiresAtSec = card ? Number(card.expiresAt) : (preview?.expiresAtUnix ?? 0);
  const holder: SpendCardHolder = card?.holder ?? preview?.holder ?? 'self';
  const agentAddr = card?.agent ?? preview?.agentAddress ?? null;

  const meterRatio =
    dailyLimit > BigInt(0)
      ? Math.min(100, Math.max(0, (Number(spentToday) / Number(dailyLimit)) * 100))
      : 0;

  const hhmm = formatWibTime(expiresAtSec);
  const minsLeft = formatMinutesLeft(expiresAtSec, nowUnixSec);
  const nextReset = computeNextUtcMidnightWib(nowUnixSec);

  const isOpenSupplier =
    !allowedSupplier || allowedSupplier === zeroAddress;

  const statusText =
    status === 'revoked'
      ? COPY.spendCard.statusRevoked
      : status === 'expired'
        ? COPY.spendCard.statusExpired
        : COPY.spendCard.statusActive;

  const statusClasses =
    status === 'revoked'
      ? 'bg-[#2C3136] text-[#FFB4A8]'
      : status === 'expired'
        ? 'bg-[#2C3136] text-[#D0D5DB]'
        : 'bg-[#E3F3EA] text-[#16733F]';

  const otherCards = allCards.filter((c) => c.sessionId !== card?.sessionId);

  return (
    <aside
      className={`rounded-[24px] bg-[#15171A] p-6 text-white shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)] transition-opacity ${
        dimmed ? 'opacity-75' : ''
      }`}
    >
      {/* Top status row */}
      <div className="flex items-center justify-between gap-2">
        <span
          data-testid="session-status-pill"
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusClasses}`}
        >
          {isPreview ? COPY.composer.previewBadge : statusText}
        </span>

        {card && (
          <span className="font-mono text-xs text-[#9AA2AC]">
            {shortenAddress(card.sessionId)}
          </span>
        )}
      </div>

      {/* Daily spend & meter */}
      <div className="mt-5">
        <p className="text-sm font-medium text-white tabular-nums">
          {COPY.spendCard.spentToday(
            formatTusd8Plain(spentToday),
            formatTusd8Plain(dailyLimit)
          )}
        </p>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#2C3136]">
          <div
            className="h-full rounded-full bg-[#7EE2A8] transition-all"
            style={{ width: `${meterRatio}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-[#9AA2AC]">
          {COPY.spendCard.resetHint(nextReset.label)}
        </p>
      </div>

      {/* Specification rows */}
      <dl className="mt-5 space-y-2.5 border-t border-[#2C3136] pt-4 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#9AA2AC]">{COPY.spendCard.rowMaxPerNota}</dt>
          <dd className="font-semibold text-white tabular-nums">
            {formatTusd8Plain(maxPerTx)} tUSD8
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#9AA2AC]">
            {isOpenSupplier
              ? COPY.spendCard.rowAllRegistered
              : COPY.spendCard.rowOnlyTo(pinnedHandle ?? 'supplier')}
          </dt>
          <dd className="font-mono text-[#D0D5DB]">
            {isOpenSupplier ? '0x0000…0000' : shortenAddress(allowedSupplier)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#9AA2AC]">
            {COPY.spendCard.rowOfficialRegistry}
          </dt>
          <dd className="font-medium text-white">
            {requireOfficial ? COPY.spendCard.yes : COPY.spendCard.no}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#9AA2AC]">{COPY.spendCard.rowValidUntil}</dt>
          <dd className="font-medium text-white tabular-nums">
            {status === 'expired'
              ? COPY.spendCard.expiredValue(hhmm)
              : COPY.spendCard.validUntilValue(hhmm, minsLeft)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#9AA2AC]">{COPY.spendCard.rowHolder}</dt>
          <dd className="text-right font-medium text-white">
            <span>
              {holder === 'self'
                ? COPY.spendCard.holderSelfShort
                : COPY.spendCard.holderServerShort}
            </span>
            {agentAddr && (
              <span className="ml-1.5 font-mono text-[11px] text-[#9AA2AC]">
                ({shortenAddress(agentAddr)})
              </span>
            )}
          </dd>
        </div>
      </dl>

      {/* Actions (non-preview) */}
      {!isPreview && card && (
        <div className="mt-5 space-y-2.5 border-t border-[#2C3136] pt-4">
          {status === 'active' && onRevoke && (
            <>
              {!confirmRevoke ? (
                <button
                  type="button"
                  data-testid="kill-switch-btn"
                  disabled={revoking}
                  onClick={() => setConfirmRevoke(true)}
                  className="w-full rounded-[14px] border border-[#2C3136] bg-[#1F2328] px-4 py-2.5 text-xs font-semibold text-[#FFB4A8] hover:bg-[#2C3136] disabled:opacity-50 cursor-pointer"
                >
                  {revoking
                    ? COPY.spendCard.revokingBtn
                    : COPY.spendCard.revokeBtn}
                </button>
              ) : (
                <div className="rounded-[16px] bg-[#1F2328] p-3 text-xs">
                  <p className="font-medium text-[#FFB4A8]">
                    {COPY.spendCard.revokeConfirmPrompt}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      data-testid="kill-switch-btn"
                      disabled={revoking}
                      onClick={async () => {
                        await onRevoke(card.sessionId);
                        setConfirmRevoke(false);
                      }}
                      className="flex-1 rounded-[12px] bg-[#FFB4A8] px-3 py-2 font-semibold text-[#15171A] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {revoking
                        ? COPY.spendCard.revokingBtn
                        : COPY.spendCard.revokeConfirmYes}
                    </button>
                    <button
                      type="button"
                      disabled={revoking}
                      onClick={() => setConfirmRevoke(false)}
                      className="rounded-[12px] border border-[#2C3136] px-3 py-2 font-semibold text-[#D0D5DB] hover:bg-[#2C3136] cursor-pointer"
                    >
                      {COPY.spendCard.revokeConfirmCancel}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
            {otherCards.length > 0 && onSelectCard ? (
              <button
                type="button"
                onClick={() => setPickerOpen((o) => !o)}
                className="font-medium text-[#7EE2A8] hover:underline cursor-pointer"
              >
                {COPY.spendCard.otherCardsLink(otherCards.length)}
              </button>
            ) : (
              <span />
            )}

            {onRequestNewCard && (
              <button
                type="button"
                onClick={onRequestNewCard}
                className="font-medium text-[#D0D5DB] hover:text-white hover:underline cursor-pointer"
              >
                {COPY.spendCard.newCardBtn}
              </button>
            )}
          </div>

          {pickerOpen && otherCards.length > 0 && onSelectCard && (
            <div className="mt-2 space-y-1.5 rounded-[16px] bg-[#1F2328] p-3 text-xs">
              <p className="font-medium text-[#9AA2AC]">
                {COPY.spendCard.pickerHeading}
              </p>
              {allCards.map((item) => {
                const isSelected = item.sessionId === card.sessionId;
                const badge =
                  item.status === 'revoked'
                    ? COPY.spendCard.statusRevoked
                    : item.status === 'expired'
                      ? COPY.spendCard.statusExpired
                      : COPY.spendCard.statusActive;
                return (
                  <button
                    key={item.sessionId}
                    type="button"
                    onClick={() => {
                      onSelectCard(item.sessionId);
                      setPickerOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left cursor-pointer ${
                      isSelected
                        ? 'bg-[#2C3136] text-white'
                        : 'text-[#D0D5DB] hover:bg-[#2C3136]/60'
                    }`}
                  >
                    <span className="font-mono">
                      {shortenAddress(item.sessionId)}
                    </span>
                    <span className="tabular-nums">
                      {formatTusd8Plain(item.maxPerTx)} tUSD8 · {badge}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
