'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { HanumPayBrand } from '@/components/HanumPayBrand';
import VerifiableReceiptModal from '@/components/VerifiableReceiptModal';
import { StageSimulatorProvider } from '@/lib/stage-simulator-store';
import { CHAPTERS, ChapterId, clampChapter } from './chapters';
import { COPY, fmt } from './copy';
import { useStageStory } from './_hooks/useStageStory';
import { BreakIt } from './_components/BreakIt';
import { ChapterRail } from './_components/ChapterRail';
import { CounterpartyScreen } from './_components/CounterpartyScreen';
import { HappenedPanel } from './_components/HappenedPanel';
import { ShopScreen } from './_components/ShopScreen';

type Tab = 'shop' | 'happened' | 'counterparty';

function StageContent({ initialChapter }: { initialChapter: ChapterId }) {
  const story = useStageStory(initialChapter);
  const { sim, chapter } = story;
  const [tab, setTab] = useState<Tab>('happened');

  // Keep the URL shareable: /stage?chapter=4
  useEffect(() => {
    if (!story.ready) return;
    window.history.replaceState(null, '', chapter === 1 ? '/stage' : `/stage?chapter=${chapter}`);
  }, [chapter, story.ready]);

  const principal = story.loan?.principalUSD8 ?? sim.eligibility.maxLoanUSD8;
  const headline = chapter === 3 ? COPY.story[3](fmt(principal), story.feePct) : COPY.story[chapter];
  const railItems = story.chapterIds.map((id) => ({
    id,
    name: CHAPTERS[id].name,
    outcome: story.railOutcome(id),
    status: story.status(id),
    clickable: story.canGo(id),
  }));
  const hasMain = Boolean(story.events[story.mainKey]);
  const onAttack = Boolean(story.focusKey?.startsWith('attack:'));
  const col = (t: Tab) => `${tab === t ? 'block' : 'hidden'} min-[900px]:block`;

  return (
    <div className="font-landing min-h-screen bg-[#EEF0F2] text-[#15171A] selection:bg-[#9FE8C3]">
      <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <HanumPayBrand href="/" variant="light" size={28} alwaysShowText />
          <span className="rounded-full border-[1.5px] border-[#B25E00] px-2.5 py-1 text-xs font-semibold text-[#B25E00]">{COPY.header.badge}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={story.restart}
            className="inline-flex h-10 items-center rounded-[12px] border border-[#D6DADE] bg-white px-4 text-[13px] font-semibold hover:bg-[#F7F8F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] cursor-pointer"
          >
            {COPY.header.restart}
          </button>
          <Link
            href="/app"
            className="inline-flex h-10 items-center rounded-[12px] bg-[#15171A] px-4 text-[13px] font-semibold text-white hover:bg-[#2A2D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2"
          >
            {COPY.header.openApp}
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 pb-20 sm:px-8">
        <ChapterRail items={railItems} onSelect={story.setChapter} />

        <div className="flex flex-col gap-2">
          <h1 className="max-w-[820px] text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[36px]">{headline}</h1>
          <p className="max-w-[720px] text-[15px] leading-relaxed text-[#5B636C]">{COPY.lead[chapter]}</p>
        </div>

        {!story.ready ? (
          <p role="status" className="rounded-3xl bg-white p-8 text-center text-[15px] text-[#5B636C]">
            {COPY.panel.preparing}
          </p>
        ) : (
          <div data-testid={chapter === 4 ? 'stage-x402-sandbox' : undefined} className="rounded-[32px] bg-[#E3E6E9] p-4 sm:p-6">
            <div role="tablist" aria-label="Stage view" className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 min-[900px]:hidden">
              {(['shop', 'happened', 'counterparty'] as Tab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={`h-10 rounded-xl text-[13px] font-semibold cursor-pointer ${tab === t ? 'bg-[#15171A] text-white' : 'text-[#5B636C]'}`}
                >
                  {COPY.tabs[t]}
                </button>
              ))}
            </div>
            <div className="grid gap-5 min-[900px]:grid-cols-[300px_1fr_300px]">
              <div className={col('shop')}>
                <ShopScreen story={story} />
              </div>
              <div className={col('happened')}>
                <HappenedPanel
                  eventKey={story.focusKey}
                  event={story.current}
                  preview={story.preview}
                  cta={story.cta}
                  busy={story.busy}
                  notice={story.notice}
                  onOpenReceipt={() => story.current?.receipt && sim.openReceipt(story.current.receipt)}
                  onBackToMain={hasMain ? story.focusMain : undefined}
                  showBack={onAttack && hasMain}
                  showOutcome={chapter === 4}
                />
              </div>
              <div className={col('counterparty')}>
                <CounterpartyScreen story={story} />
              </div>
            </div>
          </div>
        )}

        {story.ready && story.attacksUnlocked(chapter) ? (
          <BreakIt
            defs={CHAPTERS[chapter].attacks}
            results={story.attackResults}
            busy={story.busy}
            focusKey={story.focusKey}
            onRun={story.runAttack}
            onFocus={story.focusAttack}
          />
        ) : null}
      </main>

      <VerifiableReceiptModal receiptOverride={sim.activeReceipt} onCloseOverride={sim.closeReceipt} />
    </div>
  );
}

function StageFromUrl() {
  const params = useSearchParams();
  const initial = clampChapter(params.get('chapter') ? Number(params.get('chapter')) : 1);
  return <StageContent initialChapter={initial} />;
}

export default function InteractiveStagePage() {
  return (
    <StageSimulatorProvider>
      <Suspense fallback={null}>
        <StageFromUrl />
      </Suspense>
    </StageSimulatorProvider>
  );
}
