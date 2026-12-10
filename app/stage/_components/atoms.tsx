'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { Tag } from '../chapters';

/** Primary action: HanumPay green. Only one is shown at a time. */
export const PRIMARY_CLASS =
  'inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-[#9FE8C3] px-6 text-[15px] font-semibold text-[#15171A] transition-colors hover:bg-[#8DDDB4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#D9DEE2] disabled:text-[#7A838C] cursor-pointer';

export const SECONDARY_CLASS =
  'inline-flex h-11 items-center justify-center rounded-[12px] border border-[#D6DADE] bg-white px-4 text-[13px] font-semibold text-[#15171A] transition-colors hover:bg-[#F7F8F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] disabled:opacity-50 cursor-pointer';

export function PrimaryButton({
  children,
  onClick,
  href,
  disabled,
  testid,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  testid?: string;
}) {
  if (href) {
    return (
      <Link href={href} className={PRIMARY_CLASS} data-testid={testid}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} data-testid={testid} className={PRIMARY_CLASS}>
      {children}
    </button>
  );
}

const TAG_STYLE: Record<Tag, string> = {
  Contract: 'border-[#16733F]/40 bg-[#E3F3EA] text-[#16733F]',
  'AI, off-chain': 'border-[#B25E00]/40 bg-[#FFF3E0] text-[#B25E00]',
  'HTTP 402': 'border-[#5B636C]/30 bg-[#F1F3F5] text-[#5B636C]',
};

export function TagPill({ tag }: { tag: Tag }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${TAG_STYLE[tag]}`}>
      {tag}
    </span>
  );
}

export function StatusPill({ tone, children }: { tone: 'green' | 'grey' | 'amber'; children: React.ReactNode }) {
  const style =
    tone === 'green'
      ? 'bg-[#E3F3EA] text-[#16733F]'
      : tone === 'amber'
        ? 'bg-[#FFF3E0] text-[#B25E00]'
        : 'bg-[#ECEEF0] text-[#5B636C]';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>{children}</span>;
}

export function Meter({ value, max, dark }: { value: number; max: number; dark?: boolean }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`h-2 overflow-hidden rounded-full ${dark ? 'bg-[#2C3136]' : 'bg-[#ECEEF0]'}`}
    >
      <div className={`h-full rounded-full ${dark ? 'bg-[#7EE2A8]' : 'bg-[#16733F]'}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Slides a new item in; shows the final state instantly with reduced motion. */
export function SlideIn({ children, id }: { children: React.ReactNode; id: string | number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      key={id}
      initial={reduced ? false : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-medium text-[#5B636C]">{children}</p>;
}

export function Inset({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-[#F4F6F7] p-3.5 ${className}`}>{children}</div>;
}
