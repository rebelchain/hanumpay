# Research log: Aevum Builder Challenge #1 (HanumPay)

Repository: `/home/rebel/.gemini/antigravity/scratch/hanumpay` (`https://github.com/rebelchain/hanumpay`)
Last updated: 2026-12-07

## Phase 0.1: Intake

### Event overview
- **Hackathon name:** Aevum Builder Challenge #1 ("Ship a stablecoin payment app for human & ai agents") `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
- **Format:** Free, online hackathon `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
- **Network and asset:** QDay Aevum Testnet (Chain ID `44005`) using `tUSD8` test stablecoin `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail & https://qday.io/build, 2026-12-07)
- **Prizes:** Total pool $1,500 USDT (1st: $800, 2nd: $500, 3rd: $200) + fast track into QDay's mainnet builder program `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
- **Timeline (converted to WIB / UTC+7):**
  - Build period: 16 Nov - 11 Dec 2026 `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
  - Submission deadline: 11 Dec 2026, 16:00 HKT (08:00 UTC) = **11 Dec 2026, 15:00 WIB** `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
  - Remaining time from 2026-12-07 11:00 WIB: ~4 days 4 hours (~48 effective hours at 12 hours/day) `[INFERENCE - calculated from system clock 2026-12-07 vs deadline]`
  - Judging: 12 - 14 Dec 2026 `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
  - Demo Day (Top 5 live 3-5 min call): 15 Dec 2026, 14:00 HKT = **13:00 WIB** `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)

