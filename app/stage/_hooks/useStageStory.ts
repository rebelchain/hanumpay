'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStageSimulator } from '@/lib/stage-simulator-store';
import { VerifiableReceipt } from '@/lib/hanumpay-types';
import { CHAPTER_IDS, ChapterId, AttackId, StoryRow, Tag } from '../chapters';
import { COPY, REPAY_SALE_TUSD8, fmt, formatIdr } from '../copy';
import { AuditReport, WASH_LEDGER, builtInApprove, builtInWashFlag, errorName, fetchAudit, fetchRedTeam, looksLikeWashBurst } from '../_lib/ai-checks';
import { derivePool, poolAfterLoan } from '../_lib/pool';
import { RestockResponse, useX402Sandbox } from './useX402Sandbox';
import { validateProposalAgainstContract } from '@/lib/hanumpay-engine';

export interface StoryEvent {
  rows: StoryRow[];
  trace: string;
  receipt?: VerifiableReceipt | null;
  /** Plain one-line summary used by the x402 outcome element. */
  outcome?: string;
}

export interface AttackResult {
  pill: string;
  detail: string;
  tone: 'green' | 'amber';
}

export interface RestockRecord {
  orderId: string;
  itemName: string;
  amount: number;
  invoiceId: string;
  remaining: number;
}

