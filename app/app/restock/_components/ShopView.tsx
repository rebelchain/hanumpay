'use client';

import React from 'react';
import { COPY, formatTusd8Plain, formatWibTime } from '../copy';
import type { useSpendCards } from '../_hooks/useSpendCards';
import type { useVaultReadiness } from '../_hooks/useVaultReadiness';
import type { useX402Order } from '../_hooks/useX402Order';
import { CardComposer } from './CardComposer';
import { InvoicePanel } from './InvoicePanel';
import { SpendCard } from './SpendCard';

const GRID = 'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]';
const CTA =
  'mt-4 min-h-[44px] rounded-[14px] bg-[#2448D8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D3BB8] disabled:opacity-50 cursor-pointer';

/** Picks exactly one primary view for the current card state. */
export function ShopView(props: {
  cards: ReturnType<typeof useSpendCards>;
  readiness: ReturnType<typeof useVaultReadiness>;
  order: ReturnType<typeof useX402Order>;
  composing: boolean;
  setComposing: (v: boolean) => void;
  revoking: boolean;
  onRevoke: (sessionId: `0x${string}`) => Promise<void>;
}) {
  const { cards, readiness, order, composing, setComposing, revoking, onRevoke } = props;
  const card = cards.selectedCard;

  if (!card || card.status === 'revoked' || composing) {
    return (
      <CardComposer
        allowance={readiness.allowance}
        approving={readiness.approving}
        serverAgentWallet={cards.serverAgentWallet}
        hasExistingCards={cards.cards.length > 0}
        onApproveVault={readiness.approveVault}
        onCreated={async () => {
          setComposing(false);
          cards.selectCard('');
          await cards.refresh();
        }}
        onCancel={() => setComposing(false)}
      />
    );
  }

  const side = (
    <SpendCard
      card={card}
      allCards={cards.cards}
      nowUnixSec={cards.nowUnixSec}
      revoking={revoking}
      onRevoke={onRevoke}
      onSelectCard={cards.selectCard}
      onRequestNewCard={() => setComposing(true)}
    />
  );

  if (card.status === 'expired') {
    return (
      <div className={GRID}>
        <div className="rounded-[24px] bg-white p-6">
          <p className="text-sm text-[#5B636C]">
            {COPY.headlines.expiredCard(formatWibTime(Number(card.expiresAt)))}
          </p>
          <button type="button" onClick={() => setComposing(true)} className={CTA}>
            {COPY.spendCard.newCardBtn}
          </button>
        </div>
        {side}
      </div>
    );
  }

  if (readiness.needsAllowanceForCard) {
    return (
      <div className={GRID}>
        <div className="rounded-[24px] bg-white p-6">
          <h2 className="text-lg font-semibold">{COPY.allowanceGate.heading}</h2>
          <p className="mt-1.5 text-sm text-[#5B636C]">{COPY.allowanceGate.body}</p>
          <p className="mt-3 text-xs text-[#5B636C] tabular-nums">
            {COPY.allowanceGate.currentLabel}: {formatTusd8Plain(readiness.allowance)} tUSD8 ·{' '}
            {COPY.allowanceGate.neededLabel}: {formatTusd8Plain(card.dailyLimit)} tUSD8
          </p>
          <button
            type="button"
            disabled={readiness.approving}
            onClick={() => readiness.approveVault(card.dailyLimit)}
            className={CTA}
          >
            {readiness.approving ? COPY.allowanceGate.approvingBtn : COPY.allowanceGate.approveBtn}
          </button>
        </div>
        {side}
      </div>
    );
  }

  return (
    <div className={GRID}>
      <InvoicePanel
        card={card}
        order={order}
        checks={readiness.checks}
        allChecksOk={readiness.allChecksOk}
        firstFailureReason={readiness.firstFailureReason}
      />
      {side}
    </div>
  );
}
