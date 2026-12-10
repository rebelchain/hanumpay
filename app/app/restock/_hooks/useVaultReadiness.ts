'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useHanumPay } from '@/lib/hanumpay-store';
import {
  DEPLOYED_CONTRACTS,
  ERC20_ABI,
  qDayPublicClient,
  sendWalletWriteContract,
  TUSD8_CONTRACT,
} from '@/lib/qday';
import { COPY, formatTusd8Plain } from '../copy';
import type { SpendCardData } from './useSpendCards';

export type ReadinessCheckId = 'perTx' | 'daily' | 'allowance' | 'balance';

export interface ReadinessCheck {
  id: ReadinessCheckId;
  label: string;
  limit: bigint;
  ok: boolean;
}

function minBigInt(values: bigint[]): bigint {
  if (values.length === 0) return BigInt(0);
  return values.reduce((acc, v) => (v < acc ? v : acc), values[0]);
}

export function useVaultReadiness(
  card: SpendCardData | null,
  quotedAmountRaw?: bigint | null
) {
  const { wallet, refreshWalletBalances } = useHanumPay();
  const [allowance, setAllowance] = useState<bigint>(BigInt(0));
  const [balance, setBalance] = useState<bigint>(BigInt(0));
  const [loading, setLoading] = useState<boolean>(false);
  const [approving, setApproving] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    if (
      !wallet.connected ||
      !wallet.address ||
      !DEPLOYED_CONTRACTS.agentSessionVault
    ) {
      setAllowance(BigInt(0));
      setBalance(BigInt(0));
      return;
    }

    setLoading(true);
    try {
      const [allowRaw, balRaw] = await Promise.all([
        qDayPublicClient.readContract({
          address: TUSD8_CONTRACT.address,
          abi: ERC20_ABI,
          functionName: 'allowance',
          args: [wallet.address, DEPLOYED_CONTRACTS.agentSessionVault],
        }),
        qDayPublicClient.readContract({
          address: TUSD8_CONTRACT.address,
          abi: ERC20_ABI,
          functionName: 'balanceOf',
          args: [wallet.address],
        }),
      ]);
      setAllowance(allowRaw);
      setBalance(balRaw);
    } finally {
      setLoading(false);
    }
  }, [wallet.address, wallet.connected]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial chain read on mount
    void refresh();
    if (!wallet.connected || !wallet.address) return;
    const poll = window.setInterval(() => {
      void refresh();
    }, 15_000);
    return () => window.clearInterval(poll);
  }, [refresh, wallet.address, wallet.connected]);

  const maxPayable = useMemo(() => {
    if (!card || card.status !== 'active') return BigInt(0);
    return minBigInt([
      card.maxPerTx,
      card.remainingDailyBudget,
      allowance,
      balance,
    ]);
  }, [allowance, balance, card]);

  const targetAmount =
    quotedAmountRaw && quotedAmountRaw > BigInt(0)
      ? quotedAmountRaw
      : BigInt(1);

  const checks: ReadinessCheck[] = useMemo(() => {
    const perTxLimit = card?.maxPerTx ?? BigInt(0);
    const dailyRem = card?.remainingDailyBudget ?? BigInt(0);

    return [
      {
        id: 'perTx',
        label: COPY.invoicePanel.checks.perTx,
        limit: perTxLimit,
        ok: Boolean(card && card.status === 'active' && perTxLimit >= targetAmount),
      },
      {
        id: 'daily',
        label: COPY.invoicePanel.checks.daily,
        limit: dailyRem,
        ok: Boolean(card && card.status === 'active' && dailyRem >= targetAmount),
      },
      {
        id: 'allowance',
        label: COPY.invoicePanel.checks.allowance,
        limit: allowance,
        ok: allowance >= targetAmount,
      },
      {
        id: 'balance',
        label: COPY.invoicePanel.checks.balance,
        limit: balance,
        ok: balance >= targetAmount,
      },
    ];
  }, [allowance, balance, card, targetAmount]);

  const allChecksOk = useMemo(() => checks.every((c) => c.ok), [checks]);

  const firstFailureReason: string | null = useMemo(() => {
    const failed = checks.find((c) => !c.ok);
    if (!failed) return null;
    return COPY.invoicePanel.reasons.checkFailed(
      failed.label,
      formatTusd8Plain(failed.limit)
    );
  }, [checks]);

  const needsAllowanceForCard = useMemo(() => {
    if (!card || card.status !== 'active') return false;
    return allowance === BigInt(0) || allowance < card.dailyLimit;
  }, [allowance, card]);

  const approveVault = useCallback(
    async (amountRaw: bigint) => {
      if (!wallet.address) throw new Error('Wallet not connected');
      setApproving(true);
      try {
        const txHash = await sendWalletWriteContract({
          account: wallet.address,
          address: TUSD8_CONTRACT.address,
          abi: ERC20_ABI,
          functionName: 'approve',
          args: [DEPLOYED_CONTRACTS.agentSessionVault, amountRaw],
        });
        await Promise.all([refresh(), refreshWalletBalances()]);
        return txHash;
      } finally {
        setApproving(false);
      }
    },
    [refresh, refreshWalletBalances, wallet.address]
  );

  return {
    allowance,
    balance,
    maxPayable,
    checks,
    allChecksOk,
    firstFailureReason,
    needsAllowanceForCard,
    loading,
    approving,
    refresh,
    approveVault,
  };
}
