'use client';

import React from 'react';
import { StageStory } from '../_hooks/useStageStory';
import { COPY, QUICK_PRESETS, REPAY_SALE_TUSD8, fmt, formatIdr } from '../copy';
import { Inset, Label, Meter, SECONDARY_CLASS, StatusPill } from './atoms';

const PRESET_ON =
  'inline-flex h-11 items-center justify-center rounded-[12px] border border-[#15171A] bg-[#15171A] px-4 text-[13px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] disabled:opacity-50 cursor-pointer';
import { PhoneFrame } from './PhoneFrame';

/** Left phone: always Warung Bu Sri. Switches content by chapter. */
export function ShopScreen({ story }: { story: StageStory }) {
  return (
    <PhoneFrame title="Warung Bu Sri" role="Shop" label="Shop phone">
      {story.chapter === 1 && <Sell story={story} />}
      {story.chapter === 2 && <Readiness story={story} />}
      {story.chapter === 3 && <Offer story={story} />}
      {story.chapter === 4 && <SpendCard story={story} />}
      {story.chapter === 5 && <LoanProgress story={story} />}
    </PhoneFrame>
  );
}

function Sell({ story }: { story: StageStory }) {
  const { buyers, sim, sellAmount, setSellAmount, busy } = story;
  const last = sim.receipts[0];
  return (
    <>
      <Inset>
        <Label>Take a payment</Label>
        <div role="group" aria-label="Amount" className="mt-2 grid grid-cols-2 gap-2">
          {QUICK_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={sellAmount === p.tusd8}
              disabled={busy !== null}
              onClick={() => setSellAmount(p.tusd8)}
              className={`${sellAmount === p.tusd8 ? PRESET_ON : SECONDARY_CLASS} tabular-nums`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </Inset>
      <Inset>
        <div className="flex items-baseline justify-between">
          <Label>Different buyers</Label>
          <span className="text-[15px] font-semibold tabular-nums text-[#15171A]">{Math.min(buyers, 5)} / 5</span>
        </div>
        <div className="mt-2">
          <Meter value={Math.min(buyers, 5)} max={5} />
        </div>
      </Inset>
      {last ? (
        <Inset>
          <Label>Last receipt</Label>
          <p className="mt-1 text-[14px] font-semibold text-[#15171A]">{last.title}</p>
          <p className="text-[13px] tabular-nums text-[#5B636C]">
            {fmt(last.netAmountUSD8)} net · {formatIdr(last.amountUSD8)}
          </p>
        </Inset>
      ) : null}
    </>
  );
}

function Readiness({ story }: { story: StageStory }) {
  const { sim, buyers } = story;
  const s = sim.shopStats;
  const rows: [string, string][] = [
    ['Different buyers', `${buyers} / 5`],
    ['Sales history', `${s.salesHistoryDays} days`],
    ['30-day revenue', fmt(s.totalSales30dUSD8)],
    ['Limit, 10% of revenue (max 500)', fmt(sim.eligibility.maxLoanUSD8)],
  ];
  return (
    <Inset className="flex flex-col gap-3">
      <Label>Credit readiness</Label>
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-3 border-b border-[#E3E6E9] pb-2 last:border-0 last:pb-0">
          <span className="text-[13px] text-[#5B636C]">{k}</span>
          <span className="text-[15px] font-semibold tabular-nums text-[#15171A]">{v}</span>
        </div>
      ))}
    </Inset>
  );
}

function Offer({ story }: { story: StageStory }) {
  const { loan, sim, declineOffer, busy } = story;
  if (!loan) {
    return (
      <Inset>
        <Label>Credit offer</Label>
        <p className="mt-1 text-[13px] text-[#5B636C]">No offer yet. Run the credit check first.</p>
      </Inset>
    );
  }
  const total = loan.principalUSD8 + loan.flatFeeUSD8;
  const accepted = loan.status === 'Active' || loan.status === 'Repaid';
  return (
    <>
      <Inset className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <Label>Working capital offer</Label>
          {accepted ? <StatusPill tone="green">Accepted</StatusPill> : <StatusPill tone="grey">Waiting</StatusPill>}
        </div>
        <p className="text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#15171A]">{fmt(loan.principalUSD8)}</p>
        <p className="text-[13px] tabular-nums text-[#5B636C]">{formatIdr(loan.principalUSD8)}</p>
        {[
          ['Flat fee', fmt(loan.flatFeeUSD8)],
          ['Total to repay', fmt(total)],
          ['Repaid from sales', `${loan.repayPctBps / 100}% each`],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between text-[13px]">
            <span className="text-[#5B636C]">{k}</span>
            <span className="font-semibold tabular-nums text-[#15171A]">{v}</span>
          </div>
        ))}
        <p className="text-[12px] text-[#16733F]">No due date, no late fee.</p>
      </Inset>
      {accepted ? (
        <Inset>
          <Label>Shop wallet</Label>
          <p className="text-[20px] font-semibold tabular-nums text-[#15171A]">{fmt(sim.shopAvailableTusd8)}</p>
        </Inset>
      ) : (
        <button type="button" onClick={declineOffer} disabled={busy !== null} className={SECONDARY_CLASS}>
          Decline The Offer
        </button>
      )}
    </>
  );
}

