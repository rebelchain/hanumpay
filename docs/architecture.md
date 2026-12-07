# System Architecture & x402 Flow

HanumPay connects a 4-role Next.js 15 workspace, HTTP `x402` + EIP-712 APIs, and **five Foundry-verified smart contracts** deployed live on **QDay Aevum Testnet (Chain ID `44005`)**.

---

## High-Level Data Flow

```text
+-----------------------------------------------------------------------------------+
|               MULTI-ROLE CLIENT WORKSPACE (Next.js 15 + Tailwind v4)              |
|  Owner (/app/dashboard, /app/restock, /app/staff, /app/pinjaman)                  |
|  Kasir (/kasir) | Supplier (/app/supplier) | LP (/app/pool) | Sandbox (/stage)    |
+-------------------------------+-------------------------------+-------------------+
                                | HTTP x402 / EIP-712           | REST / RPC
                                v                               v
+---------------------------------------+       +-----------------------------------+
|      x402 & GASLESS RELAYER API       |       |      GEMINI AI UNDERWRITING       |
|  - /api/x402/supplier/order (HTTP 402)|       |  - /api/agent/audit (summary)     |
|  - /api/x402/agent/restock (executor) |       |  - /api/agent/red-team (guardrail)|
|  - /api/relay/record-sale (EIP-712)   |       |  - /api/agent/cron (eligibility)  |
|  - /api/relay/accept-loan (EIP-712)   |       |    Deterministic EVM fallback     |
+-------------------+-------------------+       +-----------------+-----------------+
                    | viem (HTTPS Polling, Chain 44005, shanghai EVM)
                    v
+-----------------------------------------------------------------------------------+
|          QDAY AEVUM TESTNET SMART CONTRACTS (Blocks 3310882 & 5083823)            |
|                                                                                   |
|  +-----------------------+  scoped tUSD8   +-----------------------------------+  |
|  | AgentSessionVault.sol | --------------> | Verified ERC-8004 Supplier        |  |
|  | - maxPerTx, dailyLimit|                 | - ERC8004Registry (0x5533...09c9) |  |
|  | - expiresAt, revoke() |                 | - Official Aevum (0xF45E...36Be)  |  |
|  +-----------------------+                 +-----------------------------------+  |
|                                                                                   |
|  +------------------+   10% Auto-Repay     +-----------------------------------+  |
|  | SalesLedger.sol  | -------------------> | LoanPool.sol                      |  |
|  | - recordSale()   | <------------------- | - 5% flat fee, 80% exposure cap   |  |
|  +------------------+    proposeLoan()     +-----------------------------------+  |
|           ^                                                 ^                     |
|           +---------------- AIGuarantor.sol ----------------+                     |
+-----------------------------------------------------------------------------------+
```

---

## Real On-Chain (`/app/*`) vs Simulator (`/stage`) Boundary

- **`/app/*` (100% Live On-Chain):** Reads real Chain `44005` contract state (`SalesLedger`, `LoanPool`, `AIGuarantor`, `ERC8004Registry`, and `AgentSessionVault`) and executes real MetaMask / EIP-712 / HTTP `x402` transactions. No fake seeded rows are mixed into live tables.
- **`/stage` (Isolated 2-Phone Sandbox):** Provides zero-wallet, zero-faucet scenario simulation for instant walkthroughs.

---

## Security Invariants (Contract-Enforced)

| Invariant | Value | Enforced In |
| --- | --- | --- |
| **Session per-transaction cap** | `amount <= s.maxPerTx` | `AgentSessionVault.sol` |
| **Session rolling daily limit** | `usedToday + amount <= s.dailyLimit` | `AgentSessionVault.sol` |
| **Session expiry & Kill Switch** | `block.timestamp <= s.expiresAt && !s.revoked` | `AgentSessionVault.sol` |
| **Supplier Confirmation of Payee** | HanumPay CoP or Official Aevum ERC-8004 (`0xF45E...36Be`) | `AgentSessionVault.sol` |
| **x402 invoice replay guard** | `!usedInvoices[invoiceId]` (CEI pattern) | `AgentSessionVault.sol` |
| **Max loan principal** | `10%` of 30d sales, capped at `$500 tUSD8` | `AIGuarantor.sol` / `LoanPool.sol` |
| **Max AI proposals / day** | `10` proposals / 24h | `AIGuarantor.sol` |
| **Max pool utilization** | `80%` of TVL (`20%` idle liquidity reserve) | `LoanPool.sol` |
| **Minimum unique buyers & history** | `>= 5` unique buyers & `>= 30 days` | `AIGuarantor.sol` |
| **Loan fee & late penalty** | `5%` flat immutable, `0%` late penalty | `LoanPool.sol` |
| **EVM Target** | `shanghai` *(avoids Cancun `MCOPY`)* | `contracts/foundry.toml` |