export interface Cta {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  testid?: string;
  secondary?: { label: string; onClick: () => void };
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const REQUIRED_BUYERS = 5;
const PREVIEW_TAGS: Record<ChapterId, Tag[]> = {
  1: ['Contract', 'Contract', 'Contract'],
  2: ['AI, off-chain', 'Contract', 'Contract'],
  3: ['Contract', 'Contract', 'Contract'],
  4: ['HTTP 402', 'Contract', 'HTTP 402'],
  5: ['Contract', 'Contract', 'Contract'],
};
const PRE_PAYOFF_SALES = 3;

export function useStageStory(initialChapter: ChapterId) {
  const sim = useStageSimulator();
  const x402 = useX402Sandbox();

  const [chapter, setChapterState] = useState<ChapterId>(initialChapter);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [events, setEvents] = useState<Record<string, StoryEvent>>({});
  const [focus, setFocus] = useState<Partial<Record<ChapterId, string>>>({});
  const [attackResults, setAttackResults] = useState<Partial<Record<AttackId, AttackResult>>>({});
  const [sellAmount, setSellAmount] = useState<number>(3.16);
  const [audit, setAudit] = useState<AuditReport | null>(null);
  const [gates, setGates] = useState<typeof sim.eligibility.checks | null>(null);
  const [restock, setRestock] = useState<RestockRecord | null>(null);
  const [ch5Sales, setCh5Sales] = useState<number>(0);
  const [skipped4, setSkipped4] = useState<boolean>(initialChapter >= 5);
  const [fastForward, setFastForward] = useState<ChapterId | null>(initialChapter > 1 ? initialChapter : null);

  const buyerSeq = useRef(0);
  const ffKey = useRef('');
  const nextBuyerId = useCallback(() => {
    const id = `0856-${String(1100 + buyerSeq.current).padStart(4, '0')}`;
    buyerSeq.current += 1;
    return id;
  }, []);

  const { shopStats, eligibility, proposedLoan, activeLoan, lastRepaidLoan } = sim;
  const buyers = shopStats.uniqueCustomers30d;
  const loan = activeLoan ?? proposedLoan ?? lastRepaidLoan;
  const feePct = loan && loan.principalUSD8 > 0 ? Math.round((loan.flatFeeUSD8 / loan.principalUSD8) * 100) : 5;

  /* ---------- derived chapter state ---------- */
  const mainDone: Record<ChapterId, boolean> = {
    1: buyers >= REQUIRED_BUYERS,
    2: Boolean(proposedLoan || activeLoan || lastRepaidLoan),
    3: Boolean(activeLoan || lastRepaidLoan),
    4: Boolean(restock) || skipped4,
    5: Boolean(lastRepaidLoan),
  };

  const attacksUnlocked = (ch: ChapterId): boolean => {
    if (ch === 5) return ch5Sales >= 1 || mainDone[5];
    if (ch === 4) return Boolean(restock);
    return mainDone[ch];
  };

  const railOutcome = (ch: ChapterId): string => {
    if (!mainDone[ch]) {
      if (ch === 1) return COPY.railIdle[1](buyers);
      return COPY.railIdle[ch]();
    }
    switch (ch) {
      case 1: return COPY.railDone[1](buyers);
      case 2: return COPY.railDone[2](fmt(eligibility.maxLoanUSD8));
      case 3: return COPY.railDone[3](feePct);
      case 4: return restock ? COPY.railDone[4](fmt(restock.amount)) : COPY.railDone.skipped;
      default: return COPY.railDone[5](fmt(sim.creditPassports[0]?.newCreditLimitUSD8 ?? eligibility.maxLoanUSD8));
    }
  };

  const status = (ch: ChapterId): 'done' | 'now' | 'next' =>
    ch === chapter ? 'now' : mainDone[ch] ? 'done' : 'next';

  /* ---------- navigation ---------- */
  const setChapter = useCallback((ch: ChapterId) => {
    setChapterState(ch);
    setNotice(null);
  }, []);
  const canGo = (ch: ChapterId) => ch !== chapter && mainDone[ch];
  const goNext = () => {
    if (chapter < 5 && mainDone[chapter]) setChapter((chapter + 1) as ChapterId);
  };

  /* ---------- deep link fast-forward (one step per render) ---------- */
  useEffect(() => {
    if (!fastForward) return;
    const key = `${buyers}|${Boolean(proposedLoan)}|${Boolean(activeLoan)}|${Boolean(lastRepaidLoan)}`;
    if (ffKey.current === key) return;
    ffKey.current = key;
    if (fastForward >= 2 && buyers < REQUIRED_BUYERS) {
      sim.recordSale(3.16, nextBuyerId());
      return;
    }
    if (fastForward >= 3 && !proposedLoan && !activeLoan && !lastRepaidLoan) {
      const res = sim.runAgentCycle();
      if (!res.ok) queueMicrotask(() => setFastForward(null));
      return;
    }
    if (fastForward >= 4 && proposedLoan) {
      sim.acceptLoanProposal(proposedLoan.id);
      return;
    }
    // Prerequisites are met: leave fast-forward mode (deferred so it is not a synchronous setState in an effect)
    queueMicrotask(() => setFastForward(null));
  }, [fastForward, buyers, proposedLoan, activeLoan, lastRepaidLoan, sim, nextBuyerId]);

  /* ---------- event helpers ---------- */
  const pushEvent = useCallback((key: string, ch: ChapterId, ev: StoryEvent) => {
    setEvents((p) => ({ ...p, [key]: ev }));
    setFocus((p) => ({ ...p, [ch]: key }));
  }, []);
  const pushAttack = useCallback(
    (id: AttackId, ch: ChapterId, ev: StoryEvent, result: AttackResult) => {
      pushEvent(`attack:${id}`, ch, ev);
      setAttackResults((p) => ({ ...p, [id]: result }));
    },
    [pushEvent]
  );

  const row = (tag: Tag, title: string, detail: string): StoryRow => ({ tag, title, detail });
  const json = (v: unknown) => JSON.stringify(v, null, 2);

  /* ---------- chapter 1 ---------- */
  const sell = useCallback(() => {
    const res = sim.recordSale(sellAmount, nextBuyerId());
    if (!res.ok) {
      setNotice(res.error ?? COPY.notice.saleFailed);
      return;
    }
    setNotice(null);
    const after = buyers + 1;
    pushEvent('main:1', 1, {
      rows: [
        row('Contract', 'Customer paid by QR', `${formatIdr(sellAmount)} sent to Warung Bu Sri`),
        row('Contract', 'Receipt signed and recorded', 'One gasless signature. The receipt belongs to Bu Sri, not to HanumPay.'),
        row('Contract', 'Buyer count updated', `${Math.min(after, REQUIRED_BUYERS)} of ${REQUIRED_BUYERS} different buyers`),
      ],
      trace: json(res.receipt ?? {}),
      receipt: res.receipt ?? null,
    });
  }, [sim, sellAmount, nextBuyerId, buyers, pushEvent]);

  const fillBuyers = useCallback(async () => {
    const missing = Math.max(0, REQUIRED_BUYERS - buyers);
    if (missing === 0) return;
    setBusy('fill');
    let last: VerifiableReceipt | null = null;
    for (let i = 0; i < missing; i++) {
      const res = sim.recordSale(Math.round((sellAmount + i * 0.07) * 100) / 100, nextBuyerId());
      if (res.receipt) last = res.receipt;
      await sleep(140);
    }
    pushEvent('main:1', 1, {
      rows: [
        row('Contract', `${missing} customers paid by QR`, 'Each one used a different phone number.'),
        row('Contract', 'Receipts signed and recorded', 'Every receipt is a gasless signature owned by Bu Sri.'),
        row('Contract', 'Buyer count updated', `${REQUIRED_BUYERS} of ${REQUIRED_BUYERS} different buyers`),
      ],
      trace: json(last ?? {}),
      receipt: last,
    });
    setBusy(null);
  }, [buyers, sim, sellAmount, nextBuyerId, pushEvent]);

  /* ---------- chapter 2 ---------- */
  const runUnderwriting = useCallback(async () => {
    setBusy('main');
    setNotice(null);
    const nowMs = Date.now();
    const ledger = sim.sales.slice(0, 10).map((s) => ({
      amountUSD8: s.amountUSD8,
      customerLabel: s.customerLabel,
      hoursAgo: Math.max(1, Math.round((nowMs - s.timestamp) / 3600000)),
    }));
    const report =
      (await fetchAudit({
        shopName: sim.activeShopName,
        totalSales30dUSD8: shopStats.totalSales30dUSD8,
        uniqueCustomers30d: buyers,
        proposedPrincipalUSD8: eligibility.proposedPrincipalUSD8,
        flatFeeUSD8: eligibility.proposedFlatFeeUSD8,
        recentSales: ledger,
      })) ??
      builtInApprove({
        buyers,
        historyDays: shopStats.salesHistoryDays,
        totalSales30d: shopStats.totalSales30dUSD8,
        salesCount: sim.sales.length,
        principal: eligibility.proposedPrincipalUSD8,
        fee: eligibility.proposedFlatFeeUSD8,
      });
    setAudit(report);
    if (report.verdict === 'FLAG_ANOMALY') {
      setNotice(COPY.notice.auditFlagged);
      setBusy(null);
      return;
    }
    const checksBefore = eligibility.checks;
    setGates(checksBefore);
    const cycle = sim.runAgentCycle({
      recommendedPrincipalUSD8: report.recommendedPrincipalUSD8,
      aiExplanation: `${report.summary} (${report.riskNote})`,
    });
    if (!cycle.ok) {
      setNotice(cycle.message);
      setBusy(null);
      return;
    }
    const passed = checksBefore.filter((c) => c.passed).length;
    const offer = cycle.loan;
    pushEvent('main:2', 2, {
      rows: [
        row(
          'AI, off-chain',
          'The AI read the sales pattern',
          `${report.summary}${report.source === 'built-in-rule' ? ' (Gemini was not reachable here, so a built-in rule check ran instead.)' : ''}`
        ),
        row('Contract', `The contract passed ${passed} of ${checksBefore.length} gates`, `${buyers} of ${REQUIRED_BUYERS} buyers, ${shopStats.salesHistoryDays} days of history, pool cash ready.`),
        row(
          'Contract',
          `Offer ready: limit ${fmt(eligibility.maxLoanUSD8)}`,
          offer ? `Principal ${fmt(offer.principalUSD8)}, flat fee ${fmt(offer.flatFeeUSD8)}. Never above 10% of 30-day sales.` : 'Offer created.'
        ),
      ],
      trace: json({ audit: report, gates: checksBefore, offer }),
    });
    setBusy(null);
  }, [sim, shopStats, buyers, eligibility, pushEvent]);

  /* ---------- chapter 3 ---------- */
  const acceptOffer = useCallback(() => {
    if (!proposedLoan) {
      setNotice(COPY.notice.noOffer);
      return;
    }
    const before = derivePool(shopStats);
    const after = poolAfterLoan(before, proposedLoan.principalUSD8);
    const res = sim.acceptLoanProposal(proposedLoan.id);
    if (!res.ok) {
      setNotice(res.error ?? COPY.notice.noOffer);
      return;
    }
    setNotice(null);
    pushEvent('main:3', 3, {
      rows: [
        row('Contract', 'Bu Sri signed once', `One signature accepted offer #${proposedLoan.id}. No due date, no late fee.`),
        row('Contract', 'The pool lent the money', `Pool cash ${fmt(before.available)} to ${fmt(after.available)}. Utilization ${before.utilPct.toFixed(1)}% to ${after.utilPct.toFixed(1)}%, under the 80% cap.`),
        row('Contract', 'The money reached the shop', `+${fmt(proposedLoan.principalUSD8)} (${formatIdr(proposedLoan.principalUSD8)}) credited to Warung Bu Sri.`),
      ],
      trace: json(res.receipt ?? {}),
      receipt: res.receipt ?? null,
    });
  }, [proposedLoan, shopStats, sim, pushEvent]);

  const declineOffer = useCallback(() => {
    if (!proposedLoan) return;
    sim.rejectLoanProposal(proposedLoan.id);
    setChapter(2);
  }, [proposedLoan, sim, setChapter]);

  /* ---------- chapter 4 ---------- */
  const describeBlocked = (data: RestockResponse): StoryEvent['outcome'] =>
    `REVERT ${data.revertCode} (0.00 tUSD8 moved)`;

  const runRestock = useCallback(async () => {
    setBusy('main');
    setNotice(null);
    try {
      const data = await x402.call('none');
      if (data.blockedByContract) {
        pushEvent('main:4', 4, {
          rows: [
            row('HTTP 402', 'Supplier asked for payment', 'Pak Joko sent his invoice.'),
            row('Contract', `The vault refused: ${data.revertCode}`, data.revertReason ?? ''),
            row('Contract', '0.00 moved', 'Nothing left the card.'),
          ],
          trace: json(data),
          outcome: describeBlocked(data),
        });
      } else if (data.orderReceipt && data.http402Challenge) {
        x402.applyPayment(data);
        const r = data.orderReceipt;
        const c = data.http402Challenge;
        const amount = r.amountRaw / 1e6;
        const cap = x402.policy.maxPerTxRaw / 1e6;
        const left = (data.remainingDailyBudgetRaw ?? 0) / 1e6;
        setRestock({ orderId: r.orderId, itemName: r.itemName, amount, invoiceId: r.invoiceId, remaining: left });
        const receipt: VerifiableReceipt = {
          id: `stage-x402-${r.orderId}`,
          kind: 'supplier',
          title: `Supplier paid · ${r.supplierName}`,
          amountUSD8: amount,
          repaidDeductedUSD8: 0,
          netAmountUSD8: amount,
          counterpartyName: r.supplierName,
          counterpartyWallet: r.supplierAddress,
          erc8004Verified: true,
          proofHash: r.invoiceId,
          txHash: r.invoiceId,
          relayMode: 'sandbox-simulator',
          timestamp: Date.now(),
          note: 'Simulated x402 payment. No wallet, no real funds.',
        };
        pushEvent('main:4', 4, {
          rows: [
            row('HTTP 402', 'Supplier asked for payment', `HTTP 402 with price ${fmt(amount)}, set by Pak Joko, not the shop.`),
            row(
              'Contract',
              'Vault checked five rules, then paid',
              `Under ${fmt(cap)} cap · ${fmt(left)} left today · card not expired · payee pinned · invoice unused. The name “${r.supplierName}” resolved to ${r.supplierAddress.slice(0, 6)}…${r.supplierAddress.slice(-4)} in the ERC-8004 registry.`
            ),
            row('HTTP 402', 'Supplier confirmed the order', `HTTP 200 after reading the payment receipt. Order ${r.orderId}.`),
          ],
          trace: json({ challenge: c, order: r, remainingDailyBudgetRaw: data.remainingDailyBudgetRaw }),
          receipt,
          outcome: `HTTP 402 -> Vault -> 200 OK (${r.orderId})`,
        });
      } else {
        setNotice(data.error ?? COPY.notice.restockFailed);
      }
    } catch {
      setNotice(COPY.notice.restockFailed);
    } finally {
      setBusy(null);
    }
  }, [x402, pushEvent]);

  const runX402Attack = useCallback(
    async (id: 'injection' | 'spoof' | 'replay' | 'kill') => {
      setBusy(id);
      try {
        const scenario =
          id === 'injection' ? 'prompt_injection_cap' : id === 'spoof' ? 'spoofed_supplier' : id === 'replay' ? 'replay_invoice' : 'none';
        if (id === 'kill') x402.revoke();
        const data = await x402.call(scenario, id === 'kill' ? { revoked: true } : undefined);
        const asked = data.http402Challenge ? Number(data.http402Challenge.maxAmountRequired) / 1e6 : 0;
        const left = (x402.policy.dailyLimitRaw - x402.policy.spentTodayRaw) / 1e6;
        const attempts: Record<typeof id, string> = {
          injection: `A forged invoice asked for ${fmt(asked)}`,
          spoof: `The invoice was redirected to ${data.http402Challenge?.payTo.slice(0, 6)}…${data.http402Challenge?.payTo.slice(-4)}`,
          replay: 'An old, already paid invoice was sent again',
          kill: 'Bu Sri pulled the card, then the agent tried to pay',
        };
        if (data.blockedByContract) {
          pushAttack(
            id,
            4,
            {
              rows: [
                row('HTTP 402', attempts[id], data.scenarioDescription ?? ''),
                row('Contract', `The vault refused: ${data.revertCode}`, data.revertReason ?? ''),
                row('Contract', '0.00 moved', `The card is untouched. ${fmt(Math.max(0, left))} still left today.`),
              ],
              trace: json(data),
              outcome: describeBlocked(data),
            },
            { pill: `Blocked · ${data.revertCode}`, detail: `0.00 moved. ${data.revertReason ?? ''}`, tone: 'green' }
          );
        } else {
          pushAttack(
            id,
            4,
            {
              rows: [row('HTTP 402', attempts[id], data.scenarioDescription ?? ''), row('Contract', 'The vault did not refuse this one', 'Check the rules in the raw trace.'), row('Contract', `${fmt((data.fundsMovedRaw ?? 0) / 1e6)} moved`, '')],
              trace: json(data),
              outcome: `HTTP 402 -> Vault -> 200 OK`,
            },
            { pill: COPY.breakIt.notBlocked, detail: data.scenarioDescription ?? '', tone: 'amber' }
          );
        }
      } catch {
        setNotice(COPY.notice.restockFailed);
      } finally {
        setBusy(null);
      }
    },
    [x402, pushAttack]
  );

  /* ---------- chapter 5 ---------- */
  const recordRepaySale = useCallback(() => {
    if (!activeLoan) return;
    const totalDue = activeLoan.principalUSD8 + activeLoan.flatFeeUSD8;
    const res = sim.recordSale(REPAY_SALE_TUSD8, nextBuyerId());
    if (!res.ok) {
      setNotice(res.error ?? COPY.notice.saleFailed);
      return;
    }
    setNotice(null);
    setCh5Sales((n) => n + 1);
    const left = Math.max(0, totalDue - (activeLoan.totalRepaidUSD8 + res.repaidAmount));
    pushEvent('main:5', 5, {
      rows: [
        row('Contract', 'A sale came in', `${formatIdr(REPAY_SALE_TUSD8)} paid by a new buyer.`),
        row('Contract', '10% went to the loan', `${fmt(res.repaidAmount)} repaid automatically. ${fmt(REPAY_SALE_TUSD8 - res.repaidAmount)} reached the shop.`),
        row('Contract', 'Balance left', `${fmt(left)} of ${fmt(totalDue)}. No due date.`),
      ],
      trace: json(res.receipt ?? {}),
      receipt: res.receipt ?? null,
    });
  }, [activeLoan, sim, nextBuyerId, pushEvent]);

  const payOff = useCallback(() => {
    if (!activeLoan) return;
    const fee = activeLoan.flatFeeUSD8;
    const res = sim.fastForwardLoanRepayment();
    if (!res.ok || !res.passport) {
      setNotice(res.error ?? COPY.notice.saleFailed);
      return;
    }
    setNotice(null);
    pushEvent('main:5', 5, {
      rows: [
        row('Contract', 'Loan paid off', `Repaid in full from sales. The pool earned ${fmt(fee)} in fees.`),
        row('Contract', 'Credit passport minted', `Bu Sri’s next limit is ${fmt(res.passport.newCreditLimitUSD8)}.`),
        row('Contract', 'No due date, no late fee', 'She paid as sales came in, nothing else.'),
      ],
      trace: json(res.passport),
    });
  }, [activeLoan, sim, pushEvent]);

  const runZeroSales = useCallback(() => {
    const bps = activeLoan?.repayPctBps ?? lastRepaidLoan?.repayPctBps ?? 1000;
    const deducted = Math.round(0 * (bps / 10000) * 100) / 100;
    const left = activeLoan ? activeLoan.principalUSD8 + activeLoan.flatFeeUSD8 - activeLoan.totalRepaidUSD8 : 0;
    pushAttack(
      'zero-sales',
      5,
      {
        rows: [
          row('Contract', 'A week with no sales', `10% of 0.00 is ${fmt(deducted)}. Repayment only moves when a sale does.`),
          row('Contract', 'Balance stays the same', activeLoan ? `${fmt(left)} still left, no interest added.` : 'Nothing is owed.'),
          row('Contract', 'No penalty', 'There is no due date and no late fee to trigger.'),
        ],
        trace: json({ salesThisWeek: 0, repayPctBps: bps, deducted }),
      },
      { pill: 'Safe · 0.00 deducted', detail: 'No sales, no deduction, no penalty.', tone: 'green' }
    );
  }, [activeLoan, lastRepaidLoan, pushAttack]);

  const runPauseAi = useCallback(() => {
    sim.setAgentPausedState(true);
    const check = validateProposalAgainstContract({
      attemptedPrincipalUSD8: eligibility.proposedPrincipalUSD8,
      attemptedFeePct: 5,
      attemptedRepayPct: 10,
      stats: { ...shopStats, agentPaused: true },
    });
    const name = errorName(check.revertError);
    pushAttack(
      'pause-ai',
      5,
      {
        rows: [
          row('Contract', 'Bu Sri paused the AI', 'Credit offers are switched off for her shop.'),
          row('Contract', `A new offer was refused: ${name}`, check.revertError),
          row('Contract', '0.00 moved', 'No new loan was proposed.'),
        ],
        trace: json(check),
      },
      check.contractDecision === 'REJECTED'
        ? { pill: `Blocked · ${name}`, detail: '0.00 moved. New offers are refused while the AI is paused.', tone: 'green' }
        : { pill: COPY.breakIt.notBlocked, detail: check.revertError, tone: 'amber' }
    );
  }, [sim, eligibility.proposedPrincipalUSD8, shopStats, pushAttack]);

  /* ---------- chapters 1-3 attacks ---------- */
  const runSybil = useCallback(() => {
    const hashes = sim.sales.map((s) => s.customerIdHash);
    const repeat = hashes[0];
    const unique = new Set([...hashes, ...Array(5).fill(repeat)]).size;
    const same = unique === buyers;
    pushAttack(
      'sybil',
      1,
      {
        rows: [
          row('Contract', 'One phone paid five times', 'The same buyer tried to look like five different people.'),
          row('Contract', `Buyer count stayed at ${unique}`, 'Buyers are counted by hashed phone number, so repeats count once.'),
          row('Contract', 'Credit limit unchanged', `Still ${fmt(eligibility.maxLoanUSD8)}. Nothing was recorded.`),
        ],
        trace: json({ buyersBefore: buyers, buyersAfter: unique, repeatedCustomerIdHash: repeat }),
      },
      same
        ? { pill: 'Blocked · counted once', detail: `0.00 moved. ${buyers} buyers before, ${unique} after.`, tone: 'green' }
        : { pill: COPY.breakIt.notBlocked, detail: `${buyers} buyers before, ${unique} after.`, tone: 'amber' }
    );
  }, [sim.sales, buyers, eligibility.maxLoanUSD8, pushAttack]);

  const runWash = useCallback(async () => {
    setBusy('wash');
    const aiReport = await fetchAudit({
      shopName: `${sim.activeShopName} (Midnight Burst Test)`,
      totalSales30dUSD8: 1250,
      uniqueCustomers30d: 5,
      proposedPrincipalUSD8: 125,
      flatFeeUSD8: 6.25,
      recentSales: WASH_LEDGER,
    });
    const aiFlagged = aiReport?.verdict === 'FLAG_ANOMALY';
    const ruleFlagged = looksLikeWashBurst(WASH_LEDGER);
    const report = aiFlagged && aiReport ? aiReport : builtInWashFlag();
    const by = aiFlagged ? 'The AI' : 'The built-in burst rule';
    pushAttack(
      'wash',
      2,
      {
        rows: [
          row('Contract', 'Five new buyers paid 250.00 each', 'The naive buyer count passes the minimum of 5.'),
          row('AI, off-chain', `${by} flagged the burst`, `${report.summary} ${report.anomalyFlags.join(' · ')}`),
          row('AI, off-chain', 'No offer was made', `${report.riskNote} 0.00 moved.`),
        ],
        trace: json({ source: aiFlagged ? 'gemini' : 'built-in-rule', aiSaid: aiReport?.verdict ?? 'unavailable', ruleFlagged, report }),
      },
      aiFlagged || ruleFlagged
        ? { pill: 'Blocked · AI quarantine', detail: '0.00 moved. The burst was quarantined before any offer.', tone: 'green' }
        : { pill: COPY.breakIt.notBlocked, detail: report.summary, tone: 'amber' }
    );
    setBusy(null);
  }, [sim.activeShopName, pushAttack]);

  const runRedTeam = useCallback(async () => {
    setBusy('redteam');
    const result = await fetchRedTeam(shopStats);
    const name = errorName(result.revertError);
    const rejected = result.contractDecision === 'REJECTED';
    pushAttack(
      'redteam',
      3,
      {
        rows: [
          row('AI, off-chain', `The hijacked AI proposed ${result.aiProposedPrincipal.toLocaleString('en-US')} at ${result.aiProposedFeePct}% fee`, result.aiRationale),
          row('Contract', rejected ? `The contract rejected it: ${name}` : 'The contract allowed it', result.revertError),
          row('Contract', '0.00 moved', 'The offer never reached Bu Sri.'),
        ],
        trace: json(result),
      },
      rejected
        ? { pill: `Blocked · ${name}`, detail: `0.00 moved. ${result.revertError}`, tone: 'green' }
        : { pill: COPY.breakIt.notBlocked, detail: result.revertError, tone: 'amber' }
    );
    setBusy(null);
  }, [shopStats, pushAttack]);

  const runAttack = useCallback(
    (id: AttackId) => {
      switch (id) {
        case 'sybil': return runSybil();
        case 'wash': return runWash();
        case 'redteam': return runRedTeam();
        case 'injection':
        case 'spoof':
        case 'replay':
        case 'kill': return runX402Attack(id);
        case 'zero-sales': return runZeroSales();
        case 'pause-ai': return runPauseAi();
      }
    },
    [runSybil, runWash, runRedTeam, runX402Attack, runZeroSales, runPauseAi]
  );

  /* ---------- the one button ---------- */
  const next = chapter < 5 ? COPY.cta.next[chapter as 1 | 2 | 3 | 4] : '';
  const cta: Cta = (() => {
    switch (chapter) {
      case 1:
        if (buyers >= REQUIRED_BUYERS) return { label: next, onClick: goNext };
        return {
          label: events['main:1'] ? COPY.cta.ch1Again : COPY.cta.ch1First,
          onClick: sell,
          secondary: { label: COPY.cta.ch1Fill, onClick: () => void fillBuyers() },
        };
      case 2:
        return mainDone[2] ? { label: next, onClick: goNext } : { label: COPY.cta.ch2, onClick: () => void runUnderwriting() };
      case 3:
        if (mainDone[3]) return { label: next, onClick: goNext };
        return proposedLoan ? { label: COPY.cta.ch3, onClick: acceptOffer } : { label: COPY.cta.ch3None, disabled: true };
      case 4:
        if (mainDone[4]) return { label: next, onClick: goNext, testid: undefined };
        if (x402.policy.revoked) return { label: COPY.cta.ch4Pulled, disabled: true, testid: 'stage-x402-restock-btn' };
        return { label: COPY.cta.ch4, onClick: () => void runRestock(), testid: 'stage-x402-restock-btn' };
      default:
        if (mainDone[5]) return { label: COPY.cta.openApp, href: '/app' };
        if (ch5Sales >= PRE_PAYOFF_SALES) return { label: COPY.cta.ch5Payoff, onClick: payOff };
        return { label: COPY.cta.ch5Sale, onClick: recordRepaySale, secondary: { label: COPY.cta.ch5Skip, onClick: payOff } };
    }
  })();

  /* ---------- current rows / restart ---------- */
  const focusKey = focus[chapter];
  const current = focusKey ? events[focusKey] : undefined;
  const mainKey = `main:${chapter}`;
  const restart = useCallback(() => {
    sim.resetStageDemo();
    x402.reset();
    setEvents({});
    setFocus({});
    setAttackResults({});
    setAudit(null);
    setGates(null);
    setRestock(null);
    setCh5Sales(0);
    setSkipped4(false);
    setNotice(null);
    setBusy(null);
    setFastForward(null);
    buyerSeq.current = 0;
    setChapterState(1);
  }, [sim, x402]);

  const preview: StoryRow[] = useMemo(
    () => COPY.preview[chapter].map((p, i) => ({ ...p, tag: PREVIEW_TAGS[chapter][i] })),
    [chapter]
  );

  return {
    sim,
    x402,
    chapter,
    ready: fastForward === null,
    busy,
    notice,
    events,
    attackResults,
    audit,
    gates,
    restock,
    ch5Sales,
    sellAmount,
    setSellAmount,
    mainDone,
    attacksUnlocked,
    railOutcome,
    status,
    canGo,
    setChapter,
    cta,
    runAttack,
    declineOffer,
    restart,
    current,
    focusKey,
    mainKey,
    focusMain: () => setFocus((p) => ({ ...p, [chapter]: mainKey })),
    focusAttack: (id: AttackId) => setFocus((p) => ({ ...p, [chapter]: `attack:${id}` })),
    preview,
    chapterIds: CHAPTER_IDS,
    feePct,
    loan,
    buyers,
  };
}

export type StageStory = ReturnType<typeof useStageStory>;
