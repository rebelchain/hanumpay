'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { useHanumPay } from '@/lib/hanumpay-store';
import { QDAY_EXPLORER_URL, shortenAddress } from '@/lib/qday-constants';
import { getCatalog, getSupplierCatalogEntry } from '@/lib/x402-protocol';
import {
  COPY,
  deriveOrderId,
  describeInvoiceItem,
  formatIdrApprox,
  formatTusd8Plain,
  formatWibDateTime,
} from '../restock/copy';
import { usePaymentEvents } from '../restock/_hooks/usePaymentEvents';
import {
  TechnicalDetailsDrawer,
  WorkspaceTopBar,
} from '../restock/_components/WorkspaceHeader';

const PANEL = 'rounded-[24px] bg-white p-6 shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)]';

export default function SupplierInboxPage() {
  const { wallet, connectQDayWallet, disconnectWallet } = useHanumPay();
  const connected = wallet.connected && Boolean(wallet.address);

  // Strictly the connected supplier's own orders; no fallback to other suppliers' events.
  const { events, lastUpdatedMs } = usePaymentEvents({ supplier: wallet.address }, connected);
  const catalogEntry = wallet.address ? getSupplierCatalogEntry(wallet.address) : null;
  const catalog = wallet.address ? getCatalog(wallet.address) : null;

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const secondsSinceUpdate = lastUpdatedMs ? Math.max(0, Math.floor((nowMs - lastUpdatedMs) / 1000)) : 0;

  return (
    <AppShell title="Kotak Pesanan" group={COPY.header.groupSupplier} hideDefaultHeader canvasClassName="bg-[#EEF0F2]">
      <div className="space-y-6 font-sans text-[#15171A]">
        <WorkspaceTopBar
          group={COPY.header.groupSupplier}
          page={COPY.header.pageSupplier}
          secondsSinceUpdate={secondsSinceUpdate}
          walletConnected={wallet.connected}
          walletAddress={wallet.address}
          walletConnecting={wallet.isConnecting}
          onConnect={connectQDayWallet}
          onDisconnect={disconnectWallet}
        />

        <header className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-[34px]">
              {catalogEntry
                ? COPY.supplierPage.headingConnected(catalogEntry.handle)
                : COPY.supplierPage.headingDisconnected}
            </h1>
            {catalogEntry && (
              <span className="rounded-full bg-[#E3F3EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#16733F]">
                {COPY.supplierPage.registeredBadge}
              </span>
            )}
          </div>
          <p className="max-w-2xl text-sm text-[#5B636C]">{COPY.supplierPage.lead}</p>
        </header>

        <div className="rounded-[32px] bg-[#E3E6E9] p-4 sm:p-6 space-y-6">
          <section className={PANEL}>
            <h2 className="text-base font-semibold">{COPY.supplierPage.ordersHeading}</h2>

            {!connected ? (
              <p className="mt-3 text-sm text-[#5B636C]">{COPY.supplierPage.disconnectedEmpty}</p>
            ) : events.length === 0 ? (
              <p className="mt-3 text-sm text-[#5B636C]">{COPY.supplierPage.emptyOrders}</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#ECEEF0]">
                {events.map((ev) => {
                  const item = describeInvoiceItem(ev.supplier, ev.invoiceId);
                  return (
                    <li key={`${ev.txHash}-${ev.invoiceId}`} className="grid grid-cols-1 gap-2 py-3.5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{item.itemName}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#5B636C]">
                          #{item.shortId} · {deriveOrderId(ev.invoiceId)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5B636C]">
                          {COPY.supplierPage.buyerCol}:{' '}
                          <span className="font-mono">{shortenAddress(ev.merchant)}</span>
                        </p>
                      </div>
                      <div className="text-xs text-[#5B636C] tabular-nums">
                        {COPY.notaList.blockPrefix(ev.blockNumber.toString())} · {formatWibDateTime(ev.timestampMs)}
                        <div className="mt-1.5">
                          <span className="rounded-full bg-[#E3F3EA] px-2 py-0.5 text-[11px] font-medium text-[#16733F]">
                            {COPY.supplierPage.paidPill}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
                        <p className="text-sm font-semibold tabular-nums">{formatTusd8Plain(ev.amountRaw)} tUSD8</p>
                        <a href={`${QDAY_EXPLORER_URL}/tx/${ev.txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] text-[#2448D8] hover:underline">
                          {COPY.notaList.txLink} {ev.txHash.slice(0, 6)}…{ev.txHash.slice(-4)}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={PANEL}>
            <h2 className="text-base font-semibold">{COPY.supplierPage.catalogHeading}</h2>
            <p className="mt-1 text-xs text-[#5B636C]">{COPY.supplierPage.catalogNote}</p>
            {!catalog ? (
              <p className="mt-3 rounded-[16px] bg-[#EEF0F2] p-3.5 text-sm text-[#5B636C]">
                {connected ? COPY.supplierPage.emptyCatalog : COPY.supplierPage.disconnectedEmpty}
              </p>
            ) : (
              <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                {catalog.map((item) => (
                  <li key={item.sku} className="rounded-[16px] border border-[#ECEEF0] p-4">
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-[#5B636C]">{item.unit}</p>
                    <p className="mt-2 text-lg font-bold tabular-nums">{formatTusd8Plain(item.priceRaw)} tUSD8</p>
                    <p className="text-xs text-[#5B636C] tabular-nums">{formatIdrApprox(item.priceRaw)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <p className="text-xs text-[#5B636C]">
          <Link href="/app/restock" className="font-medium text-[#2448D8] hover:underline">
            {COPY.header.pageRestock}
          </Link>
        </p>
        <TechnicalDetailsDrawer />
      </div>
    </AppShell>
  );
}