### Submission requirements
- **Open-source GitHub repo:** Required, public, all code written during the build window `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
- **Live deployment:** Functional demo, prototype interface, or Docker image `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
- **On-chain proof:** Real transactions on QDay Aevum Testnet using `tUSD8` `[VERIFIED]` (Source: https://dorahacks.io/hackathon/qday/detail, 2026-12-07)
- **Recorded video cap / pitch deck / DoraHacks form fields / AI disclosure policy / KYC rules:** `[UNKNOWN]` (not published in pasted page; user to check DoraHacks submission form)

## Phase 0.2: Organizer and sponsor intelligence (QDay / Aevum)

| Sponsor | Fact | Source URL | Source date | Label |
|---|---|---|---|---|
| QDay / Aevum | EVM-compatible Layer 2 infrastructure built for AI agent economies, machine-to-machine payments, and progressive migration to post-quantum signatures (hybrid ECDSA + ML-DSA-65). | https://qday.io/build | 2026-12-07 | `[VERIFIED]` |
| QDay / Aevum | Official Aevum Testnet parameters: Chain ID `44005`, RPC `https://rpc-test.qday.info` (HTTPS polling only), Explorer `https://explorer-test.qday.info`, Faucet `https://faucet.qday.info`. | https://qday.io/build | 2026-12-07 | `[VERIFIED]` |
| QDay / Aevum | Core testnet contracts: `tUSD8` at `0x456569838f1d43009A91ebA4263147Afd7233483`, `QDayFaucet` at `0xE5074CBbd046AFb491EB8692abD6cF7ECCC6dEE5`, and official ERC-8004 style Identity Registry at `0xF45E7f39Caba1d2055f613970575a7e7069636Be`. | https://qday.io/build (and starter kit docs via web search) | 2026-12-07 | `[VERIFIED]` |
| QDay / Aevum | Official starter kit repo `qday-io/aevum-starter-kit` provides Foundry, Next.js, TypeScript templates, and EIP-3009 (`receiveWithAuthorization`) gasless checkout / headless agent script examples. | https://github.com/qday-io/aevum-starter-kit | 2026-12-07 | `[VERIFIED]` |
| QDay / Aevum | Current Phase 1.5 on Aevum Testnet emphasizes: x402 facilitator (pay-per-request HTTP 402), stablecoin paymaster, native Account Abstraction (AA), and ERC-8004 agent identity. | https://qday.io/build | 2026-12-07 | `[VERIFIED]` |
| QDay / Aevum | Public roadmap: Q1 2027 Enhanced Payment Mainnet launch (sub-second settlement, sub-cent fees, `@qday-io/sdk`); Q2 2027 Native Post-Quantum Testnet (Phase 2); Q4 2027 Native Post-Quantum Mainnet. | https://qday.io/build | 2026-12-07 | `[VERIFIED]` |
| QDay / Aevum | Hard testnet constraints observed in repo and docs: EVM target must be `shanghai` (Cancun `MCOPY` reverts), no WebSocket RPC, `eth_getLogs` max 1,000 blocks per query, faucet capped at 1 `tQDAY` and 5 `tUSD8` per claim, explorer contract verification not live yet. | https://github.com/rebelchain/hanumpay (README.md) & https://qday.io/build | 2026-12-07 | `[VERIFIED]` |
| QDay / Aevum | X account `@QDayOfficial` recent posts, Discord `#announcements`, exact x402 facilitator endpoint URL, and community complaints/issues. | https://x.com/QDayOfficial & https://discord.gg/bYPhjmrSfK | 2026-12-07 | `[UNKNOWN]` (Not accessible directly; user must paste if needed) |

### Unverified items requiring user paste (if available)
1. Exact QDay Aevum **x402 facilitator URL / SDK / header format** from Discord starter kit (`https://discord.gg/bYPhjmrSfK`) or `qday-io/aevum-starter-kit`.
2. Recent announcements or judging hints posted on `https://x.com/QDayOfficial` (X is not directly readable).
3. DoraHacks submission form requirements (whether a recorded video is required at submission and its duration cap).

## Phase 0.3: Past-winner and competitor landscape analysis

Because Aevum Builder Challenge #1 is QDay's first builder challenge (`#1`), there are no prior QDay winners yet `[VERIFIED]`. We analyzed winners from directly comparable stablecoin + x402 + ERC-8004 agentic payment hackathons (Cronos x402 PayTech Hackathon, SF Agentic Commerce x402 Hackathon, ETHGlobal) plus visible peer repos targeting Aevum Builder Challenge #1.

| Project | Link / Source | Track / Event | Problem | Solution | Sponsor tech used | Why it likely won `[INFERENCE]` |
|---|---|---|---|---|---|---|
| AgentFabric | https://cronos.com (Cronos x402 PayTech Hackathon, 2026) | 1st Place ($24k residency) | Autonomous AI agents cannot safely hold private keys to move capital | Scoped, programmable permission & session key framework for frictionless agent capital movement | x402, scoped session keys, stablecoins | `[INFERENCE]` Directly solved the #1 trust blocker (key safety + spend caps) with core protocol primitives rather than a cosmetic UI wrapper. |
| Cronos Shield | https://cronos.com (Cronos x402 PayTech Hackathon, 2026) | 2nd Place ($5k) | Agent-driven transactions risk runaway spending or malicious payloads | Automated risk management and security guardrail layer for agent payments | x402, on-chain risk controls | `[INFERENCE]` Strong safety/controls narrative with clear deterministic enforcement. |
| CroIgnite | https://cronos.com (Cronos x402 PayTech Hackathon, 2026) | 3rd Place ($2k) | High friction onboarding new x402 agent workflows | Developer tooling automating deployment and sponsorship of x402 flows | x402 facilitator, sponsorship | `[INFERENCE]` High leverage for the sponsor ecosystem; easy for judges to test in 60 seconds. |
| DCA402 | https://cronos.com (Cronos x402 PayTech Hackathon, 2026) | Honorable Mention | Manual recurring crypto purchases | Automated DCA execution driven by x402 payment primitives | x402, stablecoins | `[INFERENCE]` Clear, concrete financial workflow with verifiable on-chain execution. |
| NeuralPost | https://dorahacks.io (SF Agentic Commerce x402 Hackathon, 2026) | Featured / Finalist | Agents lack standard discovery and paid messaging across orgs | Combined ERC-8004 discovery + A2A messaging + x402 stablecoin micropayments | ERC-8004, x402, stablecoins | `[INFERENCE]` Clean integration of the exact 3-layer stack (identity + protocol + payment). |
| PayRail (`aevum-payrail`) | https://github.com/KLe518314/aevum-payrail | Peer competitor (Aevum #1, 2026) | Merchant invoicing & agent spending safety on Aevum | Agent-ready `tUSD8` invoicing with per-merchant spending caps and gasless checkout | `tUSD8`, EIP-3009 gasless | `[INFERENCE]` Direct peer in this hackathon; shows competitors are building clean spending-cap primitives. |
| ImmuneVault (`antitout-aevum`) | https://github.com/LeDenti/antitout-aevum | Peer competitor (Aevum #1, 2026) | AI agent micropayment security on Aevum | Security vault with ML-DSA-65 post-quantum seals, spend caps, verification ledgers | `tUSD8`, PQ seals, spend caps | `[INFERENCE]` Direct peer leaning into QDay's post-quantum + safety angle. |
| Aevum Stream (`aevum-stream`) | https://github.com/ngominhtam1998/aevum-stream | Peer competitor (Aevum #1, 2026) | Payroll & vesting with payee verification | Per-second `tUSD8` streaming vault + ERC-8004 Confirmation of Payee + EIP-3009 | `tUSD8`, ERC-8004, EIP-3009 | `[INFERENCE]` Direct peer using official ERC-8004 + EIP-3009; overlaps with HanumPay's CoP narrative. |

### Patterns across winners
1. **Scoped agent autonomy with hard on-chain guardrails:** Winners let an AI agent actually execute a payment flow (like x402 pay-per-request or bounded transfers), while deterministic smart contracts enforce spending caps, expiry, and revocation.
2. **Native 3-layer integration (Core, not cosmetic):** Identity (ERC-8004) + Payment protocol (x402 / EIP-3009 gasless) + Stablecoin settlement (`tUSD8`) wired together end-to-end.
3. **Verifiable 60-second live demo:** Judges can trigger a real testnet transaction and verify the hash/state change without complex setup.

### Three overused / weak patterns to avoid
1. **"AI wrapper" / cosmetic LLM chat:** Calling an LLM only to write a summary text while the actual payment flow is purely manual human clicks.
2. **Generic transfer / invoice clone without risk controls:** Basic send/receive `tUSD8` dApp with no spending limits, no session expiration, and no adversarial safety proof.
3. **Mock-only demos with zero verifiable live testnet execution:** Simulated UI states without live Chain `44005` tx hashes or reproducible verification scripts.

## Audit of current `hanumpay` repository (as of commit `447da3f`, 2026-12-07)

### Strengths (already built and verified)
- Strong real-world Indonesian micro-merchant (warung/UMKM) working-capital narrative with clear personal edge.
- 4 Foundry smart contracts (`ERC8004Registry.sol`, `SalesLedger.sol`, `LoanPool.sol`, `AIGuarantor.sol`) already deployed live on QDay Aevum Testnet (Chain `44005`, Block `3310882`) with live tx hashes.
- Gasless EIP-712 relayer, 2-phone interactive simulator (`/stage`), honest limits section in `README.md`, and live Vercel deployment (`https://hanumpay.vercel.app`).

### Gaps against Judging Criteria & Hackathon Playbook
1. **Criteria #4 & #5 (Agentic mechanics & x402 / native QDay primitives):** As the user correctly identified, AI is currently mostly a text-audit wrapper (`/api/agent/audit`) and a simulated red-team endpoint; there is **no x402 pay-per-request payment flow**, **no scoped session key with expiry & spend cap for an autonomous buyer/restock agent**, and `ERC8004Registry.sol` is a standalone custom contract rather than integrating/bridging QDay's official ERC-8004 registry (`0xF45E7f39Caba1d2055f613970575a7e7069636Be`) or EIP-3009 `receiveWithAuthorization`.
2. **Criteria #2 & #3 / Playbook Invariants #2, #3, #6 (Auditor-ready verification & CI):**
   - Missing one-command live verifier (`scripts/verify.sh`) returning `ALL CHECKS PASSED (N/N)`.
   - Missing repo hygiene guard (`scripts/check-hygiene.mjs`) and GitHub Actions CI (`.github/workflows/verify.yml`).
   - Tracked `metadata.json` in repo root, unresolved `demo-video-placeholder` placeholder in `README.md`, and em dashes (`-`) in `README.md`.
   - Missing Auditor Suite files (`PROOF.md`, `LIMITS.md`, `THREAT_MODEL.md`, `AI_USAGE.md`, `docs/QA.md`).
3. **Criteria #7 (Safety & controls):** Has AI Pause Kill Switch and contract caps, which is strong, but lacks scoped session-key expiration + per-call/per-day spend caps for an autonomous agent paying via x402.

## Phase 0.4: Evidence-based pain points

| Problem | Who suffers | Frequency or size (number + source) | Existing solutions | Their gap | Sources (2+) | Strength |
|---|---|---|---|---|---|---|
| Cashflow-rich, collateral-poor MSME working-capital gap | Informal Indonesian micro-merchants (warungs / small shops) | Indonesia's MSME financing gap spans $165B-$235B; ~47% of MSME credit demand is unmet and 65%-67% operate informally without fixed collateral (World Bank/IFC, IMF/ADB/EY datasets, 2024-2026). | Traditional bank KUR loans, informal lenders / payday apps | Banks require formal records and fixed collateral; informal lenders charge high rates with rigid due dates and late penalties. | 1) https://worldbank.org (MSME finance gap, 2026-12-07 search)<br>2) https://imf.org (Indonesia MSME informality & unmet credit, 2026-12-07 search)<br>3) https://bi.go.id (MSME digital onboarding, 2026-12-07 search) | `STRONG` |
| Unauthorized AI agent spending, indirect prompt injection, and Denial of Wallet (DoW) | Merchants and businesses delegating automated purchasing/restocking to AI agents | OWASP Top 10 for LLM/Agentic apps identifies indirect prompt injection, tool abuse, and Denial of Wallet as primary agentic risks; Visa Intelligent Commerce & Stripe mandate restricted scoped tokens, hard spend caps, and human authorization gates (OWASP, Visa, Stripe, 2025-2026). | Raw EOA private keys in `.env` or LLM-level system prompts ("please don't spend over $50") | LLM system prompts can be hijacked by poisoned invoices/webpages; raw EOA keys have no per-tx cap, no expiry, and no payee allowlist. | 1) https://owasp.org (Agentic prompt injection & DoW, 2026-12-07 search)<br>2) https://visa.com (Trusted Agent Protocol & restricted tokens, 2026-12-07 search)<br>3) https://patronusec.com (Agentic liability & parameterized mandates, 2026-12-07 search) | `STRONG` |

