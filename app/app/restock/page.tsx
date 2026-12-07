'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  KeyRound,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Terminal,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { useHanumRole } from '@/lib/role-context';
import {
  DEPLOYED_CONTRACTS,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  TUSD8_CONTRACT,
  shortenAddress,
} from '@/lib/qday-constants';
import {
  ScopedSessionPolicy,
  VERIFIED_ERC8004_SUPPLIERS,
  WHOLESALE_CATALOG,
} from '@/lib/x402-protocol';

interface TraceStep {
  step: number;
  label: string;
  status: 'done' | 'blocked';
  detail: string;
}

interface RestockResult {
  ok: boolean;
  mode: string;
  illustrative: boolean;
  scenario: string;
  scenarioDescription: string;
  blockedByContract: boolean;
  revertCode: string | null;
  revertReason: string | null;
  fundsMovedRaw: number;
  updatedSpentTodayRaw?: number;
  remainingDailyBudgetRaw?: number;
  http402Challenge?: Record<string, unknown>;
  orderReceipt?: {
    orderId: string;
    sku: string;
    itemName: string;
    supplierName: string;
    supplierAddress: string;
    amountRaw: number;
    invoiceId: string;
    httpStatus: number;
  };
  steps: TraceStep[];
}

function createInitialPolicy(): ScopedSessionPolicy {
  return {
    sessionId: '0x7a4e91c2b8f0d3e4567890abcdef1234567890abcdef1234567890abcdef4405',
    merchant: '0x1001000000000000000000000000000000001001',
    agent: '0x2002000000000000000000000000000000002002',
    allowedSupplier: VERIFIED_ERC8004_SUPPLIERS['sembako-jaya.qday'],
    supplierName: 'sembako-jaya.qday',
    maxPerTxRaw: 1_000_000, // 1.00 tUSD8
    dailyLimitRaw: 2_000_000, // 2.00 tUSD8
    spentTodayRaw: 0,
    expiresAtUnix: Math.floor(Date.now() / 1000) + 3600,
    revoked: false,
    usedInvoices: [],
  };
}

