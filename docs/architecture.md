# System Architecture & x402 Flow

HanumPay connects a 4-role Next.js 15 workspace, HTTP `x402` + EIP-712 APIs, and **five Foundry-verified smart contracts** deployed live on **QDay Aevum Testnet (Chain ID `44005`)**.

---

## High-Level Data Flow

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
