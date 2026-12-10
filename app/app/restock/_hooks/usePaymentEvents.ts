'use client';

import { useCallback, useEffect, useState } from 'react';
import { decodeEventLog } from 'viem';
import {
  DEPLOYED_CONTRACTS,
  getLogsChunked,
  qDayPublicClient,
} from '@/lib/qday';
import {
  AGENT_SESSION_VAULT_ABI,
  SESSION_VAULT_DEPLOY_BLOCK,
} from '@/lib/x402-protocol';

export interface PaymentEvent {
  txHash: string;
  blockNumber: bigint;
  sessionId: string;
  merchant: `0x${string}`;
  agent: `0x${string}`;
  supplier: `0x${string}`;
  supplierName: string;
  amountRaw: bigint;
  invoiceId: `0x${string}`;
  timestampMs: number;
}

/**
 * Reads SessionPaymentExecuted events only. Guardrail simulations (eth_call)
 * never emit logs, so they can never appear in this list.
 */
export function usePaymentEvents(
  filter: { merchant?: string | null; supplier?: string | null },
  enabled: boolean
) {
  const [events, setEvents] = useState<PaymentEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number>(0);

  const { merchant, supplier } = filter;

  const refresh = useCallback(async () => {
    if (!enabled || !DEPLOYED_CONTRACTS.agentSessionVault) {
      setEvents([]);
      return;
    }
    setLoading(true);
    try {
      const latest = await qDayPublicClient.getBlockNumber();
      const logs = await getLogsChunked({
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        fromBlock: SESSION_VAULT_DEPLOY_BLOCK,
        toBlock: latest,
        maxWindows: 45,
      });

      const parsed: PaymentEvent[] = [];
      for (const log of logs) {
        try {
          const decoded = decodeEventLog({
            abi: AGENT_SESSION_VAULT_ABI,
            data: log.data,
            topics: log.topics,
          });
          if (decoded.eventName !== 'SessionPaymentExecuted') continue;
          const a = decoded.args;
          if (merchant && a.merchant.toLowerCase() !== merchant.toLowerCase()) continue;
          if (supplier && a.supplier.toLowerCase() !== supplier.toLowerCase()) continue;
          parsed.push({
            txHash: log.transactionHash || '',
            blockNumber: log.blockNumber ?? BigInt(0),
            sessionId: a.sessionId,
            merchant: a.merchant,
            agent: a.agent,
            supplier: a.supplier,
            supplierName: a.supplierName,
            amountRaw: a.amount,
            invoiceId: a.invoiceId,
            timestampMs: Number(a.timestamp) * 1000,
          });
        } catch {
          // unrelated vault event
        }
      }
      parsed.sort((x, y) => (x.blockNumber < y.blockNumber ? 1 : -1));
      setEvents(parsed);
      setLastUpdatedMs(Date.now());
    } finally {
      setLoading(false);
    }
  }, [enabled, merchant, supplier]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial chain read on mount
    void refresh();
    if (!enabled) return;
    const id = window.setInterval(() => void refresh(), 20_000);
    return () => window.clearInterval(id);
  }, [enabled, refresh]);

  return { events, loading, lastUpdatedMs, refresh };
}
