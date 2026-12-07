'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Play,
  RotateCcw,
  ShieldOff,
} from 'lucide-react';
import { ScopedSessionPolicy, VERIFIED_ERC8004_SUPPLIERS } from '@/lib/x402-protocol';

function createSandboxPolicy(): ScopedSessionPolicy {
  return {
    sessionId: '0x7a4e91c2b8f0d3e4567890abcdef1234567890abcdef1234567890abcdef4405',
    merchant: '0x1001000000000000000000000000000000001001',
    agent: '0x2002000000000000000000000000000000002002',
    allowedSupplier: VERIFIED_ERC8004_SUPPLIERS['sembako-jaya.qday'],
    supplierName: 'sembako-jaya.qday',
    maxPerTxRaw: 1_000_000,
    dailyLimitRaw: 2_000_000,
    spentTodayRaw: 0,
    expiresAtUnix: Math.floor(Date.now() / 1000) + 3600,
    revoked: false,
    usedInvoices: [],
  };
}

export function StageX402SandboxCard() {
  const [policy, setPolicy] = useState<ScopedSessionPolicy>(createSandboxPolicy);
  const [busy, setBusy] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<{
    blocked: boolean;
    title: string;
    detail: string;
  } | null>(null);

  async function runSandbox(
    attackScenario: 'none' | 'prompt_injection_cap' | 'spoofed_supplier'
  ) {
    setBusy(true);
    try {
      const res = await fetch('/api/x402/agent/restock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'sandbox',
          sku: 'OIL-2L-CASE',
          attackScenario,
          policy,
        }),
      });
      const data = await res.json();
      if (data.blockedByContract) {
        setOutcome({
          blocked: true,
          title: `REVERT ${data.revertCode} (0.00 tUSD8 moved)`,
          detail: data.revertReason,
        });
      } else {
        setPolicy((p) => ({
          ...p,
          spentTodayRaw: data.updatedSpentTodayRaw ?? p.spentTodayRaw + data.fundsMovedRaw,
          usedInvoices: data.orderReceipt
            ? [...p.usedInvoices, data.orderReceipt.invoiceId]
            : p.usedInvoices,
        }));
        setOutcome({
          blocked: false,
          title: `HTTP 402 -> Vault -> 200 OK (${data.orderReceipt?.orderId})`,
          detail: `Simulated 0.50 tUSD8 restock to ${policy.supplierName}.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      data-testid="stage-x402-sandbox"
      className="rounded-2xl border border-[#E2E7E4] bg-white p-5 space-y-3 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-[#151619]">
          <Bot className="h-4 w-4 text-[#166534]" />
          <span>HTTP x402 Session Sandbox</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setPolicy(createSandboxPolicy());
            setOutcome(null);
          }}
          className="inline-flex items-center gap-1 text-[11px] text-[#636966] hover:text-[#151619] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <p className="text-[11px] text-[#5C6260] leading-relaxed">
        Zero-wallet simulation of <code>AgentSessionVault.sol</code> ($1/tx cap, $2/day limit,{' '}
        <code>{policy.supplierName}</code>). Spent:{' '}
        <strong className="font-mono text-[#151619]">
          ${(policy.spentTodayRaw / 1e6).toFixed(2)} / $2.00
        </strong>{' '}
        · Status:{' '}
        <strong className={policy.revoked ? 'text-[#DC2626]' : 'text-[#166534]'}>
          {policy.revoked ? 'REVOKED' : 'ACTIVE'}
        </strong>
      </p>

      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          disabled={busy}
          data-testid="stage-x402-restock-btn"
          onClick={() => runSandbox('none')}
          className="flex items-center justify-between rounded-xl bg-[#151619] px-3.5 py-2.5 font-semibold text-white hover:bg-[#2A2C30] disabled:opacity-50 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5 text-[#9FE8C3]" />
            4. Run x402 Restock ($0.50 tUSD8)
          </span>
          <span className="font-mono text-[10px] text-[#9FE8C3]">402 -&gt; 200</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            data-testid="stage-x402-attack-btn"
            onClick={() => runSandbox('prompt_injection_cap')}
            className="rounded-xl border border-[#F3C4C4] bg-rose-50/60 px-3 py-2 text-left font-semibold text-[#DC2626] hover:bg-rose-50 cursor-pointer"
          >
            $50 Injection
          </button>
          <button
            type="button"
            disabled={busy}
            data-testid="stage-x402-revoke-btn"
            onClick={() => setPolicy((p) => ({ ...p, revoked: !p.revoked }))}
            className="flex items-center justify-center gap-1 rounded-xl border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2 font-semibold text-[#151619] hover:bg-white cursor-pointer"
          >
            <ShieldOff className="h-3.5 w-3.5 text-[#DC2626]" />
            {policy.revoked ? 'Unrevoke' : 'Kill Switch'}
          </button>
        </div>
      </div>

      {outcome && (
        <div
          data-testid="stage-x402-outcome"
          className={`rounded-xl border p-3 text-[11px] ${
            outcome.blocked
              ? 'border-[#F3C4C4] bg-rose-50 text-[#151619]'
              : 'border-[#9FE8C3] bg-[#E8FAF0] text-[#151619]'
          }`}
        >
          <div className="flex items-start gap-1.5">
            {outcome.blocked ? (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#166534]" />
            )}
            <div>
              <p className="font-semibold">{outcome.title}</p>
              <p className="mt-0.5 text-[#5C6260]">{outcome.detail}</p>
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-[#E8ECE9] pt-2 text-right">
        <Link
          href="/app/restock"
          className="inline-flex items-center gap-1 font-semibold text-[#166534] hover:underline"
        >
          <span>Open Real On-Chain /app/restock</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
