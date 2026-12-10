import { ShopStatsSnapshot } from '@/lib/hanumpay-engine';

export interface PoolView {
  deposited: number;
  loaned: number;
  available: number;
  utilPct: number;
}

/** The simulator only exposes available cash and utilization; derive the rest. */
export function derivePool(stats: ShopStatsSnapshot): PoolView {
  const util = Math.min(0.9999, Math.max(0, stats.poolUtilizationBps / 10000));
  const available = stats.poolAvailableUSD8;
  const deposited = available / (1 - util);
  const loaned = deposited - available;
  return { deposited, loaned, available, utilPct: util * 100 };
}

/** What the pool looked like before a loan of `principal` went out. */
export function poolBeforeLoan(after: PoolView, principal: number): PoolView {
  const loaned = Math.max(0, after.loaned - principal);
  const available = after.available + principal;
  return {
    deposited: after.deposited,
    loaned,
    available,
    utilPct: after.deposited > 0 ? (loaned / after.deposited) * 100 : 0,
  };
}

/** What the pool looks like once `principal` goes out. */
export function poolAfterLoan(before: PoolView, principal: number): PoolView {
  const loaned = before.loaned + principal;
  return {
    deposited: before.deposited,
    loaned,
    available: Math.max(0, before.available - principal),
    utilPct: before.deposited > 0 ? (loaned / before.deposited) * 100 : 0,
  };
}
