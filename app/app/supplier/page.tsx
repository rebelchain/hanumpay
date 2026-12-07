'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { decodeEventLog } from 'viem';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Terminal,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { useHanumPay } from '@/lib/hanumpay-store';
import {
  DEPLOYED_CONTRACTS,
  getLogsChunked,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  QDAY_EXPLORER_URL,
  qDayPublicClient,
  shortenAddress,
} from '@/lib/qday';
import {
  AGENT_SESSION_VAULT_ABI,
  SESSION_VAULT_DEPLOY_BLOCK,
  WHOLESALE_CATALOG,
} from '@/lib/x402-protocol';

interface LiveX402PaymentEvent {
  txHash: string;
  blockNumber: bigint;
  sessionId: string;
  merchant: string;
  agent: string;
  supplier: string;
  supplierName: string;
  amountRaw: bigint;
  invoiceId: string;
  timestamp: number;
}

export default function SupplierOverviewPage() {
  const { wallet, identities } = useHanumPay();
  const [events, setEvents] = useState<LiveX402PaymentEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [lastBlock, setLastBlock] = useState<string | null>(null);

  const connectedIdentity = useMemo(() => {
    if (!wallet.address) return null;
    return (
      identities.find((id) => id.wallet.toLowerCase() === wallet.address!.toLowerCase()) ??
      null
    );
  }, [identities, wallet.address]);

  const verifiedSuppliers = useMemo(
    () => identities.filter((id) => id.category === 'supplier' && id.active),
    [identities]
  );

  const syncLiveX402Payments = useCallback(async () => {
    if (!DEPLOYED_CONTRACTS.agentSessionVault) return;
    setLoading(true);
    try {
      const latest = await qDayPublicClient.getBlockNumber();
      setLastBlock(latest.toString());

      const logs = await getLogsChunked({
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        fromBlock: SESSION_VAULT_DEPLOY_BLOCK,
        toBlock: latest,
        maxWindows: 45,
      });

      const parsed: LiveX402PaymentEvent[] = [];
      for (const log of logs) {
        try {
          const decoded = decodeEventLog({
            abi: AGENT_SESSION_VAULT_ABI,
            data: log.data,
            topics: log.topics,
          });
          if (decoded.eventName === 'SessionPaymentExecuted') {
            parsed.push({
              txHash: log.transactionHash || '',
              blockNumber: log.blockNumber ?? BigInt(0),
              sessionId: decoded.args.sessionId,
              merchant: decoded.args.merchant,
              agent: decoded.args.agent,
              supplier: decoded.args.supplier,
              supplierName: decoded.args.supplierName,
              amountRaw: decoded.args.amount,
              invoiceId: decoded.args.invoiceId,
              timestamp: Number(decoded.args.timestamp) * 1000,
            });
          }
        } catch {
          // ignore unrelated event
        }
      }

      parsed.reverse();
      setEvents(parsed);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncLiveX402Payments();
  }, [syncLiveX402Payments]);

  const visibleEvents = useMemo(() => {
    if (!wallet.connected || !wallet.address) return events;
    // If connected wallet is a supplier, filter to their supplier address unless empty
    const mine = events.filter(
      (e) => e.supplier.toLowerCase() === wallet.address!.toLowerCase()
    );
    return mine.length > 0 ? mine : events;
  }, [events, wallet.address, wallet.connected]);

  const totalReceivedRaw = visibleEvents.reduce((acc, e) => acc + Number(e.amountRaw), 0);
  const uniqueMerchants = new Set(visibleEvents.map((e) => e.merchant.toLowerCase())).size;
  const avgRaw =
    visibleEvents.length > 0 ? Math.round(totalReceivedRaw / visibleEvents.length) : 0;

  return (
    <AppShell
      title="Supplier Overview"
      group="Supplier (ERC-8004)"
      headlineLead="Live Supplier,"
      headlineAccent="x402 Order Inbox."
      subtitle="100% live on-chain HTTP 402 wholesale settlements indexed directly from AgentSessionVault.sol on QDay Aevum Chain 44005."
    >
      {/* Live Supplier Identity Header Strip */}
      <div
        data-testid="supplier-verified-banner"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E7E4] bg-white px-5 py-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#151619] font-mono text-xs font-bold text-[#9FE8C3]">
            8004
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#151619]">
                {connectedIdentity
                  ? connectedIdentity.name
                  : wallet.connected && wallet.address
                    ? shortenAddress(wallet.address)
                    : 'QDay Aevum Supplier Feed (Live Chain 44005)'}
              </h2>
              {connectedIdentity?.category === 'supplier' && connectedIdentity.active ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8FAF0] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                  <ShieldCheck className="h-3.5 w-3.5" /> ERC-8004 Verified Supplier
                </span>
              ) : (
                <Link
                  href="/app/identitas"
                  className="inline-flex items-center gap-1 rounded-full bg-[#F7F8F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#151619] ring-1 ring-[#E2E7E4] hover:bg-[#E8FAF0]"
                >
                  Register Supplier Handle -&gt;
                </Link>
              )}
            </div>
            <p className="mt-0.5 font-mono text-xs text-[#7E8582]">
              Vault: {shortenAddress(DEPLOYED_CONTRACTS.agentSessionVault)} (Block 5083823) ·
              Official ERC-8004: {shortenAddress(OFFICIAL_AEVUM_ERC8004_ADDRESS)} · Chain{' '}
              {QDAY_CHAIN_ID}
              {lastBlock ? ` · Synced #${lastBlock}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={syncLiveX402Payments}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2 text-xs font-semibold text-[#151619] hover:bg-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Chain
          </button>
          <Link
            href="/app/restock"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#151619] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2A2C30]"
          >
            <Bot className="h-3.5 w-3.5 text-[#9FE8C3]" />
            Open x402 Console
          </Link>
        </div>
      </div>

      {/* 4 Live On-Chain KPI Cards (Zero Fake Numbers) */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">Settled via x402 (On-Chain)</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#151619] tabular-nums">
            ${(totalReceivedRaw / 1e6).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#15803D]">
            {visibleEvents.length} mined tUSD8 events
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">Paying Merchants</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#151619] tabular-nums">
            {uniqueMerchants}
          </p>
          <p className="mt-1 text-xs text-[#636966]">Distinct shop wallets on Chain 44005</p>
        </div>

        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">Average Settlement</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#151619] tabular-nums">
            ${(avgRaw / 1e6).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#636966]">tUSD8 per x402 invoice</p>
        </div>

        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">On-Chain Suppliers</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#166534] tabular-nums">
            {verifiedSuppliers.length}
          </p>
          <p className="mt-1 text-xs text-[#7E8582]">Active in ERC8004Registry.sol</p>
        </div>
      </div>

      {/* Live SessionPaymentExecuted Events Table */}
      <section className="mb-6 overflow-hidden rounded-2xl border border-[#E2E7E4] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8ECE9] px-5 py-4">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-[#166534]" />
            <div>
              <h3 className="text-base font-semibold text-[#151619]">
                On-Chain x402 Settlements (SessionPaymentExecuted)
              </h3>
              <p className="text-xs text-[#636966]">
                Indexed directly from <code>AgentSessionVault.sol</code> since Block{' '}
                <code>5083823</code>. Zero simulated rows.
              </p>
            </div>
          </div>
          <Link
            href="/stage"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#636966] hover:text-[#151619]"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Sandbox simulator (/stage) -&gt;
          </Link>
        </div>

        {visibleEvents.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#636966]" data-testid="supplier-empty-live">
            <p className="font-semibold text-[#151619]">
              No on-chain x402 restock settlements mined since Block 5083823 yet.
            </p>
            <p className="mt-1">
              Register a supplier handle on{' '}
              <Link href="/app/identitas" className="font-semibold text-[#166534] underline">
                /app/identitas
              </Link>
              , then mint a scoped session and execute a live HTTP 402 payment on{' '}
              <Link href="/app/restock" className="font-semibold text-[#166534] underline">
                /app/restock
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" data-testid="supplier-x402-table">
              <thead className="border-b border-[#E8ECE9] bg-[#F7F8F9] text-[11px] font-semibold uppercase tracking-wider text-[#7E8582]">
                <tr>
                  <th className="px-5 py-3">Block / Time</th>
                  <th className="px-5 py-3">Merchant</th>
                  <th className="px-5 py-3">Supplier Handle</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Explorer TX</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8ECE9]">
                {visibleEvents.map((ev) => (
                  <tr key={`${ev.txHash}-${ev.invoiceId}`} className="hover:bg-[#F7F8F9]/60">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#636966]">
                      #{ev.blockNumber.toString()}
                      <span className="block text-[11px] text-[#9AA09D]">
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#151619]">
                      {shortenAddress(ev.merchant)}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-semibold text-[#151619]">{ev.supplierName}</p>
                      <p className="font-mono text-[11px] text-[#7E8582]">
                        {shortenAddress(ev.supplier)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sm font-semibold text-[#151619] tabular-nums">
                      ${(Number(ev.amountRaw) / 1e6).toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5">
                      <a
                        href={`${QDAY_EXPLORER_URL}/tx/${ev.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-[#166534] hover:underline"
                      >
                        {shortenAddress(ev.txHash)}
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8FAF0] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                        <CheckCircle2 className="h-3 w-3" /> Mined (44005)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active HTTP x402 Wholesale SKU Pricing Endpoint */}
      <section className="rounded-2xl border border-[#E2E7E4] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#636966]" />
            <h3 className="text-sm font-semibold text-[#151619]">
              Active HTTP 402 Wholesale SKU Endpoint
            </h3>
          </div>
          <span className="font-mono text-xs text-[#7E8582]">
            POST /api/x402/supplier/order
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {WHOLESALE_CATALOG.map((item) => (
            <div
              key={item.sku}
              className="rounded-xl border border-[#E2E7E4] bg-[#F7F8F9] p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-[#7E8582]">
                  {item.sku}
                </span>
                <span className="rounded bg-[#E8FAF0] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#166534]">
                  HTTP 402
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#151619]">{item.name}</p>
              <p className="mt-1 font-mono text-base font-bold text-[#166534] tabular-nums">
                ${(item.priceRaw / 1e6).toFixed(2)} tUSD8
              </p>
              <p className="text-[11px] text-[#7E8582]">
                ≈ Rp {item.priceIdr.toLocaleString('id-ID')} · {item.unit}
              </p>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
