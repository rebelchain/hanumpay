'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { QDAY_EXPLORER_URL, shortenAddress } from '@/lib/qday-constants';
import { getCatalog } from '@/lib/x402-protocol';
import {
  COPY,
  formatIdrApprox,
  formatTusd8Plain,
  shortInvoiceHex,
} from '../copy';
import type { SpendCardData } from '../_hooks/useSpendCards';
import type { ReadinessCheck } from '../_hooks/useVaultReadiness';
import type { useX402Order } from '../_hooks/useX402Order';

type Order = ReturnType<typeof useX402Order>;

function activeStepIndex(phase: Order['phase']): number {
  switch (phase) {
    case 'idle':
    case 'quoting':
      return 0;
    case 'quoted':
      return 1;
    case 'signing':
    case 'mining':
      return 2;
    case 'confirmed':
      return 3;
    default:
      return 0;
  }
}

export function InvoicePanel(props: {
  card: SpendCardData;
  order: Order;
  checks: ReadinessCheck[];
  allChecksOk: boolean;
  firstFailureReason: string | null;
}) {
  const { card, order, checks, allChecksOk, firstFailureReason } = props;
  const { phase, quoted, confirmed, error } = order;

  const supplierAddr = card.allowedSupplier;
  const catalog = getCatalog(supplierAddr) ?? [];
  const [pickedSku, setSelectedSku] = useState<string>('');
  const selectedSku = pickedSku || catalog[0]?.sku || '';

  const step = activeStepIndex(phase);
  const busy = phase === 'quoting' || phase === 'signing' || phase === 'mining';
  const cardActive = card.status === 'active';

  const quoteDisabledReason = !cardActive
    ? COPY.invoicePanel.reasons.cardInactive
    : catalog.length === 0
      ? COPY.invoicePanel.reasons.noCatalog
      : !selectedSku
        ? COPY.invoicePanel.reasons.selectSku
        : null;

  const payDisabledReason = busy
    ? COPY.invoicePanel.reasons.busy
    : !allChecksOk
      ? firstFailureReason
      : null;

  return (
    <div className="rounded-[24px] border border-[#ECEEF0] bg-white p-6 shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)]">
      {/* Progress */}
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B636C]">
        {COPY.invoicePanel.progressSteps.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span className={i === step ? 'font-bold text-[#15171A]' : ''}>
              {label}
            </span>
            {i < COPY.invoicePanel.progressSteps.length - 1 && (
              <span aria-hidden="true">·</span>
            )}
          </li>
        ))}
      </ol>

      {/* Supplier */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <p className="text-base font-semibold text-[#15171A]">
          {card.pinnedSupplierHandle ?? 'Supplier terdaftar'}
        </p>
        <span className="font-mono text-xs text-[#5B636C]">
          {shortenAddress(supplierAddr)}
        </span>
        <span className="rounded-full bg-[#E3F3EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#16733F]">
          {COPY.invoicePanel.erc8004Badge}
        </span>
      </div>

      {/* Catalog */}
      <fieldset className="mt-4 space-y-2" disabled={phase !== 'idle' && phase !== 'failed'}>
        <legend className="sr-only">{COPY.invoicePanel.catalogHeading}</legend>
        {catalog.length === 0 ? (
          <p className="rounded-[16px] bg-[#EEF0F2] p-3.5 text-xs text-[#5B636C]">
            {COPY.invoicePanel.noCatalogForSupplier}
          </p>
        ) : (
          catalog.map((item) => (
            <label
              key={item.sku}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-[16px] border p-3.5 text-sm ${
                selectedSku === item.sku
                  ? 'border-[#2448D8] bg-[#2448D8]/5'
                  : 'border-[#ECEEF0] hover:bg-[#EEF0F2]/50'
              }`}
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="sku"
                  value={item.sku}
                  checked={selectedSku === item.sku}
                  onChange={() => setSelectedSku(item.sku)}
                  className="accent-[#2448D8]"
                />
                <span>
                  <span className="block font-medium text-[#15171A]">{item.name}</span>
                  <span className="block text-xs text-[#5B636C]">{item.unit}</span>
                </span>
              </span>
              <span className="text-right tabular-nums">
                <span className="block font-semibold text-[#15171A]">
                  {formatTusd8Plain(item.priceRaw)} tUSD8
                </span>
                <span className="block text-xs text-[#5B636C]">
                  {formatIdrApprox(item.priceRaw)}
                </span>
              </span>
            </label>
          ))
        )}
      </fieldset>

      {/* Quoted invoice */}
      {quoted && (phase === 'quoted' || phase === 'signing' || phase === 'mining') && (
        <div className="mt-5 rounded-[16px] border border-dashed border-[#5B636C]/50 p-4">
          <p className="text-xs text-[#5B636C]">
            {COPY.invoicePanel.quotedCaption(shortInvoiceHex(quoted.invoiceId))}
          </p>
          <p className="mt-1.5 text-3xl font-bold text-[#15171A] tabular-nums">
            {formatTusd8Plain(quoted.amountRaw)}{' '}
            <span className="text-base font-medium">tUSD8</span>{' '}
            <span className="text-sm font-normal text-[#5B636C]">
              {formatIdrApprox(quoted.amountRaw)}
            </span>
          </p>

          <p className="mt-4 text-xs font-medium text-[#15171A]">
            {COPY.invoicePanel.readinessHeading}
          </p>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {checks.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-[12px] bg-[#EEF0F2] px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-1.5 text-[#15171A]">
                  {c.ok ? (
                    <Check className="h-3.5 w-3.5 text-[#16733F]" />
                  ) : (
                    <X className="h-3.5 w-3.5 text-[#B42318]" />
                  )}
                  {c.label}
                </span>
                <span className="tabular-nums text-[#5B636C]">
                  {formatTusd8Plain(c.limit)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Confirmed */}
      {phase === 'confirmed' && confirmed && (
        <div
          data-testid="x402-outcome-banner"
          className="mt-5 rounded-[16px] bg-[#E3F3EA] p-4 text-sm text-[#16733F]"
        >
          <p className="font-semibold">
            {COPY.invoicePanel.confirmedBanner(
              confirmed.orderId,
              formatTusd8Plain(confirmed.amountRaw)
            )}
          </p>
          <a
            href={`${QDAY_EXPLORER_URL}/tx/${confirmed.txHash}`}
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium underline"
          >
            {COPY.invoicePanel.explorerLink}
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      )}

      {/* Failure */}
      {phase === 'failed' && error && (
        <div
          data-testid="x402-outcome-banner"
          className="mt-5 rounded-[16px] border border-[#F3C4C4] bg-rose-50 p-4 text-sm text-[#15171A]"
        >
          <p>{error.message}</p>
          {error.txHash && (
            <a
              href={`${QDAY_EXPLORER_URL}/tx/${error.txHash}`}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#2448D8] underline"
            >
              {COPY.invoicePanel.explorerLink}
              <ArrowUpRight className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="mt-5 space-y-2">
        <div className="flex flex-wrap gap-2.5">
          {(phase === 'idle' || phase === 'failed' || phase === 'quoting') && (
            <button
              type="button"
              disabled={Boolean(quoteDisabledReason) || busy}
              onClick={() => order.quote(selectedSku, supplierAddr)}
              className="min-h-[44px] flex-1 rounded-[14px] bg-[#2448D8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D3BB8] disabled:opacity-50 cursor-pointer"
            >
              {phase === 'quoting'
                ? COPY.invoicePanel.quotingBtn
                : COPY.invoicePanel.quoteBtn}
            </button>
          )}

          {(phase === 'quoted' || phase === 'signing' || phase === 'mining') && quoted && (
            <>
              <button
                type="button"
                data-testid="run-x402-restock-btn"
                disabled={Boolean(payDisabledReason)}
                onClick={() => order.pay(checks)}
                className="min-h-[44px] flex-1 rounded-[14px] bg-[#2448D8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D3BB8] disabled:opacity-50 cursor-pointer"
              >
                {phase === 'signing'
                  ? COPY.invoicePanel.signingBtn
                  : phase === 'mining'
                    ? COPY.invoicePanel.miningBtn
                    : COPY.invoicePanel.payBtn(formatTusd8Plain(quoted.amountRaw))}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={order.cancel}
                className="min-h-[44px] rounded-[14px] border border-[#ECEEF0] px-4 py-3 text-sm font-semibold text-[#15171A] hover:bg-[#EEF0F2] disabled:opacity-50 cursor-pointer"
              >
                {COPY.invoicePanel.cancelBtn}
              </button>
            </>
          )}

          {phase === 'confirmed' && (
            <button
              type="button"
              onClick={order.cancel}
              className="min-h-[44px] flex-1 rounded-[14px] bg-[#2448D8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D3BB8] cursor-pointer"
            >
              {COPY.invoicePanel.newOrderBtn}
            </button>
          )}
        </div>

        {/* Disabled button reasons are always visible */}
        {(phase === 'idle' || phase === 'failed') && quoteDisabledReason && (
          <p className="text-xs text-[#5B636C]">{quoteDisabledReason}</p>
        )}
        {(phase === 'quoted' || phase === 'signing' || phase === 'mining') &&
          payDisabledReason && (
            <p className="text-xs text-[#5B636C]">{payDisabledReason}</p>
          )}
      </div>
    </div>
  );
}
