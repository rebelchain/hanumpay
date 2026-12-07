# HanumPay

**Revenue-backed `tUSD8` working capital and a contract-bounded HTTP `x402` autonomous restock agent for micro-merchants on QDay Aevum Testnet.**

HanumPay turns daily QR cashier sales (`tUSD8`, 6 decimals) into verifiable on-chain cashflow history with zero merchant gas fees (*gasless EIP-712*), unlocks contract-bounded working capital (**max 10% of 30-day revenue, `$500 tUSD8` cap, 5% flat fee, 0% late penalties**), and lets an autonomous AI Restock Agent pay **ERC-8004** verified wholesale suppliers via **HTTP `402 Payment Required`** inside a strict Solidity `AgentSessionVault` (`maxPerTx`, `dailyLimit`, `expiresAt`, and instant merchant `revokeSession()` Kill Switch).

---

## Core Protocol Capabilities

1. **Gasless QR Cashier (`SalesLedger.sol` + EIP-712 Relayer)**
   - Customers settle QR purchases in `tUSD8`; customer identifiers are hashed locally via `keccak256` before signing.
   - Anti-wash-trading sybil gate requires at least **5 unique buyers** and **30 days** of shop history before credit unlocks.
2. **Contract-Bounded AI Guarantor (`AIGuarantor.sol` + `LoanPool.sol`)**
   - Proposes micro-loans strictly within immutable Solidity bounds (`10%` of 30d revenue, `$500` ceiling, `10 proposals/day` rate limit, `5%` flat fee, `0%` late penalties, `10%` auto-repayment per sale).
   - Merchants retain a sovereign **AI Pause Kill Switch** (`setAgentPaused`).
3. **Scoped HTTP `x402` Wholesale Restock (`AgentSessionVault.sol`)**
   - Deployed at `0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F` (Block `5083823`).
   - Bridges HanumPay's `ERC8004Registry.sol` and QDay's **Official Aevum ERC-8004 Identity Registry (`0xF45E7f39Caba1d2055f613970575a7e7069636Be`)**.
   - Protects merchant capital from prompt injection, spoofed addresses, replay attacks, and Denial of Wallet (verified across **2,000 Foundry fuzz runs** + negative control).
4. **Multi-Role Workspace (`/app/*`) vs Isolated Simulator (`/stage`)**
   - `/app/*` (`Owner`, `Mode Kasir`, `Supplier x402`, `Investor LP`) reads and writes **100% live state on QDay Aevum Chain `44005`**.
   - `/stage` isolates all zero-wallet simulation scenarios so real and simulated states never mix.

---

## Live Environment & Links

| Resource | Endpoint / URL |
| --- | --- |
| **Live Web App** | `https://hanumpay.vercel.app` |
| **Live x402 Restock Console** | `https://hanumpay.vercel.app/app/restock` |
| **2-Phone Sandbox Simulator** | `https://hanumpay.vercel.app/stage` |
| **In-App Readiness & Blueprints** | `https://hanumpay.vercel.app/app/docs` |
| **Network** | QDay Aevum Testnet (Chain ID `44005` / `0xABE5`) |
| **RPC Endpoint** | `https://rpc-test.qday.info` *(HTTPS polling only)* |
| **Block Explorer** | `https://explorer-test.qday.info` |
| **Testnet Faucet** | `https://faucet.qday.info/en` (`1 tQDAY` + `5 tUSD8`) |
| **Official `tUSD8` (6 decimals)** | `0x456569838f1d43009A91ebA4263147Afd7233483` |
| **Official Aevum ERC-8004** | `0xF45E7f39Caba1d2055f613970575a7e7069636Be` |
