# Deployment & Verification Guide

## 1. One-Command Live Verification & Hygiene Check

```bash
# Verify QDay Aevum Chain 44005 RPC, all live contracts, HTTP 402 challenge, and guardrails
bash scripts/verify.sh

# Verify repository hygiene (zero secrets, zero forbidden configs, valid links)
node scripts/check-hygiene.mjs
```

---

## 2. Testing & Deploying Smart Contracts (Foundry)

```bash
cd contracts

# Run all 17 unit, fuzz (2,000 runs), and negative-control tests (shanghai EVM)
forge test -vv --fuzz-runs 1000

# Deploy core contracts + AgentSessionVault to QDay Aevum Testnet (Chain ID 44005)
export DEPLOYER_PRIVATE_KEY=0xYOUR_DEPLOYER_PRIVATE_KEY
export AGENT_WALLET_ADDRESS=0xYOUR_AGENT_PUBLIC_ADDRESS

forge script script/Deploy.s.sol --rpc-url https://rpc-test.qday.info --broadcast --legacy
forge script script/DeploySessionVault.s.sol --rpc-url https://rpc-test.qday.info --broadcast --legacy
```

Configure the five deployed contract addresses in `.env.local` and Vercel Environment Variables:
- `NEXT_PUBLIC_ERC8004_ADDRESS="0x5533628fE8bFa8A6227C69cca8F7E96e578709c9"`
- `NEXT_PUBLIC_OFFICIAL_AEVUM_ERC8004="0xF45E7f39Caba1d2055f613970575a7e7069636Be"`
- `NEXT_PUBLIC_SALES_LEDGER_ADDRESS="0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5"`
- `NEXT_PUBLIC_LOAN_POOL_ADDRESS="0x5FcF8175bc41B584322Af65979013AbB6FecA6DB"`
- `NEXT_PUBLIC_AI_GUARANTOR_ADDRESS="0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64"`
- `NEXT_PUBLIC_AGENT_SESSION_VAULT_ADDRESS="0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F"`

---

## 3. REST & HTTP `x402` API Reference

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Verifies QDay RPC (`Chain 44005`) connectivity, all 5 contract addresses, and server agent public wallet |
| `/api/x402/supplier/order` | `POST` | Returns `HTTP 402 Payment Required` when unpaid; verifies mined Chain `44005` receipt when `X-PAYMENT` header is present and returns `200 OK` |
| `/api/x402/agent/restock` | `POST` | Executes autonomous server-agent `executeX402Payment` on Chain `44005` (when `AGENT_PRIVATE_KEY` is set) or deterministic guardrail verification |
| `/api/relay/record-sale` | `POST` | Verifies merchant EIP-712 QR sale signature and relays `SalesLedger.recordSale` gaslessly |
| `/api/relay/accept-loan` | `POST` | Verifies merchant EIP-712 loan acceptance and relays `LoanPool.acceptLoan` |
| `/api/agent/cron` | `POST` | Scans registered shops, validates `AIGuarantor.checkEligibility`, and submits bounded loan proposals |
| `/api/agent/audit` & `/red-team` | `POST` | Gemini underwriting summary and adversarial prompt-injection verifier |

---

## 4. Real Live On-Chain Testing (`/app/*`) vs Sandbox (`/stage`)

1. **Sandbox Simulator (`/stage`):** Zero-wallet 2-Phone Simulator for instant evaluation of QR sales, AI underwriting, ERC-8004 CoP, and x402 session guardrails.
2. **100% Real On-Chain Workspace (`/app/*`):**
   - Claim `1 tQDAY` & `5 tUSD8` at `https://faucet.qday.info/en`.
   - Connect MetaMask/Rabby on Chain `44005` (`0xABE5`).
   - Register a shop (`/app/dashboard`) and/or supplier handle (`/app/identitas`).
   - On `/app/restock`, approve `tUSD8` to `AgentSessionVault` (`0x3b27...489F`), create a real scoped session on-chain, execute a live HTTP `402 -> Chain 44005 tx -> 200 OK` restock, inspect the incoming payment on `/app/supplier`, test live EVM `eth_call` attack reverts, and trigger `revokeSession()` on-chain.
