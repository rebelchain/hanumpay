'use client';

import React, { useRef, useState } from 'react';
import { keccak256, toHex } from 'viem';
import { DEPLOYED_CONTRACTS, qDayPublicClient } from '@/lib/qday';
import { AGENT_SESSION_VAULT_ABI } from '@/lib/x402-protocol';
import { COPY } from '../copy';
import { mapVaultError } from '../errors';
import type { SpendCardData } from '../_hooks/useSpendCards';

type ProbeKind = 'over_cap' | 'spoofed_supplier';

interface ProbeResult {
  expectedReverted: boolean;
  errorName: string | null;
  message: string;
}

const PROBES: Array<{
  kind: ProbeKind;
  testId: string;
  title: string;
  desc: string;
  expectedErrors: string;
}> = [
  {
    kind: 'over_cap',
    testId: 'attack-prompt-injection-btn',
    title: COPY.guardrails.overCapTitle,
    desc: COPY.guardrails.overCapDesc,
    expectedErrors: 'ExceedsPerTxCap',
  },
  {
    kind: 'spoofed_supplier',
    testId: 'attack-spoofed-supplier-btn',
    title: COPY.guardrails.spoofedTitle,
    desc: COPY.guardrails.spoofedDesc,
    expectedErrors: 'SupplierNotAllowed',
  },
];

export function GuardrailTests({ card }: { card: SpendCardData | null }) {
  const [running, setRunning] = useState<ProbeKind | null>(null);
  const probeCounter = useRef(0);
  const [results, setResults] = useState<Partial<Record<ProbeKind, ProbeResult>>>({});

  async function run(kind: ProbeKind) {
    if (!card) return;
    setRunning(kind);

    const amount =
      kind === 'over_cap' ? card.maxPerTx + BigInt(50_000_000) : BigInt(100_000);
    const supplier =
      kind === 'spoofed_supplier'
        ? ('0x9999000000000000000000000000000000009999' as `0x${string}`)
        : card.allowedSupplier;

    try {
      // eth_call only: nothing is broadcast, no logs, no balance movement.
      await qDayPublicClient.simulateContract({
        account: card.agent,
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'executeX402Payment',
        args: [
          card.sessionId,
          supplier,
          card.pinnedSupplierHandle ?? 'unverified-supplier',
          amount,
          keccak256(toHex(`probe-${kind}-${(probeCounter.current += 1)}-${card.sessionId}`)),
        ],
      });
      setResults((r) => ({
        ...r,
        [kind]: {
          expectedReverted: false,
          errorName: null,
          message: COPY.guardrails.unexpectedPassPill,
        },
      }));
    } catch (err) {
      const mapped = mapVaultError(err, {
        pinnedHandle: card.pinnedSupplierHandle ?? undefined,
      });
      setResults((r) => ({
        ...r,
        [kind]: {
          expectedReverted: true,
          errorName: mapped.errorName,
          message: mapped.message,
        },
      }));
    } finally {
      setRunning(null);
    }
  }

  return (
    <section className="rounded-[24px] border border-[#ECEEF0] bg-white p-6 shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)]">
      <h3 className="text-base font-semibold text-[#15171A]">
        {COPY.guardrails.heading}
      </h3>
      <p className="mt-1 text-xs text-[#5B636C]">{COPY.guardrails.note}</p>

      {!card && (
        <p className="mt-4 rounded-[16px] bg-[#EEF0F2] p-3.5 text-xs text-[#5B636C]">
          {COPY.guardrails.noActiveCardHint}
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {PROBES.map((p) => {
          const res = results[p.kind];
          return (
            <li
              key={p.kind}
              className="rounded-[16px] border border-[#ECEEF0] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#15171A]">{p.title}</p>
                  <p className="mt-0.5 text-xs text-[#5B636C]">{p.desc}</p>
                  <p className="mt-1.5 text-xs text-[#5B636C]">
                    {COPY.guardrails.expectedLabel}:{' '}
                    <span className="font-mono text-[#15171A]">
                      {p.expectedErrors}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  data-testid={p.testId}
                  disabled={!card || running !== null}
                  onClick={() => run(p.kind)}
                  className="min-h-[44px] rounded-[14px] bg-[#2448D8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D3BB8] disabled:opacity-50 cursor-pointer"
                >
                  {running === p.kind
                    ? COPY.guardrails.runningProbeBtn
                    : COPY.guardrails.runProbeBtn}
                </button>
              </div>

              {res && (
                <div className="mt-3 space-y-1.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      res.expectedReverted
                        ? 'bg-[#E3F3EA] text-[#16733F]'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {res.expectedReverted
                      ? COPY.guardrails.passedPill
                      : COPY.guardrails.unexpectedPassPill}
                  </span>
                  {res.errorName && (
                    <p className="font-mono text-xs text-[#15171A]">
                      {res.errorName}
                    </p>
                  )}
                  <p className="text-xs text-[#5B636C]">{res.message}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
