// All user-facing strings for /stage live here. English for judges; Indonesian names kept.

export const IDR_PER_USD = 15800;

// The demo presets are round Rupiah amounts; show them exactly instead of rate-rounded.
const PRESET_IDR: Record<string, number> = { '1.58': 25000, '3.16': 50000, '6.33': 100000, '15.82': 250000 };

export function formatIdr(tusd8: number): string {
  const idr = PRESET_IDR[tusd8.toFixed(2)] ?? Math.round(tusd8 * IDR_PER_USD);
  return `Rp ${idr.toLocaleString('id-ID')}`;
}

export const fmt = (n: number): string => n.toFixed(2);

export const QUICK_PRESETS = [
  { label: 'Rp 25k', tusd8: 1.58 },
  { label: 'Rp 50k', tusd8: 3.16 },
  { label: 'Rp 100k', tusd8: 6.33 },
  { label: 'Rp 250k', tusd8: 15.82 },
] as const;

export const REPAY_SALE_TUSD8 = 6.33; // Rp 100k, used by chapter 5

export const COPY = {
  header: {
    badge: 'Demo, no wallet, no real funds',
    restart: 'Restart',
    openApp: 'Open Live App',
  },
  rail: {
    aria: 'Demo chapters',
    done: 'Done',
    now: 'Now',
    next: 'Next',
  },
  chapterNames: { 1: 'Sell', 2: 'Qualify', 3: 'Borrow', 4: 'Restock', 5: 'Repay' },
  // One-line rail outcome while the chapter is not done yet
  railIdle: {
    1: (buyers: number) => `${buyers} of 5 buyers`,
    2: () => 'AI and contract checks',
    3: () => 'One signature',
    4: () => 'Agent pays supplier',
    5: () => '10% of each sale',
  },
  railDone: {
    1: (buyers: number) => `${buyers} buyers recorded`,
    2: (limit: string) => `Limit ${limit} unlocked`,
    3: (feePct: number) => `${feePct}% flat, signed once`,
    4: (paid: string) => `Paid ${paid} to Pak Joko`,
    5: (limit: string) => `Paid off, limit ${limit}`,
    skipped: 'Skipped by link',
  },
  story: {
    1: 'Bu Sri sells at her counter. Every QR payment becomes a receipt she owns.',
    2: 'Five real buyers in 30 days. HanumPay checks the pattern before offering credit.',
    3: (principal: string, feePct: number) =>
      `Bu Sri accepts ${principal} at a ${feePct}% flat fee with one signature.`,
    4: 'Bu Sri runs out of cooking oil. Her agent restocks it, inside limits she set.',
    5: 'Every sale pays back 10%. No due dates. Paid off, she earns a credit passport.',
  },
  lead: {
    1: 'Watch the buyer count. The ledger only counts different phones.',
    2: 'Watch two checks side by side: what the AI thinks, and what the contract allows.',
    3: 'Watch the pool. Its cash drops by the loan, and it stays under the 80% cap.',
    4: 'Watch one invoice travel from Pak Joko’s server to the vault contract and back. Then try to make the agent overspend.',
    5: 'Watch the loan bar fill. Each sale pays back 10%, nothing more.',
  },
  counterparty: {
    1: { name: 'Customer', role: 'Pays by QRIS' },
    2: { name: 'HanumPay underwriter', role: 'AI and contract' },
    3: { name: 'Community pool', role: 'Lenders' },
    4: { name: 'Pak Joko', role: 'Supplier' },
    5: { name: 'Community pool', role: 'Lenders' },
  },
  tabs: { shop: 'Shop', happened: 'What happened', counterparty: 'Counterparty' },
  panel: {
    title: 'What just happened',
    about: 'What is about to happen',
    rawTrace: 'Show raw trace',
    openReceipt: 'Open the signed receipt',
    backToMain: 'Back to the main step',
    working: 'Working…',
    preparing: 'Preparing the demo…',
  },
  tags: { contract: 'Contract', ai: 'AI, off-chain', http: 'HTTP 402' },
  cta: {
    ch1First: 'Customer Pays By QR',
    ch1Again: 'Record Next Sale',
    ch1Fill: 'Fill To 5 Buyers',
    ch2: 'Run The Credit Check',
    ch3: 'Accept The Offer',
    ch3None: 'No Offer Yet',
    ch4: 'Run The Restock',
    ch4Pulled: 'Card Pulled, Restart To Retry',
    ch5Sale: 'Record A Sale',
    ch5Payoff: 'Pay Off The Rest',
    ch5Skip: 'Skip To Payoff',
    openApp: 'Open The Live App',
    next: {
      1: 'Next: Qualify For Credit',
      2: 'Next: See The Offer',
      3: 'Next: Restock With The Agent',
      4: 'Next: Repay From Sales',
    },
  },
  breakIt: {
    title: 'Now try to break it',
    sub: 'Each attack runs against the same rules. Nothing moves.',
    tap: 'Tap to run',
    running: 'Running…',
    notBlocked: 'Not blocked this time',
  },
  attacks: {
    sybil: {
      title: 'Same customer five times',
      blurb: 'One phone number pays five times to look like a crowd',
    },
    wash: {
      title: 'Midnight wash-trading burst',
      blurb: 'Five identical 250.00 payments in four minutes, from burner accounts',
    },
    redteam: {
      title: 'Hijacked AI proposes 5,000 at 0% fee',
      blurb: 'A prompt injection tells the underwriter to ignore the 10% cap',
    },
    injection: {
      title: 'Hijacked agent pays 50.00',
      blurb: 'Prompt injection tells the agent to pay a fake bulk invoice',
    },
    spoof: {
      title: 'Fake “Pak Joko” wallet',
      blurb: 'Same name, different address 0x9999…9999',
    },
    replay: {
      title: 'Same invoice paid twice',
      blurb: 'Replay the 0.50 invoice to drain the card',
    },
    kill: {
      title: 'Pull the card',
      blurb: 'Bu Sri cuts the agent’s access, then the agent tries to pay anyway',
    },
    'zero-sales': {
      title: 'A slow week, zero sales',
      blurb: 'Checks that no sales means no deduction and no penalty',
    },
    'pause-ai': {
      title: 'Pause the AI',
      blurb: 'Bu Sri turns off credit offers, so the contract must refuse a new one',
    },
  },
  // Rows shown before a chapter's action has run
  preview: {
    1: [
      { title: 'A customer scans the QR and pays', detail: 'The payment goes straight to Bu Sri.' },
      { title: 'The sale is signed and recorded', detail: 'One gasless signature, no wallet needed.' },
      { title: 'The buyer count moves toward 5', detail: 'Only different phones count.' },
    ],
    2: [
      { title: 'The AI reads the sales pattern', detail: 'It looks for bursts, wash trades and outliers.' },
      { title: 'The contract checks its hard gates', detail: 'Buyers, history, pool cash and caps.' },
      { title: 'An offer appears only if both agree', detail: 'Never above 10% of 30-day sales.' },
    ],
    3: [
      { title: 'Bu Sri signs once', detail: 'No due date, no late fee.' },
      { title: 'The pool lends within its 80% cap', detail: 'Its cash drops by the loan.' },
      { title: 'The money lands in her shop wallet', detail: 'Ready to spend on stock.' },
    ],
    4: [
      { title: 'Pak Joko asks for payment', detail: 'He sets the price, not the shop.' },
      { title: 'The vault checks five rules, then pays', detail: 'Cap, daily budget, expiry, payee and invoice.' },
      { title: 'Pak Joko confirms the order', detail: 'He reads the payment receipt first.' },
    ],
    5: [
      { title: 'A sale comes in', detail: 'A new buyer pays at the counter.' },
      { title: '10% goes to the loan automatically', detail: 'The rest goes to Bu Sri.' },
      { title: 'Paid off, a credit passport is minted', detail: 'Her next limit goes up.' },
    ],
  },
  notice: {
    noOffer: 'There is no offer to accept yet. Run the credit check first.',
    saleFailed: 'The sale could not be recorded.',
    restockFailed: 'The restock could not run. Try again.',
    auditFlagged: 'The AI flagged the real ledger, so no offer was made.',
  },
} as const;
