# HanumPay

![Foundry Tests](<https://img.shields.io/badge/Foundry-17%2F17%20passed%20(2000%20fuzz%20runs)-059669>)
![QDay Aevum](<https://img.shields.io/badge/QDay%20Aevum-Chain%2044005%20(tUSD8)-0f172a>)
![HTTP x402](https://img.shields.io/badge/Protocol-HTTP%20x402%20%2B%20ERC--8004-0284c7)

**Revenue-backed `tUSD8` working capital and a contract-bounded HTTP `x402` autonomous restock agent for micro-merchants on QDay Aevum Testnet.** HanumPay turns daily QR sales into verifiable on-chain cashflow with zero merchant gas fees, unlocks working capital capped in Solidity (`<= 10%` of 30-day revenue, `$500` max, `5%` flat fee), and lets an AI Restock Agent pay ERC-8004 verified wholesale suppliers via HTTP `402 Payment Required` inside a strict `AgentSessionVault` with per-tx caps, daily budgets, expiry, and an instant merchant kill switch.

[Live App (Chain 44005)](https://hanumpay.vercel.app/app/dashboard) · [2-Phone Sandbox (/stage)](https://hanumpay.vercel.app/stage) · [GitBook Docs](https://rebelxyz.gitbook.io/hanumpay) · [Proof Ledger](PROOF.md) · [Honest Limits](LIMITS.md) · [QDay Explorer](https://explorer-test.qday.info)

![HanumPay: Revenue-backed tUSD8 working capital and contract-bounded HTTP x402 autonomous restock agent on QDay Aevum Chain 44005](docs/media/meet-hanumpay-v2.jpg)

## Judge quickstart (60-second test)

Choose the fastest path to verify HanumPay:

1. **Zero-wallet browser test (30 seconds, no login):** Open [hanumpay.vercel.app/stage](https://hanumpay.vercel.app/stage). Run a gasless QR sale, test the Gemini AI behavioral audit, then scroll to **HTTP x402 Session Sandbox** to trigger a `$0.50 tUSD8` restock (`402 -> Vault -> 200 OK`), block a `$50` prompt-injection attack (`ExceedsPerTxCap`, `0.00 tUSD8` moved), and lock the session with the **Kill Switch**.
2. **One-command live Chain `44005` + x402 verification (15 seconds):**
   ```bash
   cd contracts && forge test -vv --fuzz-runs 1000 && cd ..
   bash scripts/verify.sh
   ```
   Confirms `17/17` Foundry tests (`2,000` fuzz runs + `VulnerableSessionVault` negative control) and `9/9` live checks against QDay Aevum RPC (`0xabe5`), deployed `AgentSessionVault` (`0x3b27...489F`), Official Aevum ERC-8004 (`0xF45E...36Be`), and real `HTTP 402` enforcement.
3. **100% live MetaMask on-chain test (QDay Aevum Chain `44005`):** Claim `1 tQDAY` + `5 tUSD8` from [faucet.qday.info/en](https://faucet.qday.info/en), open [hanumpay.vercel.app/app/restock](https://hanumpay.vercel.app/app/restock), connect MetaMask on Chain `44005`, select the live on-chain verified supplier `Toko Berkah Malang`, approve `tUSD8`, mint a real scoped session, run a live `HTTP 402 -> Chain 44005 tx -> HTTP 200` settlement, probe real `eth_call` reverts on QDay RPC, and switch roles via the sidebar **Role View** dropdown (`Owner`, `Kasir`, `Supplier`, `LP`).

## Contents

[Judge quickstart](#judge-quickstart-60-second-test) · [Why](#why) · [How it works](#how-it-works) · [Verify it yourself](#verify-it-yourself) · [Check by criterion](#check-by-criterion) · [Architecture](#architecture) · [Worked Example](#worked-example) · [Prior art](#prior-art) · [What is real today](#what-is-real-today) · [Local setup](#local-setup) · [Disclosures](#disclosures)

---

## Why

Indonesia's micro, small, and medium enterprise (MSME) financing gap spans **$165 billion to $235 billion**, with roughly **47%** of credit demand unmet and **65% to 67%** of merchants operating informally without fixed bank collateral (World Bank/IFC, IMF/ADB/EY, and Bank Indonesia datasets; see [docs/problem-evidence.md](docs/problem-evidence.md)). When small shops run out of daily inventory, they face a second problem when automating wholesale restocking with AI assistants: OWASP identifies indirect prompt injection and Denial of Wallet (DoW) as top agentic payment threats, while Visa and Stripe emphasize that autonomous agents must never hold raw wallet keys without hard spend caps and instant revocation.

_Transparency note:_ Primary interviews with 5 micro-merchants were not conducted during the build window; problem sizing relies on the secondary institutional evidence cited above and in [docs/problem-evidence.md](docs/problem-evidence.md).

## How it works

HanumPay closes the full working-capital and wholesale-restock loop for micro-merchants on QDay Aevum Testnet (Chain `44005`):

1. **Gasless QR sales ledger (`SalesLedger.sol`):** Counter sales in `tUSD8` hash customer identifiers locally (`keccak256`) and settle via EIP-712 relayer signatures with zero `tQDAY` gas paid by the merchant.
2. **Contract-bounded working capital (`AIGuarantor.sol` + `LoanPool.sol`):** After 30 days and at least 5 unique buyers, the AI Guarantor proposes working capital up to `10%` of 30-day revenue (`$500 tUSD8` cap, `5%` flat fee, `0%` late penalties, `10%` automatic repayment per future sale).
3. **Scoped HTTP `x402` autonomous restock (`AgentSessionVault.sol` + `/api/x402/*`):** Instead of giving an AI purchasing assistant a raw private key, the merchant mints a scoped session key with `maxPerTx`, `dailyLimit`, `expiresAt`, and an ERC-8004 verified supplier (bridging QDay's official ERC-8004 Identity Registry at `0xF45E7f39Caba1d2055f613970575a7e7069636Be` and HanumPay's `ERC8004Registry.sol`). When stock runs low, the Restock Agent calls `POST /api/x402/supplier/order`, receives `HTTP 402 Payment Required`, settles `tUSD8` through `AgentSessionVault.sol`, and confirms the order (`HTTP 200 OK`) while deterministically reverting any prompt-injected cap breach, spoofed supplier, expired session, replay, or post-revoke call.

## Verify it yourself

### 1. Run the Foundry unit, fuzz (2,000 runs), and negative-control suite

```bash
cd contracts && forge test -vv --fuzz-runs 1000
```

Expected output: `17 tests passed, 0 failed, 0 skipped` (7 regression tests in `HanumPay.t.sol` + 10 unit/fuzz/negative-control tests in `AgentSessionVault.t.sol`, including `VulnerableSessionVault` negative control proving that removing the guardrails allows a `$50 tUSD8` prompt-injection drain).

### 2. Run the zero-install live verifier

```bash
bash scripts/verify.sh
```

`scripts/verify.sh` queries QDay Aevum RPC (`0xabe5` / `44005`), checks live bytecode for `tUSD8`, QDay's official ERC-8004 Identity Registry, and HanumPay's deployed `LoanPool`, verifies a mined gasless QR sale receipt (`status: 0x1`), probes `POST /api/x402/supplier/order` for `HTTP 402`, tests malformed `X-PAYMENT` rejection, and verifies deterministic prompt-injection blocking (`0 tUSD8` moved).

### 3. Run the repository hygiene guard

```bash
node scripts/check-hygiene.mjs
```

## Check by criterion

| Judging criterion                           | Concrete evidence in this repository                                                                                                                                                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. User experience & presentation           | Zero-wallet `/app/restock` x402 Restock & Attack Console, `/kasir` mobile POS, `/stage` 2-phone simulator, and [DESIGN.md](DESIGN.md)                                                                                               |
| 2. Demo clear & well-structured             | 60-second zero-wallet demo path on `/app/restock`, live Chain `44005` tx hashes in [PROOF.md](PROOF.md), and one-command [scripts/verify.sh](scripts/verify.sh)                                                                     |
| 3. Comprehensive documentation              | Multi-file Auditor Suite: `README.md`, [PROOF.md](PROOF.md), [LIMITS.md](LIMITS.md), [THREAT_MODEL.md](THREAT_MODEL.md), [AI_USAGE.md](AI_USAGE.md), [docs/problem-evidence.md](docs/problem-evidence.md), [docs/QA.md](docs/QA.md) |
| 4. Innovation & originality                 | Closed-loop MSME working capital + autonomous HTTP `402 -> AgentSessionVault -> 200` wholesale restocking                                                                                                                           |
| 5. Technical quality & platform integration | `AgentSessionVault.sol` (scoped session keys, expiry, spend caps) + Official Aevum ERC-8004 bridge (`0xF45E...36Be`) + `shanghai` EVM + [GitHub Actions CI](.github/workflows/verify.yml)                                           |
| 6. Real-world utility & market potential    | Evidence-backed Indonesian MSME working-capital gap (`$165B-$235B`) and distributor-anchored mainnet roadmap                                                                                                                        |
| 7. Safety, trust & controls                 | 5 deterministic Solidity guardrails, instant `revokeSession()` Kill Switch, 2,000 fuzz runs + `VulnerableSessionVault` negative control in [PROOF.md](PROOF.md)                                                                     |

## Architecture

```mermaid
flowchart TD
    subgraph Client["Multi-Role Client Workspace (Next.js 15 + Tailwind v4)"]
        Owner["Merchant Owner (/app/dashboard, /app/restock, /app/staff)"]
        Kasir["Mode Kasir (/kasir POS)"]
        SupplierUI["Supplier x402 Inbox (/app/supplier)"]
        LPUI["Investor LP (/app/pool)"]
        Sandbox["Isolated Zero-Wallet Sandbox (/stage)"]
    end

    subgraph API["HTTP x402, Relayer & AI Layer"]
        X402Order["POST /api/x402/supplier/order (HTTP 402 -> 200)"]
        X402Agent["POST /api/x402/agent/restock (Autonomous Executor)"]
        Relayer["POST /api/relay/* (Gasless EIP-712)"]
        Gemini["POST /api/agent/* (Gemini Audit + Deterministic Fallback)"]
    end

    subgraph Chain["QDay Aevum Testnet (Chain ID 44005 · shanghai EVM)"]
        Vault["AgentSessionVault.sol (0x3b27...489F · Caps, TTL, Kill Switch)"]
        ERC8004["ERC8004Registry.sol + Official Aevum ERC-8004 (0xF45E...36Be)"]
        Ledger["SalesLedger.sol (30d Cashflow & >=5 Unique Buyers)"]
        Pool["LoanPool.sol (tUSD8 Treasury · 5% Flat Fee · 80% Cap)"]
        Guarantor["AIGuarantor.sol (10% Revenue Cap · $500 Max · AI Pause)"]
    end

    Owner --> X402Agent
    X402Agent -->|"1. Request SKU"| X402Order
    X402Order -->|"2. HTTP 402 Invoice"| X402Agent
    X402Agent -->|"3. executeX402Payment()"| Vault
    Vault -->|"Verify Supplier CoP"| ERC8004
    Vault -->|"4. Mined tUSD8 Receipt"| SupplierUI
    Vault -->|"5. X-PAYMENT Proof -> 200 OK"| X402Order

    Kasir -->|"EIP-712 Signed QR Sale"| Relayer
    Relayer -->|"recordSale()"| Ledger
    Ledger -->|"10% Auto-Repay"| Pool
    Ledger -->|"Read 30d Stats"| Guarantor
    Gemini -->|"Draft Underwriting Summary"| Guarantor
    Guarantor -->|"proposeLoan()"| Pool
    LPUI -->|"deposit() / withdraw()"| Pool
```

## Worked Example

To see how all four roles (**Investor LP**, **Kasir**, **Merchant Owner**, and **Supplier**) work together in a single closed loop, follow **Warung Sari**—a micro-merchant operating on QDay Aevum Testnet (`Chain 44005`):

**Investor LP funds the pool (`/app/pool`):**

Budi (LP) deposits **`$1,000 tUSD8`** into `LoanPool.sol`. The contract enforces an **80% max utilization cap** (`$800 tUSD8` lendable) while keeping **20% (`$200 tUSD8`)** as an idle liquidity reserve for safe withdrawals.

**Kasir records gasless daily QR sales (`/kasir`):**

Over **30 days**, Warung Sari's cashier processes **`$1,000 tUSD8`** in counter sales across **12 unique buyers**. Customer identifiers are hashed locally (`keccak256`) and settled through the EIP-712 relayer (`POST /api/relay/*`) into `SalesLedger.sol` with **`$0 tQDAY` gas** paid by the merchant.

**Merchant unlocks revenue-backed working capital (`/app/dashboard`):**

Because Warung Sari meets the on-chain underwriting criteria (`>= 30 days` history and `>= 5` unique buyers), AI drafts a plain-language summary and `AIGuarantor.sol` proposes a loan to `LoanPool.sol`. Capped at `10%` of 30-day revenue (max `$500`), Warung Sari receives **`$100 tUSD8`** with zero collateral, a **`5%` flat fee** (`$105 tUSD8` total repayment), and **`0%` late penalties**.

**Merchant mints a scoped session for the AI Restock Agent (`/app/restock`):**

Instead of exposing her main wallet key, Ibu Sari creates a bounded session in `AgentSessionVault.sol`: **`$10` per-tx cap**, **`$25` daily limit**, **24-hour expiry**, and an approved ERC-8004 supplier (`Toko Berkah Malang`, verified via Official Aevum ERC-8004 `0xF45E...36Be`).

**Autonomous HTTP `x402` wholesale restock (`/app/restock` -> `/app/supplier`):**

When coffee stock runs low, the Restock Agent requests **`$8 tUSD8`** of inventory from `POST /api/x402/supplier/order`:

- The supplier endpoint responds with **`HTTP 402 Payment Required`** and an invoice.
- The agent calls `executeX402Payment()` on `AgentSessionVault.sol`, which verifies the `$8 <= $10` cap, daily budget, active expiry, invoice replay guard, and ERC-8004 Confirmation of Payee.
- **`$8 tUSD8`** settles on-chain to `Toko Berkah Malang`. The agent submits the `X-PAYMENT` proof, receives **`HTTP 200 OK`**, and the paid order appears in `/app/supplier`.

**Prompt-injection defense & Kill Switch:**

If a prompt-injection attack tricks the AI into requesting **`$50 tUSD8`** (or paying an unverified address), `AgentSessionVault.sol` deterministically reverts (`ExceedsPerTxCap`) with **`$0.00 tUSD8` moved**. If Ibu Sari suspects any anomaly, clicking **Kill Switch** (`revokeSession()`) permanently locks the session on-chain.

**Automatic repayment back to the pool (`/kasir` -> `/app/pool`):**

The next day, a customer pays **`$20 tUSD8`** at `/kasir`. `SalesLedger.sol` automatically routes **10% (`$2 tUSD8`)** to `LoanPool.sol` (reducing the balance to `$103`) and **`$18 tUSD8`** to Warung Sari. Once `$105` is repaid, Budi (LP) can withdraw principal plus fee share from `/app/pool`.

### End-to-End Balance & State Summary

| Step                   | Active Role      | Action                                | Balance / State Change                              | Enforced By                          |
| ---------------------- | ---------------- | ------------------------------------- | --------------------------------------------------- | ------------------------------------ |
| **1. Liquidity**       | Investor LP      | Deposit capital into pool             | Pool: `+$1,000` (`$800` active, `$200` reserve)     | `LoanPool.sol`                       |
| **2. Counter Sales**   | Kasir            | 30d QR sales (12 unique buyers)       | Verified sales: `$1,000` (`$0` merchant gas)        | `SalesLedger.sol`                    |
| **3. Working Capital** | Merchant Owner   | Draw 10% revenue-backed loan          | Merchant: `+$100` (owes `$105`, `0%` late fee)      | `AIGuarantor.sol` + `LoanPool.sol`   |
| **4. AI Restock**      | Owner + Supplier | Agent pays `$8` (`HTTP 402 -> 200`)   | Merchant: `-$8`, Supplier: `+$8`, Daily left: `$17` | `AgentSessionVault.sol` + `ERC-8004` |
| **5. Attack Test**     | Attacker / Owner | `$50` injection attempt + Kill Switch | Funds moved: `$0.00`, Session: `Revoked`            | `AgentSessionVault.sol`              |
| **6. Auto-Repay**      | Kasir -> LP      | New `$20` QR sale                     | Merchant: `+$18`, Pool: `+$2` (remaining: `$103`)   | `SalesLedger.sol` -> `LoanPool.sol`  |

### QDay Aevum Testnet addresses (Chain ID `44005`)

| Contract                         | Address                                      | Status                                           |
| -------------------------------- | -------------------------------------------- | ------------------------------------------------ |
| Official `tUSD8` (6 decimals)    | `0x456569838f1d43009A91ebA4263147Afd7233483` | Live on Chain `44005`                            |
| Official Aevum ERC-8004 Registry | `0xF45E7f39Caba1d2055f613970575a7e7069636Be` | Live on Chain `44005`                            |
| `ERC8004Registry.sol`            | `0x5533628fE8bFa8A6227C69cca8F7E96e578709c9` | Deployed (Block `3310882`)                       |
| `SalesLedger.sol`                | `0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5` | Deployed (Block `3310882`)                       |
| `LoanPool.sol`                   | `0x5FcF8175bc41B584322Af65979013AbB6FecA6DB` | Deployed (Block `3310882`)                       |
| `AIGuarantor.sol`                | `0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64` | Deployed (Block `3310882`)                       |
| `AgentSessionVault.sol`          | `0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F` | Deployed (Block `5083823`, tx `0x485fe9...7645`) |

## Prior art

| Project / Category                           | How HanumPay differs                                                                                                                                            |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PayRail (`aevum-payrail`)**                | Focuses on merchant invoicing with spending caps; HanumPay combines revenue-backed working capital with an autonomous HTTP `x402` wholesale restock loop.       |
| **ImmuneVault (`antitout-aevum`)**           | General-purpose agent vault with spending caps; HanumPay ties scoped session keys directly to MSME working capital and ERC-8004 supplier Confirmation of Payee. |
| **Aevum Stream (`aevum-stream`)**            | Per-second payroll streaming with ERC-8004; HanumPay targets daily warung QR sales, working capital, and x402 supplier restocking.                              |
| **Overcollateralized DeFi (Aave, Compound)** | Requires locking `150%+` crypto collateral; HanumPay underwrites verifiable 30-day counter sales with zero physical or crypto collateral.                       |

## What is real today

See [LIMITS.md](LIMITS.md) for the complete breakdown of what runs live on QDay Aevum Testnet (`44005`), what runs in explicitly labeled Zero-Wallet Demo Mode (`Illustrative`), and what is unaudited or out of scope. See [AI_USAGE.md](AI_USAGE.md) for our AI development and runtime disclosure.

## Local setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local

# 3. Run Foundry unit, fuzz, and negative-control tests
cd contracts && forge test -vv --fuzz-runs 1000 && cd ..

# 4. Build and start the web app
npm run build && npm run start

# 5. Run live verifier and hygiene checks
bash scripts/verify.sh
node scripts/check-hygiene.mjs
```

### Deploying `AgentSessionVault.sol` to QDay Aevum Testnet (`44005`)

```bash
cd contracts
export DEPLOYER_PRIVATE_KEY=0xYOUR_TESTNET_DEPLOYER_KEY
forge script script/DeploySessionVault.s.sol --rpc-url https://rpc-test.qday.info --broadcast --legacy
```

Then set `NEXT_PUBLIC_AGENT_SESSION_VAULT_ADDRESS` in `.env.local` and Vercel environment variables.

---

## Disclosures

- **Testnet-only & unaudited status:** All five smart contracts run on QDay Aevum Testnet (Chain ID `44005`) using `tUSD8` test tokens only. They are unaudited hackathon MVP code and must never be used with real mainnet funds.
- **Live vs. simulated boundary:** Every route under `/app/*` reads and writes strictly live Chain `44005` state with zero seeded mock rows. Zero-wallet sandbox scenarios are isolated inside `/stage`. Indonesian QRIS fiat acquiring is simulated via the backend testnet relayer, and domestic retail compliance (`IDRX` Rupiah stablecoin migration) is planned for v2. See [LIMITS.md](LIMITS.md).
- **App-Layer Staff RBAC:** Role permissions on `/app/staff` (`Owner`, `Manager`, `Kasir`) are enforced at the web application layer. On-chain settlement in `SalesLedger.sol` binds per shop wallet, while autonomous agent spend caps, expiry, ERC-8004 payee checks, and instant revocation are enforced on-chain per session key in `AgentSessionVault.sol`.
- **Research transparency:** Primary field interviews with micro-merchants were not conducted during the hackathon build window; problem sizing relies on secondary institutional datasets cited in [docs/problem-evidence.md](docs/problem-evidence.md).
- **AI usage disclosure:** AI-assisted engineering tools were used under human direction and verification during development. Inside the product, Gemini generates optional plain-language underwriting summaries while deterministic Solidity contracts hold exclusive authority over irreversible fund movements. See [AI_USAGE.md](AI_USAGE.md).
- **Demo media & synthetic voiceover disclosure:** The submission demo video combines real Chromium recordings and screenshots of live QDay Chain `44005` views (`/app/*`), an explicitly badged zero-wallet sandbox recording (`/stage`), saved `scripts/verify.sh` CLI output, and synthetic English narration generated via the ElevenLabs Text-to-Speech API from a human-reviewed engineering script.
- **Hackathon provenance & license:** Developed during Aevum Builder Challenge #1 (16 Nov to 11 Dec 2026) and released under the [MIT License](LICENSE).
