'use client';

import { useCallback, useEffect, useState } from 'react';
import { encodeFunctionData } from 'viem';
import { useHanumPay } from '@/lib/hanumpay-store';
import {
  addOrSwitchQDayNetwork,
  DEPLOYED_CONTRACTS,
  getInjectedProvider,
  qDayPublicClient,
} from '@/lib/qday';
import {
  AGENT_SESSION_VAULT_ABI,
  X402PaymentChallenge,
} from '@/lib/x402-protocol';
import { mapVaultError, MappedVaultError } from '../errors';
import type { ReadinessCheck } from './useVaultReadiness';
import type { SpendCardData } from './useSpendCards';

export type X402OrderPhase =
  | 'idle'
  | 'quoting'
  | 'quoted'
  | 'signing'
  | 'mining'
  | 'confirmed'
  | 'failed';

export interface QuotedInvoice {
  sku: string;
  nonce: string;
  amountRaw: bigint;
  invoiceId: `0x${string}`;
  payTo: `0x${string}`;
  supplierName: string;
  rawChallenge: X402PaymentChallenge;
}

export interface ConfirmedOrderReceipt {
  orderId: string;
  txHash: `0x${string}`;
  invoiceId: `0x${string}`;
  amountRaw: bigint;
  blockNumber: string;
  sku: string;
}

