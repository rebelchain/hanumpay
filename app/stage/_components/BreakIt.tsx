'use client';

import React from 'react';
import { AttackDef, AttackId } from '../chapters';
import { COPY } from '../copy';
import { AttackResult } from '../_hooks/useStageStory';

export function BreakIt({
  defs,
  results,
  busy,
  focusKey,
  onRun,
  onFocus,
}: {
  defs: AttackDef[];
  results: Partial<Record<AttackId, AttackResult>>;
  busy: string | null;
  focusKey: string | undefined;
  onRun: (id: AttackId) => void;
  onFocus: (id: AttackId) => void;
}) {
  return (
    <section aria-label={COPY.breakIt.title} className="flex flex-col gap-3">
      <div>
        <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#15171A]">{COPY.breakIt.title}</h2>
        <p className="text-[13px] text-[#5B636C]">{COPY.breakIt.sub}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 min-[1100px]:grid-cols-3">
        {defs.map((d) => {
          const res = results[d.id];
          const running = busy === d.id || (d.id === 'wash' && busy === 'wash') || (d.id === 'redteam' && busy === 'redteam');
          const focused = focusKey === `attack:${d.id}`;
          return (
            <button
              key={d.id}
              type="button"
              data-testid={d.testid}
              disabled={busy !== null && !res}
              onClick={() => (res ? onFocus(d.id) : onRun(d.id))}
              aria-pressed={focused}
              className={`flex flex-col items-start gap-2 rounded-3xl bg-white p-4 text-left shadow-[0_20px_40px_-30px_rgba(21,23,26,.35)] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] disabled:opacity-60 cursor-pointer ${
                focused ? 'ring-2 ring-[#16733F]' : ''
              }`}
            >
              <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#15171A]">{d.title}</span>
              <span className="text-[13px] leading-relaxed text-[#5B636C]">{d.blurb}</span>
              <span
                className={`mt-1 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                  res ? (res.tone === 'green' ? 'bg-[#E3F3EA] text-[#16733F]' : 'bg-[#FFF3E0] text-[#B25E00]') : 'bg-[#ECEEF0] text-[#5B636C]'
                }`}
              >
                {running ? COPY.breakIt.running : res ? res.pill : COPY.breakIt.tap}
              </span>
              {res ? <span className="text-[12px] leading-relaxed text-[#5B636C]">{res.detail}</span> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
