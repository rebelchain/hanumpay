'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { useHanumRole } from '@/lib/role-context';
import {
  DEPLOYED_CONTRACTS,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  QDAY_EXPLORER_URL,
  shortenAddress,
} from '@/lib/qday-constants';
import { WHOLESALE_CATALOG } from '@/lib/x402-protocol';

export default function SupplierOverviewPage() {
  const { x402Orders, setRole } = useHanumRole();

  const settledOrders = x402Orders.filter((o) => o.status === 'settled_x402');
  const blockedOrders = x402Orders.filter((o) => o.status === 'blocked_invariant');
  const totalReceivedRaw = settledOrders.reduce((acc, o) => acc + o.amountRaw, 0);
  const avgRaw =
    settledOrders.length > 0 ? Math.round(totalReceivedRaw / settledOrders.length) : 0;

  return (
    <AppShell
      title="Supplier Overview"
      group="Supplier (ERC-8004)"
      headlineLead="CV Sumber Grosir,"
      headlineAccent="x402 Order Inbox."
      subtitle="ERC-8004 verified wholesale supplier receiving automated HTTP 402 restock settlements from merchant AI agents on QDay Aevum Chain 44005."
    >
      {/* Supplier Identity Header Strip (Figma 1:914) */}
      <div
        data-testid="supplier-verified-banner"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E7E4] bg-white px-5 py-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#151619] font-mono text-sm font-bold text-[#9FE8C3]">
            SG
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#151619]">CV Sumber Grosir</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8FAF0] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                <ShieldCheck className="h-3.5 w-3.5" /> ERC-8004 Verified
              </span>
            </div>
            <p className="mt-0.5 font-mono text-xs text-[#7E8582]">
              Handle: sembako-jaya.qday · Official Registry:{' '}
              {shortenAddress(OFFICIAL_AEVUM_ERC8004_ADDRESS)} · Chain {QDAY_CHAIN_ID}
            </p>
          </div>
        </div>

        <Link
          href="/app/restock"
          onClick={() => setRole('owner')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#151619] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2A2C30]"
        >
          <Bot className="h-3.5 w-3.5 text-[#9FE8C3]" />
          Simulate Merchant x402 Order
        </Link>
      </div>

      {/* 4 Precision KPI Cards (Figma 1:914 + Mosaec Hairline Density) */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">Received via x402</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#151619] tabular-nums">
            ${(totalReceivedRaw / 1e6).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#15803D]">
            {settledOrders.length} settled tUSD8 orders
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">Blocked Attack Attempts</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#151619] tabular-nums">
            {blockedOrders.length}
          </p>
          <p className="mt-1 text-xs text-[#636966]">
            Reverted by AgentSessionVault.sol
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">Average Restock</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#151619] tabular-nums">
            ${(avgRaw / 1e6).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#636966]">tUSD8 per wholesale invoice</p>
        </div>

        <div className="rounded-2xl border border-[#E2E7E4] bg-white p-4">
          <p className="text-xs font-medium text-[#7E8582]">Verification Status</p>
          <p className="mt-1.5 text-lg font-bold text-[#166534]">Automatic CoP</p>
          <p className="mt-1 font-mono text-[11px] text-[#7E8582]">
            Vault: {shortenAddress(DEPLOYED_CONTRACTS.agentSessionVault)}
          </p>
        </div>
      </div>

      {/* Real-Time x402 Order Inbox (Two-Sided Commerce Proof) */}
      <section className="mb-6 overflow-hidden rounded-2xl border border-[#E2E7E4] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8ECE9] px-5 py-4">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-[#166534]" />
            <div>
              <h3 className="text-base font-semibold text-[#151619]">
                Incoming x402 Agent Orders
              </h3>
              <p className="text-xs text-[#636966]">
                Orders negotiated via <code>POST /api/x402/supplier/order</code> (HTTP 402
                challenge -&gt; AgentSessionVault -&gt; HTTP 200).
              </p>
            </div>
          </div>
          <span className="rounded-md bg-[#F7F8F9] px-2.5 py-1 font-mono text-xs text-[#636966] ring-1 ring-[#E2E7E4]">
            x402Version: 1
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" data-testid="supplier-x402-table">
            <thead className="border-b border-[#E8ECE9] bg-[#F7F8F9] text-[11px] font-semibold uppercase tracking-wider text-[#7E8582]">
              <tr>
                <th className="px-5 py-3">Time (WIB)</th>
                <th className="px-5 py-3">Merchant</th>
                <th className="px-5 py-3">Wholesale Item</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">x402 Invoice Hash</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8ECE9]">
              {x402Orders.map((order) => (
                <tr key={order.orderId} className="hover:bg-[#F7F8F9]/60">
                  <td className="px-5 py-3.5 text-xs text-[#636966]">
                    {order.timestampWib}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#151619]">{order.merchantName}</p>
                    <p className="font-mono text-[11px] text-[#7E8582]">
                      {order.merchantWallet}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-medium text-[#151619]">{order.itemName}</p>
                    <p className="font-mono text-[11px] text-[#7E8582]">{order.sku}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-sm font-semibold text-[#151619] tabular-nums">
                    ${(order.amountRaw / 1e6).toFixed(2)}
                  </td>
                  <td className="px-5 py-3.5">
                    <a
                      href={`${QDAY_EXPLORER_URL}/address/${DEPLOYED_CONTRACTS.agentSessionVault}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-[#636966] hover:text-[#151619]"
                    >
                      {shortenAddress(order.invoiceId)}
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {order.status === 'settled_x402' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8FAF0] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                        <CheckCircle2 className="h-3 w-3" /> Received (200)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-[#DC2626] ring-1 ring-[#F3C4C4]">
                        <ShieldAlert className="h-3 w-3" /> Blocked ({order.revertCode})
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active x402 Wholesale SKU Pricing Endpoint */}
      <section className="rounded-2xl border border-[#E2E7E4] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#636966]" />
            <h3 className="text-sm font-semibold text-[#151619]">
              Published x402 Wholesale Catalog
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
