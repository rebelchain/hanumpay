# DESIGN.md: HanumPay

## 1. Visual theme and atmosphere
HanumPay combines an approachable Indonesian warung fintech interface with auditor-grade protocol transparency. Three core adjectives guide every screen: **Trustworthy**, **Bounded**, and **Verifiable**. Anti-adjectives: Hype-y, Opaque, Toy-like. Central tension: friendly daily Rupiah cashier clarity paired with deterministic smart-contract security controls.

## 2. Color palette and roles

| Semantic role | Hex | Usage | Contrast notes |
|---|---|---|---|
| Canvas background | `#F9FAFB` | App workspace background | High contrast with `#0F172A` (>15:1) |
| Surface card | `#FFFFFF` | Primary cards, modals, tables | Subtle `#E2E8F0` border |
| Sidebar surface | `#151619` | Left navigation rail | White text `#FFFFFF` (>14:1) |
| Primary ink | `#0F172A` | Headings and primary values | WCAG AAA on `#FFFFFF` / `#F9FAFB` |
| Muted ink | `#475569` | Labels and helper captions | WCAG AA on light surfaces |
| Action / Verified | `#059669` | Primary restock CTA, verified ERC-8004, HTTP 200 | Emerald-600 with white text |
| Guardrail / Revoke | `#E11D48` | Kill Switch, Solidity revert, attack blocks | Rose-600 with white text |
| Demo / Illustrative | `#D97706` | Zero-wallet demo badge, deterministic fallback notices | Amber-800 text on Amber-50 |

## 3. Typography rules
- **Display:** `Plus Jakarta Sans` / `Manrope` (SIL Open Font License, Google Fonts) for headings (`24px-32px`, weight `600-700`).
- **Body:** `DM Sans` (SIL Open Font License) for UI labels and copy (`14px-16px`, weight `400-500`).
- **Monospace:** `JetBrains Mono` (SIL Open Font License) for `tUSD8` amounts (`tabular-nums`), Chain `44005` addresses, tx hashes, and HTTP `402` JSON traces.

## 4. Component stylings
- **Cards:** `rounded-2xl border border-slate-200 bg-white p-5 shadow-xs`.
- **Primary buttons:** Full-width or clear high-contrast CTA (`rounded-xl px-4 py-3 text-sm font-semibold`), disabled state `opacity-50`, minimum touch target `44px`.
- **Status pills:** Compact rounded-full pills with 1px semantic ring (`ACTIVE`, `REVOKED`, `Zero-Wallet Demo Mode`).
- **Protocol trace list:** Numbered 4-step list with emerald (passed) or crimson (deterministically blocked) step badges.

## 5. Layout principles
- Sidebar (`AppShell`) on desktop (`lg:`) + responsive drawer/tabs on mobile.
- Two-column desktop split (`lg:grid-cols-12`: 5 cols for Session Policy & Attack Controls, 7 cols for Wholesale Trigger & Live x402 Trace).

## 6. Depth and elevation
- Flat, hairline-bordered cards (`border-slate-200`) with `shadow-xs` only; no heavy drop shadows or neon glows.

## 7. Do's and don'ts
- **Do** label zero-wallet demo executions explicitly as `Zero-Wallet Demo Mode (Illustrative)`.
- **Do** display exact Solidity custom error names (`ExceedsPerTxCap`, `SupplierNotVerified`, `SessionRevoked`) and `0.00 tUSD8 moved` on blocked attacks.
- **Don't** use generic dark-mode purple/cyan AI gradients or hide transaction hashes behind vague spinners.

## 8. Responsive behavior & capture viewports
- Fixed verification viewports: Desktop `1440x900`, Mobile `390x844`.
- Reduced motion respected via `@media (prefers-reduced-motion: reduce)` in `app/globals.css`.

## 9. Agent prompt guide
- Key selectors for automated QA and Remotion captures on `/app/restock`:
  - `data-testid="x402-mode-banner"`
  - `data-testid="session-status-pill"`
  - `data-testid="run-x402-restock-btn"`
  - `data-testid="attack-prompt-injection-btn"`
  - `data-testid="attack-spoofed-supplier-btn"`
  - `data-testid="kill-switch-btn"`
  - `data-testid="x402-outcome-banner"`
