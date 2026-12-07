# LP Economics, Risk Model & Roadmap

## How Community LP Yield Works

Liquidity Providers (LPs) deposit `tUSD8` into `LoanPool.sol` and receive proportional pool shares. Yield is generated strictly from **real working-capital repayments** rather than inflationary token emissions:

- Every loan carries an immutable **`5%` flat fee** on principal.
- Working capital turns over in short restocking cycles (~45-60 days per merchant cycle).
- `LoanPool.sol` enforces a **`20%` idle liquidity buffer** (`MAX_EXPOSURE_BPS = 8000` / `80%` utilization cap) so LPs can withdraw idle `tUSD8` cleanly.

---

## Agentic Payment Risk Model (OWASP & Visa Aligned)

Delegating supplier restocking to an autonomous AI agent introduces indirect prompt injection, spoofed payees, and Denial-of-Wallet loops. `AgentSessionVault.sol` mitigates each risk deterministically at the EVM layer:

- **Per-tx & rolling daily caps:** Blocks oversized prompt-injected invoices (`ExceedsPerTxCap`) and high-frequency micro-drains (`ExceedsDailyLimit`).
- **ERC-8004 Confirmation of Payee:** Verifies supplier identity in HanumPay's `ERC8004Registry` and/or QDay's official ERC-8004 registry (`0xF45E...36Be`) before any `tUSD8` leaves.
- **Session TTL & Instant Kill Switch:** Sessions auto-expire (`SessionExpired`) and can be revoked in one transaction by the merchant (`revokeSession` -> `SessionRevoked`).

---

## Phased Production Roadmap

### Phase 1 - QDay Aevum Testnet MVP *(Current - Live)*
- Five Foundry-verified contracts (`ERC8004Registry`, `SalesLedger`, `LoanPool`, `AIGuarantor`, and `AgentSessionVault`) live on Chain `44005` (`17/17` Foundry tests, `2,000` fuzz runs, `9/9` live verifier).
- HTTP `x402` supplier & restock agent endpoints, 4-role Figma workspace, gasless EIP-712 relayers, and isolated `/stage` simulator.

### Phase 2 - `IDRX` Rupiah Stablecoin, Live QRIS & Closed-Loop Escrow *(v2)*
- Migrate domestic retail settlement token from `tUSD8` to Rupiah-pegged **`IDRX`** (1:1 IDR) for full Bank Indonesia compliance and zero USD FX spread.
- Connect live BI-SNAP / QRIS acquiring webhooks settling `90%` shop / `10%` pool atomically, plus on-chain multi-wallet Staff RBAC.

### Phase 3 - QDay Mainnet & Native Account Abstraction *(Q1 2027)*
- Adopt `@qday-io/sdk` ERC-4337 Smart Accounts, native `USD8` Paymasters, and QDay's Phase 2 hybrid post-quantum signature path (`ECDSA + ML-DSA-65`).
- Activate sustainable `4% LP / 1% Treasury` fee split and dedicated event indexing.
