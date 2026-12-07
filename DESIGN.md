# DESIGN.md: HanumPay

## 1. Visual theme and atmosphere
HanumPay combines an approachable Indonesian warung fintech interface with auditor-grade protocol transparency. Three core adjectives guide every screen: **Trustworthy**, **Bounded**, and **Verifiable**. Anti-adjectives: Hype-y, Opaque, Toy-like. Central tension: friendly daily Rupiah cashier clarity paired with deterministic smart-contract security controls.

## 2. Color palette and roles (adopted from Figma `jDjU9lfo8vdMAaPNCyvqoZ` + Mosaec precision)

| Semantic role | Hex | Usage | Contrast notes |
|---|---|---|---|
| Canvas background | `#F5F7F5` | Sage-tinted editorial workspace canvas | High contrast with `#151619` (>15:1) |
| Surface card | `#FFFFFF` | Primary cards, tables, modals | Hairline `#E2E7E4` / `#E8ECE9` border |
| Secondary surface | `#F7F8F9` | Table headers, inset inputs, catalog tiles | Subtle separation without drop shadows |
| Sidebar & hero card | `#151619` | Carbon dark rail and balance hero card | `#2A2C30` borders, `#9FE8C3` mint accent |
| Primary ink | `#151619` | Headings and tabular numerals | WCAG AAA on `#FFFFFF` / `#F5F7F5` |
| Muted / label ink | `#636966` / `#7E8582` | Captions, table headers, metadata | WCAG AA on light surfaces |
| Action / Verified | `#166534` / `#E8FAF0` | Verified ERC-8004, settled HTTP 200 | Forest green on soft emerald tint |
| Guardrail / Revoke | `#DC2626` / `#F3C4C4` | Kill Switch, Solidity revert, attack blocks | High-contrast crimson border & text |
| Manager / Info badge | `#2563EB` / `#E8EFFE` | Manager role badge in Staff matrix | Clear differentiation from Owner & Kasir |

### Multi-role dashboard architecture (1-click Role Switcher)
1. **Merchant Owner** (`/app/dashboard`, `/app/restock`, `/app/staff`, `/app/pinjaman`)
2. **Mode Kasir** (`/kasir`, restricted POS-only view; balances and loans hidden)
3. **Supplier (ERC-8004)** (`/app/supplier`, live x402 Order Inbox & SKU pricing endpoint)
4. **Investor (LP)** (`/app/pool`, liquidity deposit/withdraw, 80% exposure cap)
*(No centralized Admin panel; Protocol Health is read-only to preserve user sovereignty.)*

## 3. Typography rules
- **Display & Body:** `Switzer` (Regular 400, Medium 500, Semibold 600), self-hosted via `next/font/local` from `app/fonts/Switzer-*.woff2` (Indian Type Foundry via fontshare.com, ITF Free Font License in `app/fonts/Switzer-LICENSE.txt`).
- **Monospace:** `Geist Mono` via `npm geist` (`geist/font/mono`, Vercel, SIL Open Font License 1.1) for `tUSD8` amounts (`tabular-nums`), Chain `44005` addresses, tx hashes, and HTTP `402` JSON traces.
- **Zero external font fetches:** All fonts are bundled locally for deterministic builds and fast LCP.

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
