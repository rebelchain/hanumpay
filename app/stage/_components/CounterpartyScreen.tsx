'use client';

import React from 'react';
import { StageStory } from '../_hooks/useStageStory';
import { CHAPTERS } from '../chapters';
import { fmt, formatIdr } from '../copy';
import { derivePool, poolBeforeLoan } from '../_lib/pool';
import { SUPPLIER_CATALOGS, PAK_JOKO_SUPPLIER_ADDRESS } from '@/lib/x402-protocol';
import { Inset, Label, Meter, SlideIn, StatusPill, TagPill } from './atoms';
import { PhoneFrame } from './PhoneFrame';

const SKU_NAMES: Record<string, string> = {
  'OIL-2L-CASE': 'Cooking oil 2L',
  'RICE-5KG': 'Rice 5kg',
  'SUGAR-1KG-BUNDLE': 'Sugar 1kg',
};

/** Right phone: the counterparty of the current chapter. */
export function CounterpartyScreen({ story }: { story: StageStory }) {
  const cp = CHAPTERS[story.chapter].counterparty;
  return (
    <PhoneFrame title={cp.name} role={cp.role} label="Counterparty phone">
      {story.chapter === 1 && <Customer story={story} />}
      {story.chapter === 2 && <Underwriter story={story} />}
      {story.chapter === 3 && <PoolLiquidity story={story} />}
      {story.chapter === 4 && <Supplier story={story} />}
      {story.chapter === 5 && <PoolRepayments story={story} />}
    </PhoneFrame>
  );
}

function Customer({ story }: { story: StageStory }) {
  const paid = Boolean(story.events['main:1']);
  return (
    <>
      <Inset className="flex flex-col gap-2">
        <Label>Pay with QRIS</Label>
        <p className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#15171A]">{formatIdr(story.sellAmount)}</p>
        <p className="text-[13px] text-[#5B636C]">To: Warung Bu Sri</p>
      </Inset>
      <div className="mx-auto grid h-36 w-36 grid-cols-7 gap-[3px] rounded-2xl border border-[#ECEEF0] bg-white p-3" aria-hidden="true">
        {Array.from({ length: 49 }).map((_, i) => (
          <span key={i} className={`rounded-[2px] ${[0, 1, 2, 4, 5, 6, 7, 13, 14, 20, 21, 27, 28, 29, 35, 36, 42, 43, 44, 46, 47, 48, 10, 17, 25, 33, 39, 31].includes(i) ? 'bg-[#15171A]' : 'bg-transparent'}`} />
        ))}
      </div>
      {paid ? (
        <SlideIn id={story.buyers}>
          <StatusPill tone="green">Paid</StatusPill>
        </SlideIn>
      ) : (
        <StatusPill tone="grey">Waiting for payment</StatusPill>
      )}
    </>
  );
}

