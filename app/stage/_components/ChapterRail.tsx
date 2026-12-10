'use client';

import React from 'react';
import { ChapterId } from '../chapters';
import { COPY } from '../copy';

export interface RailItem {
  id: ChapterId;
  name: string;
  outcome: string;
  status: 'done' | 'now' | 'next';
  clickable: boolean;
}

export function ChapterRail({ items, onSelect }: { items: RailItem[]; onSelect: (id: ChapterId) => void }) {
  return (
    <nav aria-label={COPY.rail.aria} className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <ol className="flex min-w-[860px] gap-2 sm:min-w-0 sm:grid sm:grid-cols-5">
        {items.map((it) => {
          const label = it.status === 'done' ? COPY.rail.done : it.status === 'now' ? COPY.rail.now : COPY.rail.next;
          const dark = it.status === 'now';
          const base = `flex w-full flex-col items-start gap-1 rounded-2xl px-4 py-3.5 text-left transition-colors`;
          const tone = dark
            ? 'bg-[#15171A] text-white'
            : it.status === 'done'
              ? 'bg-white text-[#15171A] hover:bg-[#F7F8F9]'
              : 'bg-[#E3E6E9] text-[#7A838C]';
          const inner = (
            <>
              <span className={`text-xs font-semibold ${dark ? 'text-[#7EE2A8]' : it.status === 'done' ? 'text-[#16733F]' : 'text-[#7A838C]'}`}>
                {label}
              </span>
              <span className="text-[17px] font-semibold tracking-[-0.02em]">
                {it.id}. {it.name}
              </span>
              <span className={`text-[13px] tabular-nums ${dark ? 'text-white/70' : 'text-[#5B636C]'}`}>{it.outcome}</span>
            </>
          );
          return (
            <li key={it.id} className="min-w-[164px] flex-1">
              {it.clickable ? (
                <button type="button" onClick={() => onSelect(it.id)} className={`${base} ${tone} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534]`}>
                  {inner}
                </button>
              ) : (
                <div aria-current={dark ? 'step' : undefined} className={`${base} ${tone}`}>
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
