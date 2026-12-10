'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { zeroAddress } from 'viem';
import { useHanumPay } from '@/lib/hanumpay-store';
import {
  DEPLOYED_CONTRACTS,
  qDayPublicClient,
  sendWalletWriteContract,
  shortenAddress,
} from '@/lib/qday';
import {
  AGENT_SESSION_VAULT_ABI,
  getSupplierCatalogEntry,
} from '@/lib/x402-protocol';

export type SpendCardStatus = 'active' | 'expired' | 'revoked';
export type SpendCardHolder = 'self' | 'server';

export interface SpendCardData {
  sessionId: `0x${string}`;
  merchant: `0x${string}`;
  agent: `0x${string}`;
  allowedSupplier: `0x${string}`;
  pinnedSupplierHandle: string | null;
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
  remainingDailyBudget: bigint;
  status: SpendCardStatus;
  holder: SpendCardHolder;
}

export function deriveCardStatus(
  revoked: boolean,
  expiresAt: bigint,
  nowUnixSec: number
): SpendCardStatus {
  if (revoked) return 'revoked';
  // AgentSessionVault.sol line 177: if (block.timestamp > s.expiresAt) revert SessionExpired
  if (nowUnixSec > Number(expiresAt)) return 'expired';
  return 'active';
}

export function useSpendCards() {
  const { wallet, identities } = useHanumPay();
  const [rawCards, setRawCards] = useState<
    Array<Omit<SpendCardData, 'status' | 'holder' | 'pinnedSupplierHandle'>>
  >([]);
  const [selectedSessionId, setSelectedSessionId] = useState<`0x${string}` | ''>('');
  const [serverAgentWallet, setServerAgentWallet] = useState<`0x${string}` | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number>(() => Date.now());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // 1-second clock tick for relative "diperbarui N dtk lalu" & live expiry transition
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Discover optional server agent public address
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

  const refresh = useCallback(async () => {
    if (
      !wallet.connected ||
      !wallet.address ||
      !DEPLOYED_CONTRACTS.agentSessionVault
    ) {
      setRawCards([]);
      return;
    }

    setLoading(true);
    try {
      const sessionIds = await qDayPublicClient.readContract({
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'getMerchantSessions',
        args: [wallet.address],
      });

      const recentIds = [...sessionIds].reverse().slice(0, 12);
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
            remainingDailyBudget: rem,
          };
        })
      );

      setRawCards(details);
      setLastUpdatedMs(Date.now());
    } finally {
      setLoading(false);
    }
  }, [wallet.address, wallet.connected]);

  // Initial load + 15s background auto-refresh (no manual "Live Sync" button needed)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial chain read on mount
    void refresh();
    if (!wallet.connected || !wallet.address) return;
    const poll = window.setInterval(() => {
      void refresh();
    }, 15_000);
    return () => window.clearInterval(poll);
  }, [refresh, wallet.address, wallet.connected]);

  const nowUnixSec = Math.floor(nowMs / 1000);

  const cards: SpendCardData[] = useMemo(() => {
    const walletLower = wallet.address?.toLowerCase() ?? '';
    return rawCards.map((c) => {
      const isOpenSupplier =
        !c.allowedSupplier || c.allowedSupplier === zeroAddress;
      let pinnedHandle: string | null = null;
      if (!isOpenSupplier) {
        const catEntry = getSupplierCatalogEntry(c.allowedSupplier);
        const idMatch = identities.find(
          (i) => i.wallet.toLowerCase() === c.allowedSupplier.toLowerCase()
        );
        pinnedHandle =
          catEntry?.handle ??
          idMatch?.name ??
          shortenAddress(c.allowedSupplier);
      }

      const status = deriveCardStatus(c.revoked, c.expiresAt, nowUnixSec);
      const holder: SpendCardHolder =
        c.agent.toLowerCase() === walletLower ? 'self' : 'server';

      return {
        ...c,
        pinnedSupplierHandle: pinnedHandle,
        status,
        holder,
      };
    });
  }, [identities, nowUnixSec, rawCards, wallet.address]);

  const selectedCard: SpendCardData | null = useMemo(() => {
    if (cards.length === 0) return null;
    if (selectedSessionId) {
      const explicit = cards.find((c) => c.sessionId === selectedSessionId);
      if (explicit) return explicit;
    }
    // Prefer newest active card if available, else newest card
    return cards.find((c) => c.status === 'active') ?? cards[0];
  }, [cards, selectedSessionId]);

  const revokeCard = useCallback(
    async (sessionId: `0x${string}`) => {
      if (!wallet.address) throw new Error('Wallet not connected');
      const txHash = await sendWalletWriteContract({
        account: wallet.address,
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'revokeSession',
        args: [sessionId],
      });
      await refresh();
      return txHash;
    },
    [refresh, wallet.address]
  );

  const secondsSinceUpdate = Math.max(
    0,
    Math.floor((nowMs - lastUpdatedMs) / 1000)
  );

  return {
    cards,
    selectedCard,
    holder: selectedCard?.holder ?? ('self' as SpendCardHolder),
    selectCard: (id: `0x${string}` | '') => setSelectedSessionId(id),
    serverAgentWallet,
    loading,
    nowUnixSec,
    secondsSinceUpdate,
    refresh,
    revokeCard,
  };
}