function Underwriter({ story }: { story: StageStory }) {
  const { audit, gates, sim } = story;
  const checks = sim.proposedLoan || sim.activeLoan || sim.lastRepaidLoan ? (gates ?? sim.eligibility.checks) : sim.eligibility.checks;
  return (
    <>
      <Inset className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>AI verdict</Label>
          <TagPill tag="AI, off-chain" />
        </div>
        {audit ? (
          <SlideIn id={audit.verdict + audit.summary.length}>
            <p className="text-[15px] font-semibold text-[#15171A]">{audit.verdict === 'APPROVE' ? 'Looks like real shop traffic' : 'Looks like wash trading'}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#5B636C]">{audit.summary}</p>
          </SlideIn>
        ) : (
          <p className="text-[13px] text-[#5B636C]">Waiting for the check</p>
        )}
      </Inset>
      <Inset className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>Contract gates</Label>
          <TagPill tag="Contract" />
        </div>
        <ul className="flex flex-col gap-1.5">
          {checks.map((c) => (
            <li key={c.label} className="flex items-start gap-2 text-[12px] leading-snug">
              <span className={`mt-[1px] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${c.passed ? 'bg-[#E3F3EA] text-[#16733F]' : 'bg-[#FFF3E0] text-[#B25E00]'}`} aria-hidden="true">
                {c.passed ? '✓' : '!'}
              </span>
              <span className="text-[#15171A]">
                {c.label}
                <span className="block text-[#5B636C]">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </Inset>
    </>
  );
}

function PoolLiquidity({ story }: { story: StageStory }) {
  const { sim, loan } = story;
  const now = derivePool(sim.shopStats);
  const funded = sim.activeLoan && loan ? poolBeforeLoan(now, loan.principalUSD8) : null;
  const before = funded ?? now;
  return (
    <>
      <Inset className="flex flex-col gap-2">
        <Label>Pool cash available</Label>
        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-[22px] font-semibold text-[#15171A]">{fmt(before.available)}</span>
          {funded ? (
            <>
              <span className="text-[#5B636C]">→</span>
              <SlideIn id={now.available}>
                <span className="text-[22px] font-semibold text-[#16733F]">{fmt(now.available)}</span>
              </SlideIn>
            </>
          ) : null}
        </div>
        <p className="text-[12px] text-[#5B636C]">{funded ? 'Before and after the loan' : 'Waiting for Bu Sri to accept'}</p>
      </Inset>
      <Inset className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <Label>Utilization, cap 80%</Label>
          <span className="text-[15px] font-semibold tabular-nums text-[#15171A]">{now.utilPct.toFixed(1)}%</span>
        </div>
        <Meter value={now.utilPct} max={100} />
        {funded ? <p className="text-[12px] tabular-nums text-[#5B636C]">Was {funded.utilPct.toFixed(1)}% before the loan</p> : null}
      </Inset>
    </>
  );
}

function Supplier({ story }: { story: StageStory }) {
  const { restock } = story;
  const catalog = SUPPLIER_CATALOGS[PAK_JOKO_SUPPLIER_ADDRESS.toLowerCase() as `0x${string}`];
  return (
    <>
      {restock ? (
        <SlideIn id={restock.orderId}>
          <div className="flex flex-col gap-1.5 rounded-2xl bg-[#E3F3EA] p-3.5">
            <span className="text-xs font-semibold text-[#16733F]">New paid order</span>
            <span className="text-[26px] font-semibold tabular-nums text-[#15171A]">+{fmt(restock.amount)}</span>
            <span className="text-[13px] text-[#15171A]">{restock.itemName}</span>
            <span className="text-[12px] text-[#5B636C]">From Warung Bu Sri · {restock.orderId}</span>
          </div>
        </SlideIn>
      ) : (
        <Inset>
          <Label>Orders</Label>
          <p className="mt-1 text-[13px] text-[#5B636C]">Waiting for an order</p>
        </Inset>
      )}
      <Inset className="flex flex-col gap-2">
        <Label>Pak Joko’s price list</Label>
        {catalog.items.map((i) => (
          <div key={i.sku} className="flex justify-between text-[13px]">
            <span className="text-[#15171A]">{SKU_NAMES[i.sku] ?? i.name}</span>
            <span className="font-semibold tabular-nums text-[#15171A]">{fmt(Number(i.priceRaw) / 1e6)}</span>
          </div>
        ))}
      </Inset>
    </>
  );
}

function PoolRepayments({ story }: { story: StageStory }) {
  const { sim } = story;
  const repayments = sim.poolEvents.filter((e) => e.type === 'RepaymentReceived').slice(0, 4);
  const loan = sim.lastRepaidLoan;
  return (
    <>
      <Inset className="flex flex-col gap-2">
        <Label>Repayments arriving</Label>
        {repayments.length === 0 ? (
          <p className="text-[13px] text-[#5B636C]">No repayments yet</p>
        ) : (
          repayments.map((e, i) => (
            <SlideIn key={`${e.id}-${i}`} id={e.id}>
              <div className="flex justify-between text-[13px]">
                <span className="text-[#15171A]">From sales</span>
                <span className="font-semibold tabular-nums text-[#16733F]">+{fmt(e.amountUSD8)}</span>
              </div>
            </SlideIn>
          ))
        )}
      </Inset>
      <Inset className="flex flex-col gap-1">
        <Label>Fee earned on payoff</Label>
        <p className="text-[22px] font-semibold tabular-nums text-[#15171A]">{loan ? fmt(loan.flatFeeUSD8) : '—'}</p>
        <p className="text-[12px] text-[#5B636C]">{loan ? 'Paid by Bu Sri, flat 5%' : 'Appears once the loan is paid off'}</p>
      </Inset>
    </>
  );
}