function SpendCard({ story }: { story: StageStory }) {
  const { x402, restock } = story;
  const p = x402.policy;
  const used = p.spentTodayRaw / 1e6;
  const cap = p.dailyLimitRaw / 1e6;
  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl bg-[#15171A] p-4 text-white">
        <div className="flex items-center justify-between">
          <span className="text-xs text-white/70">Agent spend card</span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.revoked ? 'bg-[#FFF3E0] text-[#B25E00]' : 'bg-[#2C3136] text-[#7EE2A8]'}`}>
            {p.revoked ? 'Pulled' : 'Active'}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] text-white/70">Used today</span>
          <span className="text-[17px] font-semibold tabular-nums">
            {fmt(used)} / {fmt(cap)}
          </span>
        </div>
        <Meter value={used} max={cap} dark />
        <p className="text-[12px] text-white/70">
          Max {fmt(p.maxPerTxRaw / 1e6)} per invoice · only {p.supplierName}
        </p>
      </div>
      <Inset className="flex flex-col gap-1.5">
        <Label>Invoice from Pak Joko</Label>
        <p className="text-[14px] font-semibold text-[#15171A]">Cooking oil 2L, 1 pack</p>
        <p className="text-[24px] font-semibold tabular-nums text-[#15171A]">{restock ? fmt(restock.amount) : '—'}</p>
        <p className="text-[12px] text-[#5B636C]">{restock ? 'Price set by the supplier' : 'The price comes from Pak Joko, not the shop'}</p>
        {restock ? <StatusPill tone="green">Paid · order {restock.orderId}</StatusPill> : null}
      </Inset>
    </>
  );
}

function LoanProgress({ story }: { story: StageStory }) {
  const { sim, ch5Sales } = story;
  const loan = sim.activeLoan ?? sim.lastRepaidLoan;
  const passport = sim.creditPassports[0];
  if (!loan) {
    return (
      <Inset>
        <Label>Loan progress</Label>
        <p className="mt-1 text-[13px] text-[#5B636C]">No loan yet. Accept an offer in chapter 3.</p>
      </Inset>
    );
  }
  const total = loan.principalUSD8 + loan.flatFeeUSD8;
  const repaid = loan.status === 'Repaid' ? total : loan.totalRepaidUSD8;
  return (
    <>
      <Inset className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <Label>Loan progress</Label>
          {loan.status === 'Repaid' ? <StatusPill tone="green">Paid off</StatusPill> : null}
        </div>
        <p className="text-[24px] font-semibold tabular-nums text-[#15171A]">
          {fmt(repaid)} <span className="text-[15px] font-medium text-[#5B636C]">of {fmt(total)}</span>
        </p>
        <Meter value={repaid} max={total} />
        <p className="text-[12px] text-[#5B636C]">
          {loan.status === 'Repaid' ? 'No balance left.' : `Next sale of ${formatIdr(REPAY_SALE_TUSD8)}: −10% to the loan`}
        </p>
        {ch5Sales > 0 && loan.status !== 'Repaid' ? <p className="text-[12px] text-[#16733F]">{ch5Sales} {ch5Sales === 1 ? 'sale' : 'sales'} paid back so far</p> : null}
      </Inset>
      {passport && loan.status === 'Repaid' ? (
        <div className="flex flex-col gap-1 rounded-2xl bg-[#15171A] p-4 text-white">
          <span className="text-xs text-[#7EE2A8]">Credit passport</span>
          <span className="text-[22px] font-semibold tabular-nums">Limit {fmt(passport.newCreditLimitUSD8)}</span>
          <span className="text-[12px] text-white/70">Repaid in {passport.daysToRepay} days</span>
        </div>
      ) : null}
    </>
  );
}

// keep COPY referenced so copy edits stay type-checked here
void COPY;
