'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { useHanumPay } from '@/lib/hanumpay-store';
import { COPY, formatTusd8Plain, formatWibTime } from './copy';
import { mapVaultError } from './errors';
import { useSpendCards } from './_hooks/useSpendCards';
import { usePaymentEvents } from './_hooks/usePaymentEvents';
import { useVaultReadiness } from './_hooks/useVaultReadiness';
import { useX402Order } from './_hooks/useX402Order';
import { GuardrailTests } from './_components/GuardrailTests';
import { NotaList } from './_components/NotaList';
import { ShopView } from './_components/ShopView';
import { TechnicalDetailsDrawer, WorkspaceTopBar } from './_components/WorkspaceHeader';

type Tab = 'shop' | 'guardrails';

export default function RestockPage() {
  const { wallet, connectQDayWallet, disconnectWallet } = useHanumPay();
  const cards = useSpendCards();
  const card = cards.selectedCard;
  const order = useX402Order({ card, onSettled: cards.refresh });
  const readiness = useVaultReadiness(card, order.quoted?.amountRaw);
  const payments = usePaymentEvents({ merchant: wallet.address }, wallet.connected);

  const [tab, setTab] = useState<Tab>('shop');
  const [composing, setComposing] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  useEffect(() => {
    if (order.phase !== 'confirmed') return;
    void readiness.refresh();
    void payments.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.phase]);

  async function handleRevoke(sessionId: `0x${string}`) {
    setRevoking(true);
    setRevokeError(null);
    try {
      await cards.revokeCard(sessionId);
    } catch (err) {
      setRevokeError(mapVaultError(err).message);
    } finally {
      setRevoking(false);
    }
  }

  const headline = !card
    ? COPY.headlines.noCard
    : card.status === 'revoked'
      ? COPY.headlines.revokedCard
      : card.status === 'expired'
        ? COPY.headlines.expiredCard(formatWibTime(Number(card.expiresAt)))
        : readiness.needsAllowanceForCard
          ? COPY.headlines.needsAllowance(formatTusd8Plain(card.dailyLimit))
          : COPY.headlines.activeCard(formatTusd8Plain(card.remainingDailyBudget));
  const lead = !card
    ? COPY.headlines.composerLead
    : card.holder === 'server'
      ? COPY.headlines.holderServer
      : COPY.headlines.holderSelf;

  return (
    <AppShell title="Restock" group={COPY.header.groupShop} hideDefaultHeader canvasClassName="bg-[#EEF0F2]">
      <div className="space-y-6 font-sans text-[#15171A]">
        <WorkspaceTopBar
          group={COPY.header.groupShop}
          page={COPY.header.pageRestock}
          secondsSinceUpdate={cards.secondsSinceUpdate}
          walletConnected={wallet.connected}
          walletAddress={wallet.address}
          walletConnecting={wallet.isConnecting}
          onConnect={connectQDayWallet}
          onDisconnect={disconnectWallet}
        />

        {!wallet.connected ? (
          <div className="rounded-[24px] bg-white p-8 text-center shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)]">
            <h1 className="text-2xl font-bold">{COPY.disconnected.heading}</h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#5B636C]">{COPY.disconnected.lead}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={connectQDayWallet} className="rounded-[14px] bg-[#2448D8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D3BB8] cursor-pointer">
                {COPY.disconnected.connectBtn}
              </button>
              <Link href="/stage" className="rounded-[14px] border border-[#ECEEF0] px-5 py-3 text-sm font-semibold hover:bg-[#EEF0F2]">
                {COPY.disconnected.sandboxLink}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <header data-testid="x402-mode-banner" className="space-y-1.5">
              <h1 className="text-[28px] font-bold leading-tight tracking-tight tabular-nums sm:text-[34px]">{headline}</h1>
              <p className="max-w-2xl text-sm text-[#5B636C]">{lead}</p>
            </header>

            <div role="tablist" className="inline-flex rounded-[14px] bg-[#E3E6E9] p-1 text-sm">
              {(['shop', 'guardrails'] as const).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
                  className={`rounded-[12px] px-4 py-1.5 font-medium cursor-pointer ${tab === t ? 'bg-white' : 'text-[#5B636C]'}`}>
                  {t === 'shop' ? COPY.tabs.shop : COPY.tabs.guardrails}
                </button>
              ))}
            </div>

            {tab === 'guardrails' ? (
              <GuardrailTests card={card?.status === 'active' ? card : null} />
            ) : (
              <>
                <div className="rounded-[32px] bg-[#E3E6E9] p-4 sm:p-6">
                  <ShopView cards={cards} readiness={readiness} order={order} composing={composing}
                    setComposing={setComposing} revoking={revoking} onRevoke={handleRevoke} />
                  {revokeError && <p className="mt-3 text-xs text-[#B42318]">{revokeError}</p>}
                </div>
                <NotaList events={payments.events} />
              </>
            )}
            <TechnicalDetailsDrawer raw402Payload={order.raw402Payload} />
          </>
        )}
      </div>
    </AppShell>
  );
}
