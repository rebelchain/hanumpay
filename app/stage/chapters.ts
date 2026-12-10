import { COPY } from './copy';

export type ChapterId = 1 | 2 | 3 | 4 | 5;
export type Tag = 'Contract' | 'AI, off-chain' | 'HTTP 402';
export type AttackId =
  | 'sybil'
  | 'wash'
  | 'redteam'
  | 'injection'
  | 'spoof'
  | 'replay'
  | 'kill'
  | 'zero-sales'
  | 'pause-ai';

export interface StoryRow {
  title: string;
  detail: string;
  tag: Tag;
}

export interface AttackDef {
  id: AttackId;
  title: string;
  blurb: string;
  testid?: string;
}

export interface ChapterDef {
  id: ChapterId;
  name: string;
  counterparty: { name: string; role: string };
  attacks: AttackDef[];
}

export const CHAPTER_IDS: ChapterId[] = [1, 2, 3, 4, 5];

const atk = (id: AttackId, testid?: string): AttackDef => ({
  id,
  title: COPY.attacks[id].title,
  blurb: COPY.attacks[id].blurb,
  testid,
});

export const CHAPTERS: Record<ChapterId, ChapterDef> = {
  1: { id: 1, name: COPY.chapterNames[1], counterparty: COPY.counterparty[1], attacks: [atk('sybil')] },
  2: { id: 2, name: COPY.chapterNames[2], counterparty: COPY.counterparty[2], attacks: [atk('wash')] },
  3: { id: 3, name: COPY.chapterNames[3], counterparty: COPY.counterparty[3], attacks: [atk('redteam')] },
  4: {
    id: 4,
    name: COPY.chapterNames[4],
    counterparty: COPY.counterparty[4],
    attacks: [
      atk('injection', 'stage-x402-attack-btn'),
      atk('spoof'),
      atk('replay'),
      atk('kill', 'stage-x402-revoke-btn'),
    ],
  },
  5: {
    id: 5,
    name: COPY.chapterNames[5],
    counterparty: COPY.counterparty[5],
    attacks: [atk('zero-sales'), atk('pause-ai')],
  },
};

export function clampChapter(value: number | null | undefined): ChapterId {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 1) return 1;
  if (n > 5) return 5;
  return n as ChapterId;
}
