'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { StoryEvent } from '../_hooks/useStageStory';
import { Cta } from '../_hooks/useStageStory';
import { StoryRow } from '../chapters';
import { COPY } from '../copy';
import { PrimaryButton, SECONDARY_CLASS, TagPill } from './atoms';

export function HappenedPanel({
  eventKey,
  event,
  preview,
  cta,
  busy,
  notice,
  onOpenReceipt,
  onBackToMain,
  showBack,
  showOutcome,
}: {
  eventKey: string | undefined;
  event: StoryEvent | undefined;
  preview: StoryRow[];
  cta: Cta;
  busy: string | null;
  notice: string | null;
  onOpenReceipt: () => void;
  onBackToMain?: () => void;
  showBack: boolean;
  showOutcome: boolean;
}) {
  const reduced = useReducedMotion();
  const rows = event?.rows ?? preview;
  const live = Boolean(event);

  return (
    <section aria-label={COPY.panel.title} className="flex min-h-[520px] flex-col gap-4 rounded-3xl bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#15171A]">{live ? COPY.panel.title : COPY.panel.about}</h2>
        {showBack && onBackToMain ? (
          <button type="button" onClick={onBackToMain} className="text-xs font-semibold text-[#166534] underline-offset-2 hover:underline cursor-pointer">
            {COPY.panel.backToMain}
          </button>
        ) : null}
      </div>

      {showOutcome && event?.outcome ? (
        <p data-testid="stage-x402-outcome" className="font-mono text-xs text-[#5B636C]">
          {event.outcome}
        </p>
      ) : null}

      <ol className={`flex flex-col gap-3 ${live ? '' : 'opacity-70'}`} aria-live="polite">
        {rows.map((r, i) => (
          <motion.li
            key={`${eventKey ?? 'preview'}-${i}`}
            initial={reduced || !live ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: reduced ? 0 : i * 0.07, duration: 0.26, ease: 'easeOut' }}
            className="flex gap-3 rounded-2xl bg-[#F4F6F7] p-3.5"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E3F3EA] text-xs font-semibold text-[#16733F]">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#15171A]">{r.title}</p>
                <TagPill tag={r.tag} />
              </div>
              <p className="mt-1 break-words text-[13px] leading-relaxed text-[#5B636C]">{r.detail}</p>
            </div>
          </motion.li>
        ))}
      </ol>

      {live ? (
        <div className="flex flex-col gap-2">
          <details className="rounded-2xl border border-[#ECEEF0] p-3">
            <summary className="cursor-pointer text-[13px] font-semibold text-[#15171A]">{COPY.panel.rawTrace}</summary>
            <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-[#5B636C]">{event?.trace}</pre>
          </details>
          {event?.receipt ? (
            <button type="button" onClick={onOpenReceipt} className="self-start text-[13px] font-semibold text-[#166534] underline-offset-2 hover:underline cursor-pointer">
              {COPY.panel.openReceipt}
            </button>
          ) : null}
        </div>
      ) : null}

      {notice ? (
        <p role="status" className="rounded-xl bg-[#FFF3E0] px-3 py-2 text-[13px] text-[#B25E00]">
          {notice}
        </p>
      ) : null}

      <div className="mt-auto flex flex-col gap-2">
        <PrimaryButton onClick={cta.onClick} href={cta.href} disabled={cta.disabled || busy !== null} testid={cta.testid}>
          {busy !== null ? COPY.panel.working : cta.label}
        </PrimaryButton>
        {cta.secondary ? (
          <button type="button" onClick={cta.secondary.onClick} disabled={busy !== null} className={SECONDARY_CLASS}>
            {cta.secondary.label}
          </button>
        ) : null}
      </div>
    </section>
  );
}
