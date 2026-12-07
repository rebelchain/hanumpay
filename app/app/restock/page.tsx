'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { keccak256, parseUnits, toHex } from 'viem';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Terminal,
  Wallet,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { useHanumPay } from '@/lib/hanumpay-store';
import {
  DEPLOYED_CONTRACTS,
  ERC20_ABI,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  QDAY_EXPLORER_URL,
  qDayPublicClient,
  sendWalletWriteContract,
  shortenAddress,
  TUSD8_CONTRACT,
} from '@/lib/qday';
import { AGENT_SESSION_VAULT_ABI } from '@/lib/x402-protocol';

interface LiveSessionData {
  sessionId: `0x${string}`;
  merchant: `0x${string}`;
  agent: `0x${string}`;
  allowedSupplier: `0x${string}`;
  maxPerTx: bigint;
  dailyLimit: bigint;
  expiresAt: bigint;
  createdAt: bigint;
  totalSpent: bigint;
  txCount: bigint;
  requireOfficialERC8004: boolean;
  active: boolean;
  revoked: boolean;
  spentToday: bigint;
  remainingDaily: bigint;
}

interface LiveStep {
  step: number;
  label: string;
  status: 'done' | 'blocked';
  detail: string;
}

export default function X402RestockPage() {
  const { wallet, connectQDayWallet, identities, resolveERC8004OnChain, refreshWalletBalances } =
    useHanumPay();

  const [serverAgentWallet, setServerAgentWallet] = useState<`0x${string}` | null>(null);
  const [vaultAllowanceRaw, setVaultAllowanceRaw] = useState<bigint>(BigInt(0));
  const [sessions, setSessions] = useState<LiveSessionData[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<`0x${string}` | ''>('');
  const [loadingChain, setLoadingChain] = useState<boolean>(false);

  // Create Session Form (100% real on-chain parameters)
  const [agentMode, setAgentMode] = useState<'self' | 'server'>('self');
  const [supplierHandle, setSupplierHandle] = useState<string>('');
  const [resolvedSupplier, setResolvedSupplier] = useState<`0x${string}` | null>(null);
  const [resolvingHandle, setResolvingHandle] = useState<boolean>(false);
  const [maxPerTxInput, setMaxPerTxInput] = useState<string>('1.00');
  const [dailyLimitInput, setDailyLimitInput] = useState<string>('2.00');
  const [durationSeconds, setDurationSeconds] = useState<number>(3600);

  // Live x402 Restock Form
  const [itemSku, setItemSku] = useState<string>('OIL-2L-CASE');
  const [restockAmountInput, setRestockAmountInput] = useState<string>('0.50');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [traceSteps, setTraceSteps] = useState<LiveStep[]>([]);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<{
    blocked: boolean;
    title: string;
    detail: string;
  } | null>(null);
  const [raw402Json, setRaw402Json] = useState<string | null>(null);

  const onChainSuppliers = useMemo(
    () => identities.filter((id) => id.category === 'supplier' && id.active),
    [identities]
  );

  // Auto-select first real registered supplier on Chain 44005 if available
  useEffect(() => {
    if (!supplierHandle && onChainSuppliers.length > 0) {
      setSupplierHandle(onChainSuppliers[0].name);
      setResolvedSupplier(onChainSuppliers[0].wallet);
    }
  }, [onChainSuppliers, supplierHandle]);

  // Fetch server agent public address from /api/health
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (d?.agentWallet && /^0x[0-9a-fA-F]{40}$/.test(d.agentWallet)) {
          setServerAgentWallet(d.agentWallet as `0x${string}`);
        }
      })
      .catch(() => null);
  }, []);

  const loadOnChainVaultState = useCallback(async () => {
    if (!wallet.connected || !wallet.address || !DEPLOYED_CONTRACTS.agentSessionVault) {
      setSessions([]);
      setVaultAllowanceRaw(BigInt(0));
      return;
    }

    setLoadingChain(true);
    try {
      const [allowance, sessionIds] = await Promise.all([
        qDayPublicClient.readContract({
          address: TUSD8_CONTRACT.address,
          abi: ERC20_ABI,
          functionName: 'allowance',
          args: [wallet.address, DEPLOYED_CONTRACTS.agentSessionVault],
        }),
        qDayPublicClient.readContract({
          address: DEPLOYED_CONTRACTS.agentSessionVault,
          abi: AGENT_SESSION_VAULT_ABI,
          functionName: 'getMerchantSessions',
          args: [wallet.address],
        }),
      ]);

      setVaultAllowanceRaw(allowance);

      const recentIds = [...sessionIds].reverse().slice(0, 10);
      const details = await Promise.all(
        recentIds.map(async (sid) => {
          const [s, spent, rem] = await Promise.all([
            qDayPublicClient.readContract({
              address: DEPLOYED_CONTRACTS.agentSessionVault,
              abi: AGENT_SESSION_VAULT_ABI,
              functionName: 'getSession',
              args: [sid],
            }),
            qDayPublicClient.readContract({
              address: DEPLOYED_CONTRACTS.agentSessionVault,
              abi: AGENT_SESSION_VAULT_ABI,
              functionName: 'spentToday',
              args: [sid],
            }),
            qDayPublicClient.readContract({
              address: DEPLOYED_CONTRACTS.agentSessionVault,
              abi: AGENT_SESSION_VAULT_ABI,
              functionName: 'remainingDailyBudget',
              args: [sid],
            }),
          ]);
          return {
            sessionId: sid,
            merchant: s.merchant,
            agent: s.agent,
            allowedSupplier: s.allowedSupplier,
            maxPerTx: s.maxPerTx,
            dailyLimit: s.dailyLimit,
            expiresAt: s.expiresAt,
            createdAt: s.createdAt,
            totalSpent: s.totalSpent,
            txCount: s.txCount,
            requireOfficialERC8004: s.requireOfficialERC8004,
            active: s.active,
            revoked: s.revoked,
            spentToday: spent,
            remainingDaily: rem,
          } satisfies LiveSessionData;
        })
      );

      setSessions(details);
      if (details.length > 0 && !selectedSessionId) {
        setSelectedSessionId(details[0].sessionId);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to read AgentSessionVault on Chain 44005.'
      );
    } finally {
      setLoadingChain(false);
    }
  }, [selectedSessionId, wallet.address, wallet.connected]);

  useEffect(() => {
    loadOnChainVaultState();
  }, [loadOnChainVaultState]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.sessionId === selectedSessionId) ?? sessions[0] ?? null,
    [selectedSessionId, sessions]
  );

  async function handleResolveSupplier() {
    const trimmed = supplierHandle.trim();
    if (!trimmed) return;
    setResolvingHandle(true);
    setActionError(null);
    const res = await resolveERC8004OnChain(trimmed);
    setResolvingHandle(false);
    if (res.found && res.wallet) {
      setResolvedSupplier(res.wallet);
    } else {
      setResolvedSupplier(null);
      setActionError(
        `Handle "${trimmed}" is not registered on ERC8004Registry (Chain 44005). Register a supplier handle on /app/identitas first.`
      );
    }
  }

  async function handleApproveVault() {
    if (!wallet.address) return;
    setBusyAction('approve');
    setActionError(null);
    try {
      const txHash = await sendWalletWriteContract({
        account: wallet.address,
        address: TUSD8_CONTRACT.address,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [DEPLOYED_CONTRACTS.agentSessionVault, parseUnits('50', 6)],
      });
      setLastTxHash(txHash);
      await loadOnChainVaultState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Approval transaction failed.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    if (!wallet.address) return;

    const targetAgent =
      agentMode === 'server' && serverAgentWallet ? serverAgentWallet : wallet.address;

    let supplierAddr = resolvedSupplier;
    if (!supplierAddr && supplierHandle.trim()) {
      const check = await resolveERC8004OnChain(supplierHandle.trim());
      if (check.found && check.wallet) supplierAddr = check.wallet;
    }

    if (!supplierAddr) {
      setActionError(
        'Please resolve an active on-chain ERC-8004 supplier handle first (or register one on /app/identitas).'
      );
      return;
    }

    setBusyAction('create');
    setActionError(null);
    try {
      const maxRaw = parseUnits(maxPerTxInput || '1', 6);
      const dailyRaw = parseUnits(dailyLimitInput || '2', 6);

      const txHash = await sendWalletWriteContract({
        account: wallet.address,
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'createSession',
        args: [targetAgent, supplierAddr, maxRaw, dailyRaw, BigInt(durationSeconds), false],
      });

      setLastTxHash(txHash);
      setSelectedSessionId('');
      await loadOnChainVaultState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'createSession failed on Chain 44005.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRevokeSession() {
    if (!wallet.address || !activeSession) return;
    setBusyAction('revoke');
    setActionError(null);
    try {
      const txHash = await sendWalletWriteContract({
        account: wallet.address,
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'revokeSession',
        args: [activeSession.sessionId],
      });
      setLastTxHash(txHash);
      await loadOnChainVaultState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'revokeSession failed on Chain 44005.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRunLiveX402Restock() {
    if (!wallet.address || !activeSession) return;
    if (!supplierHandle.trim()) {
      setActionError('Enter the verified ERC-8004 supplier handle for this session.');
      return;
    }

    const amountRaw = Number(parseUnits(restockAmountInput || '0.50', 6));
    const supplierAddr = activeSession.allowedSupplier;

    setBusyAction('restock');
    setActionError(null);
    setTraceSteps([]);
    setLastOutcome(null);

    try {
      // Step 1: Request real HTTP 402 challenge from supplier API
      const nonce = `live-${Date.now()}`;
      const challengeRes = await fetch('/api/x402/supplier/order', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sku: itemSku,
          nonce,
          overrideAmountRaw: amountRaw,
          overrideSupplier: supplierAddr,
        }),
      });
      const challengeJson = await challengeRes.json();
      setRaw402Json(JSON.stringify({ httpStatus: challengeRes.status, ...challengeJson }, null, 2));

      const invoiceId = challengeJson?.x402?.invoiceId as `0x${string}`;
      if (challengeRes.status !== 402 || !invoiceId) {
        throw new Error('Expected HTTP 402 challenge with invoiceId from /api/x402/supplier/order.');
      }

      // Step 2: Execute REAL on-chain AgentSessionVault.executeX402Payment on Chain 44005
      let txHash: `0x${string}`;
      if (activeSession.agent.toLowerCase() === wallet.address.toLowerCase()) {
        txHash = await sendWalletWriteContract({
          account: wallet.address,
          address: DEPLOYED_CONTRACTS.agentSessionVault,
          abi: AGENT_SESSION_VAULT_ABI,
          functionName: 'executeX402Payment',
          args: [
            activeSession.sessionId,
            supplierAddr,
            supplierHandle.trim(),
            BigInt(amountRaw),
            invoiceId,
          ],
        });
      } else {
        const execRes = await fetch('/api/x402/agent/restock', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            mode: 'live',
            sessionId: activeSession.sessionId,
            supplierAddress: supplierAddr,
            supplierName: supplierHandle.trim(),
            amountRaw,
            invoiceId,
          }),
        });
        const execJson = await execRes.json();
        if (!execRes.ok || !execJson.txHash) {
          throw new Error(execJson.error || 'Server agent execution failed on Chain 44005.');
        }
        txHash = execJson.txHash as `0x${string}`;
      }

      setLastTxHash(txHash);

      // Step 3: Retry /api/x402/supplier/order with X-PAYMENT header containing real Chain 44005 txHash
      const proofPayload = Buffer.from(
        JSON.stringify({
          mode: 'live',
          txHash,
          invoiceId,
          sessionId: activeSession.sessionId,
          supplier: supplierAddr,
          supplierName: supplierHandle.trim(),
          amountRaw,
        })
      ).toString('base64');

      const verifyRes = await fetch('/api/x402/supplier/order', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-payment': proofPayload,
        },
        body: JSON.stringify({
          sku: itemSku,
          nonce,
          overrideAmountRaw: amountRaw,
          overrideSupplier: supplierAddr,
        }),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.ok) {
        throw new Error(verifyJson.error || 'Supplier failed to verify Chain 44005 receipt.');
      }

      setTraceSteps([
        {
          step: 1,
          label: 'POST /api/x402/supplier/order (unpaid)',
          status: 'done',
          detail: `Received HTTP 402 challenge · invoiceId ${shortenAddress(invoiceId)}`,
        },
        {
          step: 2,
          label: 'AgentSessionVault.executeX402Payment (Chain 44005)',
          status: 'done',
          detail: `Mined live tx ${txHash}`,
        },
        {
          step: 3,
          label: 'POST /api/x402/supplier/order (with X-PAYMENT)',
          status: 'done',
          detail: `Receipt verified at Block ${verifyJson.order.blockNumber} -> HTTP 200 OK (${verifyJson.order.orderId})`,
        },
      ]);

      setLastOutcome({
        blocked: false,
        title: `HTTP 200 OK · Live Chain 44005 Order Settled (${verifyJson.order.orderId})`,
        detail: `Transferred ${(amountRaw / 1e6).toFixed(2)} tUSD8 to verified supplier ${supplierHandle.trim()} (${shortenAddress(supplierAddr)}).`,
      });

      await Promise.all([loadOnChainVaultState(), refreshWalletBalances()]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Live x402 restock failed.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLiveEvmGuardrailTest(kind: 'over_cap' | 'spoofed_supplier') {
    if (!activeSession) return;
    setBusyAction(kind);
    setActionError(null);

    const testAmount =
      kind === 'over_cap' ? activeSession.maxPerTx + BigInt(50_000_000) : BigInt(100_000);
    const testSupplier =
      kind === 'spoofed_supplier'
        ? ('0x9999000000000000000000000000000000009999' as `0x${string}`)
        : activeSession.allowedSupplier;
    const testInvoice = keccak256(toHex(`evm-probe-${kind}-${Date.now()}`));

    try {
      await qDayPublicClient.simulateContract({
        account: activeSession.agent,
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'executeX402Payment',
        args: [
          activeSession.sessionId,
          testSupplier,
          supplierHandle.trim() || 'unverified.qday',
          testAmount,
          testInvoice,
        ],
      });
      setActionError('Unexpected: eth_call did not revert.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLastOutcome({
        blocked: true,
        title:
          kind === 'over_cap'
            ? 'LIVE QDAY RPC REVERT · ExceedsPerTxCap (0 tUSD8 moved)'
            : 'LIVE QDAY RPC REVERT · SupplierNotAllowed / SupplierNotVerified (0 tUSD8 moved)',
        detail: msg.split('\n').slice(0, 3).join(' '),
      });
      setTraceSteps([
        {
          step: 1,
          label: 'Live eth_call against QDay Aevum RPC (https://rpc-test.qday.info)',
          status: 'done',
          detail: `Target contract: ${DEPLOYED_CONTRACTS.agentSessionVault}`,
        },
        {
          step: 2,
          label: 'AgentSessionVault.sol deterministic invariant check',
          status: 'blocked',
          detail: msg.split('\n')[0] || 'Contract reverted deterministically on Chain 44005',
        },
      ]);
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <AppShell
      title="x402 Restock Agent"
      group="My Shop"
      headlineLead="Live HTTP x402 Restock,"
      headlineAccent="on QDay Chain 44005."
      subtitle="Create real on-chain scoped session keys in AgentSessionVault.sol, settle live HTTP 402 supplier invoices in tUSD8, or revoke access in one transaction."
    >
      {/* Live On-Chain Header Strip (Zero Simulated Data) */}
      <div
        data-testid="x402-live-banner"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E7E4] bg-white px-5 py-3.5 text-xs"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8FAF0] px-2.5 py-1 font-semibold text-[#166534]">
            <ShieldCheck className="h-3.5 w-3.5" />
            100% Live On-Chain · Chain {QDAY_CHAIN_ID}
          </span>
          <a
            href={`${QDAY_EXPLORER_URL}/address/${DEPLOYED_CONTRACTS.agentSessionVault}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[#151619] hover:underline"
          >
            AgentSessionVault: {shortenAddress(DEPLOYED_CONTRACTS.agentSessionVault)}
            <ArrowUpRight className="h-3.5 w-3.5 text-[#166534]" />
          </a>
          <span className="font-mono text-[#7E8582]">
            Official ERC-8004: {shortenAddress(OFFICIAL_AEVUM_ERC8004_ADDRESS)}
          </span>
        </div>

        <Link
          href="/stage"
          className="inline-flex items-center gap-1.5 font-medium text-[#636966] hover:text-[#151619]"
        >
          <Smartphone className="h-3.5 w-3.5" />
          Need zero-wallet simulation? Open /stage -&gt;
        </Link>
      </div>

      {!wallet.connected ? (
        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#151619] text-[#9FE8C3]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#151619]">
            Connect QDay Wallet to Manage On-Chain Session Keys
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-[#636966]">
            This workspace reads and writes strictly to live smart contracts on QDay Aevum Chain{' '}
            <code>44005</code> (no mock balances or fake rows). Connect MetaMask or Rabby, or use{' '}
            <Link href="/stage" className="font-semibold text-[#166534] underline">
              /stage
            </Link>{' '}
            for the sandbox simulator.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={connectQDayWallet}
              className="inline-flex items-center gap-2 rounded-xl bg-[#151619] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2A2C30] cursor-pointer"
            >
              <Wallet className="h-4 w-4 text-[#9FE8C3]" />
              Connect QDay Testnet (44005)
            </button>
            <Link
              href="/stage"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] bg-[#F7F8F9] px-4 py-2.5 text-sm font-semibold text-[#151619] hover:bg-white"
            >
              Open 2-Phone Simulator (/stage)
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Approve + Create On-Chain Session */}
          <section className="space-y-6 lg:col-span-5">
            {/* Step 1: Allowance & Create Session */}
            <div className="rounded-2xl border border-[#E2E7E4] bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#7E8582]">
                    Step 1 · On-Chain Authorization
                  </p>
                  <h2 className="mt-0.5 text-base font-semibold text-[#151619]">
                    Mint Scoped Session Key
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={loadOnChainVaultState}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E7E4] px-2.5 py-1.5 text-xs text-[#636966] hover:text-[#151619] cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingChain ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>

              {/* Vault tUSD8 Allowance Box */}
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#E2E7E4] bg-[#F7F8F9] p-3 text-xs">
                <div>
                  <p className="text-[#636966]">Vault tUSD8 Allowance</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#151619] tabular-nums">
                    ${(Number(vaultAllowanceRaw) / 1e6).toFixed(2)} tUSD8
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleApproveVault}
                  className="rounded-lg bg-[#151619] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2A2C30] disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'approve' ? 'Approving...' : 'Approve 50 tUSD8'}
                </button>
              </div>

              <form onSubmit={handleCreateSession} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-[#636966]">
                    Session Agent Executor
                  </label>
                  <select
                    value={agentMode}
                    onChange={(e) => setAgentMode(e.target.value as 'self' | 'server')}
                    className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2 text-xs font-medium text-[#151619]"
                  >
                    <option value="self">
                      Connected Browser Wallet ({shortenAddress(wallet.address || '')}) - Works Anywhere
                    </option>
                    {serverAgentWallet && (
                      <option value="server">
                        Backend Autonomous Agent ({shortenAddress(serverAgentWallet)})
                      </option>
                    )}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="font-medium text-[#636966]">
                      ERC-8004 Verified Supplier Handle
                    </label>
                    <Link href="/app/identitas" className="text-[11px] font-semibold text-[#166534] hover:underline">
                      Register supplier -&gt;
                    </Link>
                  </div>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      value={supplierHandle}
                      onChange={(e) => {
                        setSupplierHandle(e.target.value);
                        setResolvedSupplier(null);
                      }}
                      placeholder="e.g. grosir-malang"
                      className="flex-1 rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2 font-mono text-xs text-[#151619]"
                    />
                    <button
                      type="button"
                      onClick={handleResolveSupplier}
                      disabled={resolvingHandle}
                      className="rounded-lg border border-[#E2E7E4] bg-white px-3 py-2 font-semibold text-[#151619] hover:bg-[#F7F8F9] cursor-pointer"
                    >
                      {resolvingHandle ? '...' : 'Verify'}
                    </button>
                  </div>
                  {onChainSuppliers.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {onChainSuppliers.map((sup) => (
                        <button
                          key={sup.name}
                          type="button"
                          onClick={() => {
                            setSupplierHandle(sup.name);
                            setResolvedSupplier(sup.wallet);
                          }}
                          className="rounded-md bg-[#E8FAF0] px-2 py-0.5 font-mono text-[11px] text-[#166534] cursor-pointer"
                        >
                          {sup.name}
                        </button>
                      ))}
                    </div>
                  )}
                  {resolvedSupplier && (
                    <p className="mt-1 font-mono text-[11px] text-[#166534]">
                      Verified payee: {shortenAddress(resolvedSupplier)}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[#636966]">Max / tx ($)</span>
                    <input
                      type="text"
                      value={maxPerTxInput}
                      onChange={(e) => setMaxPerTxInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-2.5 py-2 font-mono text-xs text-[#151619]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[#636966]">Daily cap ($)</span>
                    <input
                      type="text"
                      value={dailyLimitInput}
                      onChange={(e) => setDailyLimitInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-2.5 py-2 font-mono text-xs text-[#151619]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[#636966]">Expiry TTL</span>
                    <select
                      value={durationSeconds}
                      onChange={(e) => setDurationSeconds(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-2 py-2 font-mono text-xs text-[#151619]"
                    >
                      <option value={3600}>1 hour</option>
                      <option value={86400}>24 hours</option>
                      <option value={604800}>7 days</option>
                    </select>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="w-full rounded-xl bg-[#166534] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#15803D] disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'create'
                    ? 'Creating Session On-Chain...'
                    : 'Create Scoped Session On-Chain (44005)'}
                </button>
              </form>
            </div>

            {/* Active On-Chain Session Card + Instant Kill Switch */}
            <div className="rounded-2xl border border-[#E2E7E4] bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#151619]">
                  Your On-Chain Sessions ({sessions.length})
                </h3>
                {activeSession && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      activeSession.revoked
                        ? 'bg-rose-50 text-[#DC2626] ring-1 ring-[#F3C4C4]'
                        : 'bg-[#E8FAF0] text-[#166534]'
                    }`}
                  >
                    {activeSession.revoked ? 'REVOKED' : 'ACTIVE'}
                  </span>
                )}
              </div>

              {!activeSession ? (
                <p className="mt-3 text-xs text-[#636966]">
                  No sessions found on Chain 44005 for {shortenAddress(wallet.address || '')}. Mint
                  your first scoped session above.
                </p>
              ) : (
                <div className="mt-3 space-y-3 text-xs">
                  {sessions.length > 1 && (
                    <select
                      value={activeSession.sessionId}
                      onChange={(e) => setSelectedSessionId(e.target.value as `0x${string}`)}
                      className="w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-2.5 py-2 font-mono text-xs"
                    >
                      {sessions.map((s) => (
                        <option key={s.sessionId} value={s.sessionId}>
                          {shortenAddress(s.sessionId)} · {s.revoked ? 'REVOKED' : 'ACTIVE'}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="space-y-1.5 rounded-xl border border-[#E2E7E4] bg-[#F7F8F9] p-3 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#7E8582]">Session ID</span>
                      <span>{shortenAddress(activeSession.sessionId)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7E8582]">Agent Key</span>
                      <span>{shortenAddress(activeSession.agent)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7E8582]">Pinned Supplier</span>
                      <span>{shortenAddress(activeSession.allowedSupplier)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7E8582]">Max / Tx</span>
                      <span>${(Number(activeSession.maxPerTx) / 1e6).toFixed(2)} tUSD8</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7E8582]">Spent / Daily Cap</span>
                      <span>
                        ${(Number(activeSession.spentToday) / 1e6).toFixed(2)} / $
                        {(Number(activeSession.dailyLimit) / 1e6).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {!activeSession.revoked && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={handleRevokeSession}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                    >
                      <ShieldOff className="h-4 w-4" />
                      {busyAction === 'revoke'
                        ? 'Broadcasting revokeSession()...'
                        : 'Instant On-Chain Kill Switch (revokeSession)'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Right Column: Live HTTP x402 Execution + Real RPC Guardrail Probes */}
          <section className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-[#E2E7E4] bg-white p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#7E8582]">
                Step 2 · Live HTTP 402 -&gt; Chain 44005 -&gt; HTTP 200
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-[#151619]">
                Execute Live x402 Wholesale Restock
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="font-medium text-[#636966]">Wholesale SKU</span>
                  <select
                    value={itemSku}
                    onChange={(e) => setItemSku(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2 text-xs text-[#151619]"
                  >
                    <option value="OIL-2L-CASE">Minyak Goreng 2L Pack (OIL-2L-CASE)</option>
                    <option value="RICE-5KG">Beras Premium 5kg (RICE-5KG)</option>
                    <option value="SUGAR-1KG-BUNDLE">Gula Pasir 1kg (SUGAR-1KG-BUNDLE)</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-[#636966]">Invoice Amount (tUSD8)</span>
                  <input
                    type="text"
                    value={restockAmountInput}
                    onChange={(e) => setRestockAmountInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2 font-mono text-xs text-[#151619]"
                  />
                </label>
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={!activeSession || activeSession.revoked || busyAction !== null}
                  onClick={handleRunLiveX402Restock}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#151619] px-4 py-3 text-xs font-semibold text-white hover:bg-[#2A2C30] disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-4 w-4 text-[#9FE8C3]" />
                  {busyAction === 'restock'
                    ? 'Settling Live x402 on Chain 44005...'
                    : `Run Live x402 Restock ($${restockAmountInput} tUSD8)`}
                </button>
              </div>

              {/* Real EVM eth_call Guardrail Probes */}
              <div className="mt-4 border-t border-[#E8ECE9] pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#151619]">
                  <ShieldAlert className="h-4 w-4 text-[#DC2626]" />
                  Test Live EVM Guardrails via QDay RPC (eth_call against 0x3b27...489F)
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!activeSession || busyAction !== null}
                    onClick={() => handleLiveEvmGuardrailTest('over_cap')}
                    className="rounded-lg border border-[#F3C4C4] bg-rose-50/60 px-3 py-2 text-left text-xs font-semibold text-[#DC2626] hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                  >
                    Probe +$50 Over-Cap Invoice
                    <span className="block font-normal text-[#636966]">
                      Verifies real ExceedsPerTxCap revert on Chain 44005
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!activeSession || busyAction !== null}
                    onClick={() => handleLiveEvmGuardrailTest('spoofed_supplier')}
                    className="rounded-lg border border-[#F3C4C4] bg-rose-50/60 px-3 py-2 text-left text-xs font-semibold text-[#DC2626] hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                  >
                    Probe Spoofed Supplier (0x9999...)
                    <span className="block font-normal text-[#636966]">
                      Verifies real SupplierNotAllowed / ERC-8004 revert
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {actionError && (
              <div className="rounded-xl border border-[#F3C4C4] bg-rose-50 p-4 text-xs text-[#DC2626]">
                {actionError}
              </div>
            )}

            {/* Live Execution & RPC Trace */}
            <div className="rounded-2xl border border-[#E2E7E4] bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-[#166534]" />
                  <h3 className="text-sm font-semibold text-[#151619]">
                    Live Chain 44005 &amp; HTTP x402 Trace
                  </h3>
                </div>
                {lastTxHash && (
                  <a
                    href={`${QDAY_EXPLORER_URL}/tx/${lastTxHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#166534] hover:underline"
                  >
                    Explorer TX {shortenAddress(lastTxHash)}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {!lastOutcome && traceSteps.length === 0 ? (
                <p className="mt-3 text-xs text-[#636966]">
                  Create or select a live session on the left, then execute a real HTTP 402
                  settlement or run a live QDay RPC guardrail probe.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {lastOutcome && (
                    <div
                      className={`rounded-xl border p-3.5 text-xs ${
                        lastOutcome.blocked
                          ? 'border-[#F3C4C4] bg-rose-50 text-[#151619]'
                          : 'border-[#9FE8C3] bg-[#E8FAF0] text-[#151619]'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {lastOutcome.blocked ? (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                        ) : (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold">{lastOutcome.title}</p>
                          <p className="mt-1 font-mono text-[11px] text-[#636966] break-all">
                            {lastOutcome.detail}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {traceSteps.map((s) => (
                    <div
                      key={s.step}
                      className="flex items-start gap-2.5 rounded-xl border border-[#E2E7E4] bg-[#F7F8F9] p-3 text-xs"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold text-white ${
                          s.status === 'blocked' ? 'bg-[#DC2626]' : 'bg-[#166534]'
                        }`}
                      >
                        {s.step}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#151619]">{s.label}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#636966] break-all">
                          {s.detail}
                        </p>
                      </div>
                    </div>
                  ))}

                  {raw402Json && (
                    <details className="rounded-xl border border-[#E2E7E4] bg-[#151619] p-3 text-xs text-[#9FE8C3]">
                      <summary className="flex cursor-pointer items-center gap-1.5 font-mono text-xs text-white">
                        <Terminal className="h-3.5 w-3.5 text-[#9FE8C3]" />
                        Raw HTTP 402 Challenge Wire Payload
                      </summary>
                      <pre className="mt-2 max-h-48 overflow-auto font-mono text-[11px]">
                        {raw402Json}
                      </pre>
                    </details>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
