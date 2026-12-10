'use client';

import { useCallback, useState } from 'react';
import {
  ScopedSessionPolicy,
  VERIFIED_ERC8004_SUPPLIERS,
  X402PaymentChallenge,
} from '@/lib/x402-protocol';

export type RestockScenario =
  | 'none'
  | 'prompt_injection_cap'
  | 'spoofed_supplier'
  | 'replay_invoice';

export interface RestockResponse {
  ok: boolean;
  error?: string;
  blockedByContract?: boolean;
  revertCode?: string | null;
  revertReason?: string | null;
  scenarioDescription?: string;
  http402Challenge?: X402PaymentChallenge;
  fundsMovedRaw?: number;
  updatedSpentTodayRaw?: number;
  remainingDailyBudgetRaw?: number;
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
}

export function createSandboxPolicy(): ScopedSessionPolicy {
  return {
    sessionId: '0x7a4e91c2b8f0d3e4567890abcdef1234567890abcdef1234567890abcdef4405',
    merchant: '0x1001000000000000000000000000000000001001',
    agent: '0x2002000000000000000000000000000000002002',
    allowedSupplier: VERIFIED_ERC8004_SUPPLIERS['Pak Joko Distributor'],
    supplierName: 'Pak Joko Distributor',
    maxPerTxRaw: 1_000_000,
    dailyLimitRaw: 2_000_000,
    spentTodayRaw: 0,
    expiresAtUnix: Math.floor(Date.now() / 1000) + 3600,
    revoked: false,
    usedInvoices: [],
  };
}

/**
 * The spend card from the old StageX402SandboxCard, as a hook.
 * Keeps the same sandbox contract with /api/x402/agent/restock.
 */
export function useX402Sandbox() {
  const [policy, setPolicy] = useState<ScopedSessionPolicy>(createSandboxPolicy);

  const call = useCallback(
    async (attackScenario: RestockScenario, override?: Partial<ScopedSessionPolicy>) => {
      const res = await fetch('/api/x402/agent/restock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'sandbox',
          sku: 'OIL-2L-CASE',
          attackScenario,
          policy: { ...policy, ...override },
        }),
      });
      return (await res.json()) as RestockResponse;
    },
    [policy]
  );

  const applyPayment = useCallback((data: RestockResponse) => {
    setPolicy((p) => ({
      ...p,
      spentTodayRaw: data.updatedSpentTodayRaw ?? p.spentTodayRaw + (data.fundsMovedRaw ?? 0),
      usedInvoices: data.orderReceipt ? [...p.usedInvoices, data.orderReceipt.invoiceId] : p.usedInvoices,
    }));
  }, []);

  const revoke = useCallback(() => setPolicy((p) => ({ ...p, revoked: true })), []);
  const reset = useCallback(() => setPolicy(createSandboxPolicy()), []);

  return { policy, call, applyPayment, revoke, reset };
}