export function useX402Order(params: {
  card: SpendCardData | null;
  onSettled?: () => Promise<void> | void;
}) {
  const { card, onSettled } = params;
  const { wallet, refreshWalletBalances } = useHanumPay();

  const [phase, setPhase] = useState<X402OrderPhase>('idle');
  const [quoted, setQuoted] = useState<QuotedInvoice | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedOrderReceipt | null>(null);
  const [error, setError] = useState<MappedVaultError | null>(null);
  const [raw402Payload, setRaw402Payload] = useState<string | null>(null);

  // Reset quote when switching to a different card
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset local flow when the selected card changes
    setPhase('idle');
    setQuoted(null);
    setConfirmed(null);
    setError(null);
  }, [card?.sessionId]);

  const cancel = useCallback(() => {
    setPhase('idle');
    setQuoted(null);
    setError(null);
  }, []);

  const quote = useCallback(
    async (sku: string, supplierAddress: `0x${string}`) => {
      setPhase('quoting');
      setError(null);
      setConfirmed(null);

      try {
        const nonce = `nota-${Date.now()}`;
        const res = await fetch('/api/x402/supplier/order', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          // Strictly send supplier + sku + nonce (never an amount)
          body: JSON.stringify({
            supplier: supplierAddress,
            sku,
            nonce,
          }),
        });

        const json = await res.json();
        setRaw402Payload(
          JSON.stringify({ httpStatus: res.status, ...json }, null, 2)
        );

        const challenge = json?.x402 as X402PaymentChallenge | undefined;
        if (res.status !== 402 || !challenge?.invoiceId) {
          setError({
            errorName: null,
            message:
              typeof json?.error === 'string'
                ? json.error
                : 'Gagal meminta tagihan HTTP 402 dari supplier.',
          });
          setPhase('failed');
          return;
        }

        setQuoted({
          sku,
          nonce,
          amountRaw: BigInt(challenge.maxAmountRequired),
          invoiceId: challenge.invoiceId,
          payTo: challenge.payTo as `0x${string}`,
          supplierName: challenge.supplierName,
          rawChallenge: challenge,
        });
        setPhase('quoted');
      } catch (err) {
        setError(
          mapVaultError(err, {
            pinnedHandle: card?.pinnedSupplierHandle ?? undefined,
          })
        );
        setPhase('failed');
      }
    },
    [card?.pinnedSupplierHandle]
  );

  const pay = useCallback(
    async (readinessChecks: ReadinessCheck[]) => {
      if (phase !== 'quoted' || !quoted || !card || !wallet.address) {
        return;
      }

      // Enforce all 4 readiness checks before initiating payment
      if (!readinessChecks.every((c) => c.ok)) {
        return;
      }

      setError(null);
      let submittedTxHash: `0x${string}` | undefined;

      try {
        if (card.holder === 'self') {
          setPhase('signing');
          const provider = getInjectedProvider();
          if (!provider) {
            throw new Error('Dompet browser tidak ditemukan.');
          }
          await addOrSwitchQDayNetwork(provider);

          const data = encodeFunctionData({
            abi: AGENT_SESSION_VAULT_ABI,
            functionName: 'executeX402Payment',
            args: [
              card.sessionId,
              quoted.payTo,
              quoted.supplierName,
              quoted.amountRaw,
              quoted.invoiceId,
            ],
          });

          submittedTxHash = (await provider.request({
            method: 'eth_sendTransaction',
            params: [
              {
                from: wallet.address,
                to: DEPLOYED_CONTRACTS.agentSessionVault,
                data,
              },
            ],
          })) as `0x${string}`;

          setPhase('mining');
          const receipt = await qDayPublicClient.waitForTransactionReceipt({
            hash: submittedTxHash,
            timeout: 60_000,
          });
          if (receipt.status !== 'success') {
            throw new Error('Transaction reverted on-chain.');
          }

          const proofBase64 = Buffer.from(
            JSON.stringify({
              mode: 'live',
              txHash: submittedTxHash,
              invoiceId: quoted.invoiceId,
              sessionId: card.sessionId,
              supplier: quoted.payTo,
              supplierName: quoted.supplierName,
              amountRaw: Number(quoted.amountRaw),
            })
          ).toString('base64');

          const verifyRes = await fetch('/api/x402/supplier/order', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-payment': proofBase64,
            },
            body: JSON.stringify({
              supplier: quoted.payTo,
              sku: quoted.sku,
              nonce: quoted.nonce,
            }),
          });
          const verifyJson = await verifyRes.json();
          if (!verifyRes.ok || !verifyJson?.ok) {
            throw new Error(
              verifyJson?.error || 'Konfirmasi HTTP 200 ke supplier gagal.'
            );
          }

          setConfirmed({
            orderId:
              verifyJson.order?.orderId ??
              `ORD-${quoted.invoiceId.slice(2, 10).toUpperCase()}`,
            txHash: submittedTxHash,
            invoiceId: quoted.invoiceId,
            amountRaw: quoted.amountRaw,
            blockNumber:
              verifyJson.order?.blockNumber ?? receipt.blockNumber.toString(),
            sku: quoted.sku,
          });
          setPhase('confirmed');
        } else {
          // Server agent holder: server fetches its own 402 quote & pays supplier's exact price
          setPhase('signing');
          const execRes = await fetch('/api/x402/agent/restock', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              mode: 'live',
              sessionId: card.sessionId,
              supplier: quoted.payTo,
              sku: quoted.sku,
              nonce: quoted.nonce,
            }),
          });
          setPhase('mining');
          const execJson = await execRes.json();
          if (!execRes.ok || !execJson?.ok || !execJson?.txHash) {
            submittedTxHash = execJson?.txHash;
            throw new Error(execJson?.error || 'Server agent revert');
          }

          submittedTxHash = execJson.txHash as `0x${string}`;
          const finalInvoiceId =
            (execJson.invoiceId as `0x${string}`) ?? quoted.invoiceId;
          const finalAmountRaw =
            typeof execJson.amountRaw === 'number'
              ? BigInt(execJson.amountRaw)
              : quoted.amountRaw;

          setConfirmed({
            orderId:
              execJson.order?.orderId ??
              `ORD-${finalInvoiceId.slice(2, 10).toUpperCase()}`,
            txHash: submittedTxHash,
            invoiceId: finalInvoiceId,
            amountRaw: finalAmountRaw,
            blockNumber: String(execJson.blockNumber ?? '0'),
            sku: quoted.sku,
          });
          setPhase('confirmed');
        }

        await Promise.all([
          refreshWalletBalances(),
          Promise.resolve(onSettled?.()),
        ]);
      } catch (err) {
        setError(
          mapVaultError(err, {
            pinnedHandle: card.pinnedSupplierHandle ?? undefined,
            txHash: submittedTxHash,
          })
        );
        setPhase('failed');
      }
    },
    [card, onSettled, phase, quoted, refreshWalletBalances, wallet.address]
  );

  return {
    phase,
    quoted,
    confirmed,
    error,
    raw402Payload,
    quote,
    pay,
    cancel,
  };
}
