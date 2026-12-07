# Honest limits and negative scope

This document explicitly separates what runs live today from what is simulated, unaudited, or out of scope for this hackathon submission.

## What is real today

- Five core smart contracts (`ERC8004Registry`, `SalesLedger`, `LoanPool`, `AIGuarantor` at Block `3310882`, and `AgentSessionVault` at `0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F`, Block `5083823`) are deployed live on QDay Aevum Testnet (Chain `44005`) with verified on-chain `tUSD8` transactions.
- `AgentSessionVault.sol` is implemented, compiled on `evm_version = "shanghai"`, and verified with 17/17 Foundry unit, fuzz (2,000 runs), and negative-control tests.
- Real HTTP `402 Payment Required` protocol endpoints (`/api/x402/supplier/order` and `/api/x402/agent/restock`) enforce payment challenges, reject malformed `X-PAYMENT` proofs, and verify Chain `44005` receipts in live mode.
- The `/app/restock` console and `/stage` 2-phone simulator work end-to-end in Zero-Wallet Demo Mode without requiring judges to install a wallet or claim faucet tokens.

## What is simulated or illustrative

- **App-Layer Staff RBAC (`/app/staff`) & Mode Kasir:** Role-based access between Owner, Manager, and Kasir is enforced at the web application layer (UI/session scoping). On-chain settlement in `SalesLedger.sol` currently binds to one `shop` address per merchant, while autonomous agent spending bounds are enforced on-chain per session key in `AgentSessionVault.sol`.
- **Strict separation of Live (`/app/*`) vs Simulator (`/stage`):** Every page under `/app/*` (`dashboard`, `restock`, `supplier`, `staff`, `pinjaman`, `penjualan`, `identitas`, `pool`, `docs`) reads and writes strictly to live QDay Aevum Chain `44005` contracts with zero fake seeded rows. All zero-wallet simulated scenarios live exclusively inside `/stage` (`StageSimulatorProvider` and `StageX402SandboxCard`).
- **QRIS bank acquiring:** Real Indonesian Rupiah QRIS bank acquiring (BI-SNAP webhooks and licensed IDR on/off-ramps) is simulated by the backend relayer using its `tUSD8` test reserve.
- **Testnet stablecoin (`tUSD8`) vs `IDRX`:** Domestic retail payments in Indonesia require Rupiah (`IDR`) settlement under Bank Indonesia rules. Because QDay Aevum Testnet provides `tUSD8`, this MVP settles in `tUSD8` with Rupiah equivalents displayed at the counter; `IDRX` migration is a post-hackathon upgrade.

## What is not tested, not built, or not audited

- **No external security audit:** All smart contracts are unaudited hackathon MVP code and must never be used with real mainnet funds.
- **Primary user demand check not run:** Due to the ~4-day build window before the 11 Dec 2026 deadline, live interviews with 5 Indonesian micro-merchants were not conducted during the event; problem sizing relies on secondary institutional datasets (World Bank/IFC, IMF/ADB/EY, OWASP, Visa).
- **Explorer source verification & `@qday-io/sdk`:** QDay Aevum explorer source verification and `@qday-io/sdk` (scheduled for Q1 2027) are not live yet on Aevum Testnet.
- **Out of scope:** Mainnet deployment, custom ERC-4337 bundler/paymaster infrastructure, and cross-chain bridging.