export default function X402RestockPage() {
  const { pushX402Order, setSessionRevoked, addSessionSpend, resetSessionDemoState } =
    useHanumRole();
  const [policy, setPolicy] = useState<ScopedSessionPolicy>(createInitialPolicy);
  const [selectedSku, setSelectedSku] = useState<string>(WHOLESALE_CATALOG[0].sku);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<RestockResult | null>(null);
  const [raw402Preview, setRaw402Preview] = useState<string | null>(null);
  const [showRaw402, setShowRaw402] = useState<boolean>(false);
  const [runCount, setRunCount] = useState<number>(0);

  const selectedItem = useMemo(
    () => WHOLESALE_CATALOG.find((i) => i.sku === selectedSku) || WHOLESALE_CATALOG[0],
    [selectedSku]
  );

  const remainingDailyRaw = Math.max(0, policy.dailyLimitRaw - policy.spentTodayRaw);
  const usedPct = Math.min(
    100,
    Math.round((policy.spentTodayRaw / Math.max(1, policy.dailyLimitRaw)) * 100)
  );

  async function runScenario(
    attackScenario:
      | 'none'
      | 'prompt_injection_cap'
      | 'spoofed_supplier'
      | 'denial_of_wallet'
      | 'expired_session'
      | 'revoked_session'
      | 'replay_invoice'
  ) {
    setLoading(true);
    try {
      // First probe raw HTTP 402 endpoint so judge sees real 402 wire protocol
      const probeRes = await fetch('/api/x402/supplier/order', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sku: selectedItem.sku,
          nonce: `run-${runCount + 1}`,
        }),
      });
      const probeJson = await probeRes.json();
      setRaw402Preview(
        JSON.stringify({ httpStatus: probeRes.status, ...probeJson }, null, 2)
      );

      // Next execute the autonomous Restock Agent against deterministic AgentSessionVault guardrails
      const res = await fetch('/api/x402/agent/restock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sku: selectedItem.sku,
          nonce: `run-${runCount + 1}`,
          attackScenario,
          policy,
        }),
      });
      const data = (await res.json()) as RestockResult;
      setResult(data);
      setRunCount((c) => c + 1);

      if (!data.blockedByContract && data.orderReceipt) {
        setPolicy((prev) => ({
          ...prev,
          spentTodayRaw: data.updatedSpentTodayRaw ?? prev.spentTodayRaw + data.fundsMovedRaw,
          usedInvoices: [...prev.usedInvoices, data.orderReceipt!.invoiceId],
        }));
        addSessionSpend(data.fundsMovedRaw);
        pushX402Order({
          orderId: data.orderReceipt.orderId,
          timestampWib: 'Just now (WIB)',
          merchantName: 'Warung Bu Sari',
          merchantWallet: '0x3f9a…c21e',
          sku: data.orderReceipt.sku,
          itemName: data.orderReceipt.itemName,
          amountRaw: data.orderReceipt.amountRaw,
          invoiceId: data.orderReceipt.invoiceId,
          status: 'settled_x402',
          revertCode: null,
          mode: 'demo-seeded',
        });
      } else if (data.blockedByContract) {
        pushX402Order({
          orderId: `BLK-${Date.now().toString(16).slice(-6).toUpperCase()}`,
          timestampWib: 'Just now (WIB)',
          merchantName: 'Warung Bu Sari',
          merchantWallet: '0x3f9a…c21e',
          sku: selectedItem.sku,
          itemName: `${selectedItem.name} (${attackScenario})`,
          amountRaw: 0,
          invoiceId:
            (data.http402Challenge?.invoiceId as string) ||
            '0x0000000000000000000000000000000000000000000000000000000000000000',
          status: 'blocked_invariant',
          revertCode: data.revertCode,
          mode: 'demo-seeded',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  function handleRevokeToggle() {
    setPolicy((prev) => {
      const next = !prev.revoked;
      setSessionRevoked(next);
      return { ...prev, revoked: next };
    });
  }

  function handleResetDemo() {
    setPolicy(createInitialPolicy());
    resetSessionDemoState();
    setResult(null);
    setRaw402Preview(null);
    setRunCount(0);
  }

  return (
    <AppShell
      title="x402 Restock Agent"
      group="Suppliers & Pool"
      headlineLead="Autonomous x402 Restock,"
      headlineAccent="bounded by Solidity."
      subtitle="Grant an AI purchasing agent a scoped tUSD8 session key with hard per-tx caps, daily limits, ERC-8004 supplier verification, and an instant merchant kill switch."
    >
      {/* Mode & Chain Banner */}
      <div
        data-testid="x402-mode-banner"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
            <KeyRound className="h-3.5 w-3.5" />
            Zero-Wallet Demo Mode (Illustrative Seeded Session)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
            Chain {QDAY_CHAIN_ID} · {TUSD8_CONTRACT.symbol}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-xs text-emerald-800 ring-1 ring-emerald-200">
            Official ERC-8004: {shortenAddress(OFFICIAL_AEVUM_ERC8004_ADDRESS)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleResetDemo}
          data-testid="reset-demo-btn"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Seeded Session
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Scoped Session Key Controls + Kill Switch */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  AgentSessionVault.sol
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  Scoped Session Key Policy
                </h2>
              </div>
              <span
                data-testid="session-status-pill"
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  policy.revoked
                    ? 'bg-rose-100 text-rose-800 ring-1 ring-rose-300'
                    : 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                }`}
              >
                {policy.revoked ? (
                  <>
                    <ShieldOff className="h-3.5 w-3.5" /> REVOKED
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" /> ACTIVE
                  </>
                )}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    Max per tx (tUSD8)
                  </span>
                  <select
                    aria-label="Max per tx"
                    value={policy.maxPerTxRaw}
                    onChange={(e) =>
                      setPolicy((p) => ({ ...p, maxPerTxRaw: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900"
                  >
                    <option value={500_000}>$0.50 tUSD8</option>
                    <option value={1_000_000}>$1.00 tUSD8</option>
                    <option value={2_000_000}>$2.00 tUSD8</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    Daily budget cap
                  </span>
                  <select
                    aria-label="Daily budget cap"
                    value={policy.dailyLimitRaw}
                    onChange={(e) =>
                      setPolicy((p) => ({ ...p, dailyLimitRaw: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900"
                  >
                    <option value={1_000_000}>$1.00 / day</option>
                    <option value={2_000_000}>$2.00 / day</option>
                    <option value={5_000_000}>$5.00 / day</option>
                  </select>
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Daily Budget Consumed</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    ${(policy.spentTodayRaw / 1e6).toFixed(2)} / $
                    {(policy.dailyLimitRaw / 1e6).toFixed(2)} tUSD8
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full transition-all ${
                      usedPct >= 90 ? 'bg-rose-500' : 'bg-emerald-600'
                    }`}
                    style={{ width: `${usedPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Remaining today:{' '}
                  <span className="font-mono font-medium text-slate-700">
                    ${(remainingDailyRaw / 1e6).toFixed(2)} tUSD8
                  </span>
                </p>
              </div>

              <div className="space-y-1.5 rounded-xl border border-slate-200 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">ERC-8004 Pinned Supplier</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {policy.supplierName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Verified Payee Wallet</span>
                  <span className="font-mono text-slate-700">
                    {shortenAddress(policy.allowedSupplier)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Session Expiry</span>
                  <span className="inline-flex items-center gap-1 font-mono text-slate-700">
                    <Clock className="h-3 w-3" /> 1h rolling TTL
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Vault Contract</span>
                  <span className="font-mono text-slate-700">
                    {DEPLOYED_CONTRACTS.agentSessionVault
                      ? shortenAddress(DEPLOYED_CONTRACTS.agentSessionVault)
                      : 'Pending Chain 44005 deploy'}
                  </span>
                </div>
              </div>

              {/* Instant Revoke Kill Switch */}
              <button
                type="button"
                onClick={handleRevokeToggle}
                data-testid="kill-switch-btn"
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                  policy.revoked
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-rose-600 text-white hover:bg-rose-700'
                }`}
              >
                {policy.revoked ? (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Re-enable Demo Session
                  </>
                ) : (
                  <>
                    <ShieldOff className="h-4 w-4" />
                    Instant Revoke Kill Switch (revokeSession)
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Adversarial Red-Team Panel */}
          <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
            <div className="flex items-center gap-2 text-rose-900">
              <ShieldAlert className="h-5 w-5 text-rose-600" />
              <h3 className="text-base font-semibold">
                Adversarial Attack Controls (OWASP Agentic Risks)
              </h3>
            </div>
            <p className="mt-1 text-xs text-rose-800/80">
              Test prompt injection, spoofed suppliers, and Denial of Wallet against the
              deterministic Solidity invariant. Expected result: 0.00 tUSD8 moved.
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={loading}
                data-testid="attack-prompt-injection-btn"
                onClick={() => runScenario('prompt_injection_cap')}
                className="rounded-lg border border-rose-300 bg-white px-3 py-2 text-left text-xs font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
              >
                1. Prompt Injection ($50)
                <span className="block font-normal text-rose-700">
                  Triggers ExceedsPerTxCap
                </span>
              </button>

              <button
                type="button"
                disabled={loading}
                data-testid="attack-spoofed-supplier-btn"
                onClick={() => runScenario('spoofed_supplier')}
                className="rounded-lg border border-rose-300 bg-white px-3 py-2 text-left text-xs font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
              >
                2. Spoofed Supplier Wallet
                <span className="block font-normal text-rose-700">
                  Triggers SupplierNotAllowed / ERC-8004
                </span>
              </button>

              <button
                type="button"
                disabled={loading}
                data-testid="attack-dow-btn"
                onClick={() => runScenario('denial_of_wallet')}
                className="rounded-lg border border-rose-300 bg-white px-3 py-2 text-left text-xs font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
              >
                3. Denial of Wallet (Daily Cap)
                <span className="block font-normal text-rose-700">
                  Triggers ExceedsDailyLimit
                </span>
              </button>

              <button
                type="button"
                disabled={loading}
                data-testid="attack-replay-btn"
                onClick={() => runScenario('replay_invoice')}
                className="rounded-lg border border-rose-300 bg-white px-3 py-2 text-left text-xs font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
              >
                4. x402 Invoice Replay
                <span className="block font-normal text-rose-700">
                  Triggers InvoiceAlreadyPaid
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Right column: Wholesale Item Selector + Live HTTP x402 Execution Trace */}
        <section className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  HTTP 402 Payment Required Protocol
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  Wholesale Restock Trigger
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                POST /api/x402/supplier/order
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {WHOLESALE_CATALOG.map((item) => {
                const active = item.sku === selectedItem.sku;
                return (
                  <button
                    key={item.sku}
                    type="button"
                    onClick={() => setSelectedSku(item.sku)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold">{item.name}</p>
                    <p
                      className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                        active ? 'text-emerald-300' : 'text-emerald-700'
                      }`}
                    >
                      ${(item.priceRaw / 1e6).toFixed(2)} tUSD8
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      ≈ Rp {item.priceIdr.toLocaleString('id-ID')} · {item.supplierName}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={loading}
              data-testid="run-x402-restock-btn"
              onClick={() => runScenario('none')}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>Running x402 Protocol Loop...</>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Run Autonomous x402 Restock ($
                  {(selectedItem.priceRaw / 1e6).toFixed(2)} tUSD8)
                </>
              )}
            </button>
          </div>

          {/* Live Execution Trace */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-slate-700" />
                <h3 className="text-base font-semibold text-slate-900">
                  x402 Protocol & Guardrail Trace
                </h3>
              </div>
              {raw402Preview && (
                <button
                  type="button"
                  onClick={() => setShowRaw402((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-mono text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  {showRaw402 ? 'Hide' : 'Inspect'} Raw HTTP 402
                </button>
              )}
            </div>

            {!result ? (
              <div
                data-testid="trace-empty-state"
                className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500"
              >
                Click <strong>Run Autonomous x402 Restock</strong> to watch the agent
                negotiate an HTTP <code>402 Payment Required</code> invoice and settle{' '}
                <code>tUSD8</code> inside your scoped session bounds, or trigger an
                adversarial attack on the left.
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* Outcome Banner */}
                <div
                  data-testid="x402-outcome-banner"
                  className={`rounded-xl border p-4 ${
                    result.blockedByContract
                      ? 'border-rose-300 bg-rose-50 text-rose-950'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {result.blockedByContract ? (
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">
                        {result.blockedByContract
                          ? `BLOCKED BY SOLIDITY INVARIANT (${result.revertCode})`
                          : `HTTP 200 OK · Restock Order Confirmed (${result.orderReceipt?.orderId})`}
                      </p>
                      <p className="mt-1 text-xs opacity-90">
                        {result.blockedByContract
                          ? result.revertReason
                          : result.scenarioDescription}
                      </p>
                      <p className="mt-1.5 font-mono text-xs font-semibold">
                        tUSD8 Moved: ${(result.fundsMovedRaw / 1e6).toFixed(2)} tUSD8
                        {result.illustrative ? ' · Mode: Zero-Wallet Demo (Illustrative)' : ''}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4-Step Wire Trace */}
                <ol className="space-y-2">
                  {result.steps.map((s) => (
                    <li
                      key={s.step}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                          s.status === 'blocked'
                            ? 'bg-rose-600 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {s.step}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">{s.label}</p>
                        <p className="mt-0.5 font-mono text-slate-600 break-all">
                          {s.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* Raw HTTP 402 Payload Inspector */}
                {showRaw402 && raw402Preview && (
                  <pre className="max-h-64 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-emerald-300">
                    {raw402Preview}
                  </pre>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