## Phase 0.5: Upgrade ideation and scoring (within ~48h remaining)

We evaluate 2 upgrade architectures that extend HanumPay's existing 4 live contracts on QDay Aevum Testnet (`44005`):

### Option A (Recommended): HanumPay x402 Autonomous Restock Agent + Scoped Session Vault
- **Problem sentence:** Micro-merchants who unlock `tUSD8` working capital cannot safely delegate routine wholesale restocking to an AI assistant because raw wallet keys expose them to prompt injection, spoofed suppliers, and runaway spending.
- **Evidence:** Both `STRONG` rows in Phase 0.4.
- **Solution (2 sentences):** The merchant mints a time-bounded, spend-capped **Scoped Session Key** in `AgentSessionVault.sol` restricted to **ERC-8004 verified suppliers** (bridging QDay's official ERC-8004 registry `0xF45E...36Be`). When stock is low, the **HanumPay Restock Agent** calls a supplier's **HTTP `x402` endpoint** (`/api/x402/supplier/order`), handles `402 Payment Required`, settles `tUSD8` on-chain within Solidity limits, and receives instant order fulfillment while deterministically blocking prompt-injected or spoofed-address attacks.
- **Sponsor primitives used (core):** `tUSD8` stablecoin, HTTP `x402` payment protocol, Scoped Session Keys + spend caps, and QDay's official ERC-8004 Identity Registry (`0xF45E7f39Caba1d2055f613970575a7e7069636Be`).
- **60-second demo:** (1) Merchant sets a `$2 tUSD8` session cap (1h expiry) for verified supplier `sembako-jaya.qday`; (2) AI Restock Agent calls supplier x402 API -> gets `402 Payment Required` -> pays `0.50 tUSD8` on Chain `44005` -> gets `200 OK` + live tx hash; (3) Attacker injects malicious invoice trying to pay `$50` or spoofed supplier -> `AgentSessionVault.sol` deterministically reverts on-chain; (4) Merchant hits instant Revoke Kill Switch -> next agent call reverts `SessionRevoked`.
- **Biggest risk:** Deploying 1 new contract (`AgentSessionVault.sol`) + wiring live x402 settlement within ~48h while staying under QDay's `5 tUSD8` faucet cap (mitigated by using micro-amounts like `0.25-0.50 tUSD8` per live demo restock).
- **Non-goals:** No real-world Indonesian QRIS bank acquiring, no mainnet deployment, no multi-chain bridging, no custom L2 paymaster deployment (relies on existing EIP-712 / relayer + `tUSD8`).

### Option B: HanumPay x402 Paid Credit Passport API
- **Problem sentence:** External lenders and B2B agents cannot query a micro-merchant's on-chain cashflow reputation on demand without manual API billing agreements.
- **Evidence:** Row 1 in Phase 0.4 (MSME credit data gap); Row 2 partially applicable.
- **Solution (2 sentences):** HanumPay gates `/api/x402/credit-passport/[shop]` behind HTTP `402 Payment Required` (`0.05 tUSD8` per query). An external AI Underwriter Agent uses a scoped session key to pay for merchant credit reports and submit bounded loan proposals.
- **Biggest risk:** Less intuitive in a 60-second demo (abstract API-to-API data query) and weaker direct connection to the merchant's daily inventory workflow than Option A.

### Scoring rubric (1-5 per criterion)

| Criterion | Option A (x402 Restock Agent + Session Vault) | Option B (x402 Credit Passport API) |
|---|---|---|
| Real problem | 5 (2 STRONG multi-source problems: MSME capital + agent spend safety) | 4 (MSME credit data is real, but paid API demand is less evidenced) |
| Specific user | 5 (Indonesian micro-merchants / warungs restocking wholesale goods) | 3 (Abstract "external B2B agents / lenders") |
| Sponsor fit | 5 (Core use of x402 + scoped session keys + official ERC-8004 + `tUSD8`) | 4 (Uses x402 + `tUSD8`, weaker session-key necessity) |
| Sponsor care | 5 (Directly matches QDay Phase 1.5 priorities: x402, AA/session keys, ERC-8004) | 4 (Matches x402, less aligned with merchant commerce story) |
| 60-second demo | 5 (Visceral: buy oil via x402 -> block prompt injection -> instant revoke) | 3 (JSON response after 402 payment is less visual for judges) |
| Feasible (48h) | 4 (1 focused Solidity contract + 2 Next.js x402 routes + UI panel + tests) | 4 (Similar effort, slightly simpler contract) |
| Differentiation | 5 (Only submission combining warung working capital + x402 restock + ERC-8004 CoP) | 3 (Closer to generic x402 API paywall demos) |
| Personal edge | 5 (User's existing Indonesian warung / QRIS HanumPay domain) | 4 (Still leverages HanumPay data) |
| **Total (max 40)** | **39 / 40** | **29 / 40** |

## Phase 0.6: 4-lens validation & prior art (Top 2 options)

### 4-lens check (lowest lens reported first)

**Option A (x402 Restock Agent + Scoped Session Vault):**
1. **Product Designer (4/5):** Already has `/stage` no-wallet simulator and `/app/*` UI; we must add a clean 1-click "Run x402 Restock & Attack Demo" panel in zero-wallet mode AND live Chain `44005` mode so a stranger understands it in 30 seconds.
2. **Business Analyst (4/5):** Clear distribution via Indonesian warung/FMCG wholesale distributors; revenue via 5% flat working-capital fee + optional 0.2% B2B supplier settlement fee.
3. **Product Manager (5/5):** One user (warung owner), one job (restock inventory safely using working capital without risking wallet drain), one vertical slice achievable in 48h.
4. **Protocol / Security Engineer (5/5):** Deterministic invariant in `AgentSessionVault.sol` (no agent call can exceed per-tx cap, daily cap, expiry, unverified ERC-8004 payee, or revoked session), directly testable via Foundry fuzzing + adversarial negative control.

**Option B (x402 Credit Passport API):**
1. **Product Designer (3/5):** Harder for a non-technical judge to appreciate a paid JSON endpoint in 30 seconds.
2. **Business Analyst (3/5):** Unclear who pays for credit passport queries before merchant volume scales.
3. **Product Manager (4/5):** Clear slice, but feels detached from the merchant's primary pain.
4. **Protocol / Security Engineer (4/5):** Solid x402 gating, weaker need for on-chain session key revocation.

### Prior art (specific to Option A)
- **PayRail (`KLe518314/aevum-payrail`):** Invoicing + per-merchant spending caps on Aevum, but no revenue-backed working capital loop or x402 restock workflow.
- **ImmuneVault (`LeDenti/antitout-aevum`):** Security vault with spend caps for AI agents, but generic wallet protection rather than an end-to-end MSME commerce & supplier CoP workflow.
- **Aevum Stream (`ngominhtam1998/aevum-stream`):** Streaming payroll + ERC-8004 CoP, different use case (payroll vs working capital + x402 wholesale purchasing).
- **AgentFabric (Cronos x402 winner):** General-purpose session key framework for agents; HanumPay applies scoped session keys + x402 directly to a closed-loop MSME working-capital and verified-supplier restocking problem.

### 5 demand-check questions (for Gate 0.6b)
1. When did you last run short of cash or time to restock fast-moving shop items, and what happened?
2. How do you currently order and pay wholesale suppliers today?
3. What did a late restock, transfer mistake, or short-term loan cost you in money or time?
4. Have you ever used an automated tool, supplier app, or payday loan for stock, and why did you stop or hesitate?
5. If an assistant could auto-order from your regular supplier with a strict daily rupiah cap you can pause in one tap, what would still worry you before trusting it?

## Phase 0.6b: Demand check

- **Status:** Not run `[VERIFIED]` (recorded 2026-12-07).
- **Reason:** ~4 days (~48 effective hours) remaining before the 11 Dec 2026 15:00 WIB submission deadline. Per user approval, the project relies on `STRONG` secondary evidence from World Bank/IFC, IMF/ADB/EY, OWASP, and Visa, and will disclose this honestly in `README.md` (`Why`) and `LIMITS.md`.

## Phase 0.7: Hard invariant and measurable proof

### Hard invariant (beginner-readable)
**"An AI Restock Agent can never move a single unit of `tUSD8` above the merchant's per-transaction cap, daily budget, session expiry, unverified ERC-8004 supplier list, or after a merchant clicks Revoke, because `AgentSessionVault.sol` enforces all five checks deterministically on-chain before transferring `tUSD8`."**

Architectural rule (**AI drafts, deterministic code decides**): Gemini / the Restock Agent may inspect stock levels, parse supplier x402 invoices, and draft a restock request, but it never holds the merchant's main wallet key and cannot bypass `AgentSessionVault.sol`. If Gemini is offline or prompt-injected, the contract still enforces every bound and reverts deterministically.

### Measurable proof (two-part, reproducible in <60s)
1. **Adversarial & Fuzz Suite with Negative Control (`contracts/test/AgentSessionVault.t.sol`):**
   - Foundry fuzzing (`>= 1,000` runs) + adversarial scenario corpus testing 6 attack classes: (a) over per-tx cap, (b) cumulative Denial-of-Wallet over daily cap, (c) expired session key, (d) spoofed/unverified ERC-8004 supplier address, (e) post-revoke kill-switch attempt, (f) replay attack / duplicate x402 nonce.
   - **Negative control:** A deliberately weakened `VulnerableSessionVault` (or toggled check in test) proving the adversarial suite *detects and fails* when any guardrail is removed.
   - Metrics reported: exact pass/fail counts, fuzz run count, `0` unauthorized `tUSD8` lost out of `N` adversarial trials, and negative-control detection count.
2. **Live QDay Aevum Testnet Execution Ledger (`scripts/verify.sh`):**
   - Verifies live `AgentSessionVault.sol` bytecode on Chain `44005`, live HTTP `402 Payment Required -> on-chain tUSD8 settlement -> 200 OK` receipt, and live on-chain revert proof for an out-of-bounds/spoofed attempt, exiting `0` with `ALL CHECKS PASSED (N/N)`.

## Phase 0.8: Scope, judging-criteria map, and build plan

### 1. Judging-criteria map

| Published judging criterion | Artifact demonstrating it |
|---|---|
| 1. User experience & presentation | Updated `/stage` & `/app/pinjaman` (or `/app/restock`) with 1-click zero-wallet x402 Restock & Attack Demo, clean error states, and `DESIGN.md`. |
| 2. Demo clear & well-structured | Live Vercel deployment (`hanumpay.vercel.app`), visible QDay Explorer tx hashes for x402 settlement, and one-command `bash scripts/verify.sh`. |
| 3. Comprehensive documentation | Multi-file Auditor Suite: `README.md` (with `Check by Criterion` & `Prior Art`), `PROOF.md`, `LIMITS.md`, `THREAT_MODEL.md`, `AI_USAGE.md`, `docs/RESEARCH.md`, `docs/QA.md`. |
| 4. Innovation & originality | Closed-loop MSME working capital + autonomous HTTP `x402` wholesale restock agent (`402 -> scoped tUSD8 settlement -> 200`). |
| 5. Technical quality & platform integration | `AgentSessionVault.sol` (scoped session keys, expiry, spend caps) + bridge to QDay's official ERC-8004 Identity Registry (`0xF45E...36Be`) + Foundry fuzz/invariant tests + CI (`.github/workflows/verify.yml`). |
| 6. Real-world utility & market potential | Evidence-backed Indonesian MSME credit gap ($165B-$235B) + distributor-anchored roadmap in `README.md`. |
| 7. Safety, trust & controls | 5 deterministic Solidity guardrails, instant `revokeSession()` kill switch, adversarial prompt-injection/DoW proof with negative control in `PROOF.md` & `THREAT_MODEL.md`. |

### 2. In scope vs. out of scope
- **In scope:** `AgentSessionVault.sol` (deployed on Chain `44005`, `shanghai` EVM) + official ERC-8004 registry integration + `POST /api/x402/supplier/order` & `POST /api/x402/agent/restock` + UI x402 Restock & Session Control panel (zero-wallet demo mode + live mode) + Foundry adversarial/fuzz tests with negative control + `scripts/verify.sh` + `scripts/check-hygiene.mjs` + `.github/workflows/verify.yml` + Multi-file Auditor Suite + optional Remotion demo video.
- **Out of scope (recorded in `LIMITS.md`):** Live Indonesian QRIS bank acquiring / `IDRX` mainnet settlement, external security audit, custom ERC-4337 bundler/paymaster, multi-chain bridging, mainnet deployment.

### 3. Time budget (~48 hours, Dec 7 - Dec 11 11:00 WIB target submit; 4h safety margin before 15:00 WIB deadline)
- **Day 1 (12h):** Design D0-D4 (short form) + QA Q0 test plan + `AgentSessionVault.sol` + Foundry tests/fuzz/negative control (Q1-Q2) + deploy on Chain `44005`.
- **Day 2 (12h):** HTTP `x402` API routes (`/api/x402/supplier/order`, `/api/x402/agent/restock`) + UI panel (zero-wallet demo + live mode, Design D5-D7) + live testnet x402 tx proof.
- **Day 3 (12h):** `scripts/verify.sh`, `scripts/check-hygiene.mjs`, `.github/workflows/verify.yml`, QA Q3-Q5 (browser E2E, resilience, security), Multi-file Auditor Suite docs.
- **Day 4 (12h):** Optional Remotion demo video (Phase 4) + QA Q6 fresh-clone check & submission-day run + Phase 5 Pitch & DoraHacks submission.

### 4. Done-conditions per milestone
- **M1 (Contract & Proof):** `cd contracts && forge test -vvv` passes with exact counts (including `>= 1,000` fuzz runs and negative control verified), and `AgentSessionVault.sol` deployed live on Chain `44005` with verified bytecode via `eth_getCode`.
- **M2 (x402 Vertical Slice & UI):** `curl` to `/api/x402/supplier/order` returns `402` without `X-PAYMENT` and `200` with valid Chain `44005` tx proof; browser E2E completes the 60-second demo path in zero-wallet mode with 0 console errors.
- **M3 (Guardrails & Auditor Suite):** `node scripts/check-hygiene.mjs` exits 0; `bash scripts/verify.sh` exits 0 with `ALL CHECKS PASSED (N/N)`; GitHub Actions `.github/workflows/verify.yml` passes; all Auditor Suite docs complete.
- **M4 (Submission Ready):** Final commit tagged `v1.0-aevum-submission`, fresh-clone check passes, and DoraHacks submission verified at least 4 hours before 11 Dec 15:00 WIB.

### 5. Companion skills & modes
- **Design time mode:** `About 24 hours` (short-form D0-D8) because HanumPay's core UI already exists.
- **Wallet/login requirement:** Yes (MetaMask/Rabby on Chain `44005` for live actions) -> **no-wallet, no-login demo mode is mandatory** for the entire 60-second demo path.
- **Provenance:** All commits on `rebelchain/hanumpay` fall inside the 16 Nov - 11 Dec 2026 build window; final submission will be tagged `v1.0-aevum-submission`.

### 6. Submission checklist

| Requirement | Source URL and date | Value (with time zone) | Evidence it is met | Status |
|---|---|---|---|---|
| Public GitHub repository | https://dorahacks.io/hackathon/qday/detail (2026-12-07) | Public open-source repo, built 16 Nov - 11 Dec 2026 | `https://github.com/rebelchain/hanumpay` + tagged commit | `open` |
| Aevum testnet deployment (`tUSD8`) | https://dorahacks.io/hackathon/qday/detail (2026-12-07) | Chain `44005`, test tokens only | 5 deployed contract addresses + live tx hashes in `PROOF.md` | `open` |
| Live deployment / demo | https://dorahacks.io/hackathon/qday/detail (2026-12-07) | Functional web demo or Docker | `https://hanumpay.vercel.app` (zero-wallet demo + live mode) | `open` |
| Project documentation | https://dorahacks.io/hackathon/qday/detail (2026-12-07) | Problem, architecture, workflows, tech, repro steps | Multi-file Auditor Suite (`README.md`, `PROOF.md`, `LIMITS.md`, `THREAT_MODEL.md`, `AI_USAGE.md`) | `open` |
| Recorded demo video (if required on form) | `[UNKNOWN]` (check DoraHacks form) | `[UNKNOWN]` | Optional Remotion demo video in sibling folder | `open` |
| Live Demo Day pitch (Top 5) | https://dorahacks.io/hackathon/qday/detail (2026-12-07) | 15 Dec 2026, 13:00 WIB (3-5 min live call) | 60s demo script + 3-5 min pitch notes | `open` |
| Submission deadline & margin | https://dorahacks.io/hackathon/qday/detail (2026-12-07) | 11 Dec 2026, 15:00 WIB (target submit 11:00 WIB, 4h margin) | Reopen DoraHacks submission to verify saved | `open` |
| No malicious code / test tokens only | https://dorahacks.io/hackathon/qday/detail (2026-12-07) | Clean open-source code, `tUSD8` only | `scripts/check-hygiene.mjs` + `LIMITS.md` | `open` |

## Design research (Gates D0 to D4, About 24 hours short-form mode)

### D0 Intake (reused from Phase 0 + detected from repository)
- **Product sentence:** HanumPay turns daily warung QR sales into verifiable `tUSD8` working capital and lets an autonomous **x402 Restock Agent** pay ERC-8004 verified wholesale suppliers inside a strict Solidity Scoped Session Vault.
- **Primary user & device:** Indonesian micro-merchant (mobile/desktop) + international hackathon judges (desktop 1440x900 live link + 1080p Remotion video).
- **Existing brand & stack (detected from `package.json`, `app/globals.css`, `app/layout.tsx`):**
  - Next.js `15.4.9`, React `19.2.1`, Tailwind CSS `4.1.11` (`@theme inline`), `motion` `12.23.24`, `lucide-react` `0.553.0`, `viem` `2.57.19`.
  - Existing HanumPay light fintech aesthetic: `#F9FAFB` canvas, `#0F172A` slate ink, `Plus Jakarta Sans` / `Manrope` display, `DM Sans` body, `JetBrains Mono` for hashes/HTTP 402 payloads, tabular numerals.
- **UI language:** English for international judges (with Rupiah `Rp` + `tUSD8` dual display for Indonesian warung authenticity).
- **Wallet / login requirement:** Live actions use MetaMask/Rabby on Chain `44005` -> **zero-wallet, zero-login demo mode is mandatory** and default-ready on `/app/restock` and `/stage`.
- **Domain packs applied:** Onchain (explicit network `44005`, tx hashes, gasless/session badge, instant revoke) + AI Agent (clear draft vs contract-enforced execution boundary, live HTTP `402 -> 200` protocol trace).

### D1 Context & D2 References (short form, 3 references + 2 anti-references)
- **Base reference (structure & clarity):** Existing HanumPay light fintech shell + Stripe Dashboard clarity (`https://stripe.com`, 2026-12-07 `[INFERENCE - standard fintech pattern]`) - borrow crisp neutral cards, tabular numbers, and unambiguous status badges; do NOT borrow Stripe branding.
- **Accent reference (protocol trace & developer trust):** Linear / Vercel deployment log aesthetics (`https://vercel.com`, 2026-12-07 `[INFERENCE]`) - borrow clean monospace HTTP `402 -> X-PAYMENT -> 200` inspector panel with exact status pills; do NOT make the whole app dark-mode hacker terminal.
- **Interaction reference (safety & kill switch):** Hardware-wallet / banking card-freeze toggles - borrow high-contrast 1-click "Revoke Session Kill Switch" with immediate visual state lock.
- **Anti-references:** (1) Generic neon-purple/cyan "AI crypto dark gradient" templates that hide actual transaction mechanics; (2) Cluttered DeFi tables with raw hex strings and no plain-language status.

### D3 Direction brief
- **Three adjectives:** Trustworthy (financial clarity), Bounded (explicit hard limits), Verifiable (every action shows real HTTP/on-chain trace).
- **Three anti-adjectives:** Hype-y, Opaque, Toy-like.
- **Central tension:** Approachable warung cashier meets auditor-grade smart-contract security.
- **Signature moment:** One-click **"x402 Restock & Attack Console"** on `/app/restock` showing a live 3-step HTTP `402 -> AgentSessionVault -> 200 OK` trace side-by-side with a red-team **Prompt Injection / Spoofed Supplier** button that deterministically reverts in Solidity, plus a 1-click **Revoke Kill Switch**.

### D4 Feature-to-screen map, state matrix & 60-second demo path

| Core feature | Route | Primary user action | Demo step |
|---|---|---|---|
| Scoped Session Key creation & Revoke Kill Switch | `/app/restock` | Configure `maxPerTx`, `dailyLimit`, `expiry`, verified supplier -> click `Create Session` or `Revoke Now` | 10-20s & 50-55s |
| Autonomous HTTP `x402` Restock Loop (`402 -> pay -> 200`) | `/app/restock` | Click `Run x402 Restock` (works in Zero-Wallet Demo Mode & Live Chain `44005` Mode) | 20-35s |
| Prompt Injection & Spoofed Supplier Attack Test | `/app/restock` | Click `Simulate Prompt Injection ($50 / Spoofed Supplier)` -> observe deterministic Solidity revert | 35-50s |
| Existing QR Sales, Working Capital & 2-Phone Theater | `/kasir`, `/app/dashboard`, `/stage` | Existing HanumPay loop (linked from sidebar) | Context / 0-10s |

**State matrix for `/app/restock`:**
- **Empty:** "No active agent session. Set a per-tx cap and verified ERC-8004 supplier to grant scoped restock authority."
- **Loading:** Animated step indicator (`1. Requesting supplier -> 2. HTTP 402 received -> 3. Checking AgentSessionVault -> 4. Settling tUSD8`).
- **Error / Blocked (Expected on Attack):** High-contrast crimson banner showing exact Solidity custom error (e.g., `ExceedsPerTxCap`, `SupplierNotVerifiedERC8004`, `SessionRevoked`) + `0 tUSD8 moved`.
- **Success:** Emerald banner showing `HTTP 200 OK`, settled `tUSD8` amount, remaining daily budget bar, and clickable QDay Explorer tx hash (or `Demo Mode - Simulated Tx` badge when in zero-wallet mode).
- **Disabled / Revoked:** Session card locked with red `REVOKED` pill; `Run x402 Restock` button triggers deterministic `SessionRevoked` guard demo.
- **Limit / Offline:** If Gemini API or RPC is unreachable, falls back cleanly to deterministic policy mode with an explicit amber notice ("Deterministic fallback active").

**60-second demo path (works 100% in Zero-Wallet Demo Mode + Live Chain `44005` toggle):**
- `0-10s`: Landing / Dashboard context (Indonesian MSME working capital + why raw AI keys fail).
- `10-25s`: `/app/restock` - Set Scoped Session (`$1.00 max/tx`, `$2.00/day`, `1h expiry`, ERC-8004 verified `sembako-jaya.qday`).
- `25-40s`: Click `Run x402 Restock` -> live HTTP `402 Payment Required` -> `AgentSessionVault` settles `0.50 tUSD8` -> `200 OK` + Explorer tx link.
- `40-52s`: Click `Run Prompt Injection Attack` (malicious invoice asking `$50` / spoofed address) -> Solidity deterministically blocks (`0 tUSD8 lost`).
- `52-60s`: Click `Revoke Kill Switch` -> instant lockout (`SessionRevoked`) + `bash scripts/verify.sh` `ALL CHECKS PASSED`.
