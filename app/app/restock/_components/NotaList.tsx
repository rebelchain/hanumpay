'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { QDAY_EXPLORER_URL } from '@/lib/qday-constants';
import {
  COPY,
  deriveOrderId,
  describeInvoiceItem,
  formatTusd8Plain,
  formatWibDateTime,
} from '../copy';
import type { PaymentEvent } from '../_hooks/usePaymentEvents';

export function NotaList({ events }: { events: PaymentEvent[] }) {
  return (
    <section className="rounded-[24px] border border-[#ECEEF0] bg-white p-6 shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)]">
      <h3 className="text-base font-semibold text-[#15171A]">
        {COPY.notaList.heading}
      </h3>

      {events.length === 0 ? (
        <p className="mt-3 text-sm text-[#5B636C]">{COPY.notaList.empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-[#ECEEF0]">
          {events.map((ev) => {
            const item = describeInvoiceItem(ev.supplier, ev.invoiceId);
            return (
              <li
                key={`${ev.txHash}-${ev.invoiceId}`}
                className="grid grid-cols-1 gap-2 py-3.5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#15171A]">
                    {item.itemName}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#5B636C]">
                    #{item.shortId} · {deriveOrderId(ev.invoiceId)}
                  </p>
                </div>

                <div className="text-xs text-[#5B636C]">
                  <p className="tabular-nums">
                    {COPY.notaList.blockPrefix(ev.blockNumber.toString())} ·{' '}
                    {formatWibDateTime(ev.timestampMs)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {COPY.notaList.stamps.map((stamp) => (
                      <span
                        key={stamp}
                        className="rounded-full bg-[#E3F3EA] px-2 py-0.5 text-[11px] font-medium text-[#16733F]"
                      >
                        {stamp}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
                  <p className="text-sm font-semibold text-[#15171A] tabular-nums">
                    {formatTusd8Plain(ev.amountRaw)} tUSD8
                  </p>
                  <a
                    href={`${QDAY_EXPLORER_URL}/tx/${ev.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#2448D8] hover:underline"
                  >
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
  );
}
