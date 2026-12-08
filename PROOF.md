# Proof and verification ledger

This document records the exact, reproducible evidence backing HanumPay's security invariant and QDay Aevum Testnet (Chain `44005`) execution.

## Hard invariant

> An AI Restock Agent can never move `tUSD8` above the merchant's per-transaction cap, daily budget, session expiry, unverified ERC-8004 supplier list, or after a merchant clicks Revoke, because `AgentSessionVault.sol` enforces all five checks deterministically on-chain before transferring `tUSD8`.

## Invariant-to-code-to-test mapping

| Guardrail | Contract and symbol | Custom error | Verification test |
|---|---|---|---|
| Per-transaction cap | `contracts/src/AgentSessionVault.sol` (`executeX402Payment`) | `ExceedsPerTxCap(uint256,uint256)` | `test_T2_RevertWhenExceedsPerTxCap`, `testFuzz_T2_NeverExceedsPerTxCap` (1,000 runs) |
| Daily rolling budget (Denial-of-Wallet defense) | `contracts/src/AgentSessionVault.sol` (`executeX402Payment`) | `ExceedsDailyLimit(uint256,uint256,uint256)` | `test_T3_RevertOnDailyLimitDenialOfWalletAndResetNextDay`, `testFuzz_T3_CumulativeDailyBudgetNeverBreached` (1,000 runs) |
| Session expiration | `contracts/src/AgentSessionVault.sol` (`executeX402Payment`) | `SessionExpired(uint256,uint256)` | `test_T4_RevertWhenSessionExpired` |
| ERC-8004 Confirmation of Payee (HanumPay + Official Aevum `0xF45E...36Be`) | `contracts/src/AgentSessionVault.sol` (`_verifySupplierERC8004`) | `SupplierNotVerified(address,string)` / `SupplierNotAllowed(address,address)` | `test_T5_RevertOnSpoofedSupplierAndSupportOfficialERC8004` |
| Instant merchant Kill Switch | `contracts/src/AgentSessionVault.sol` (`revokeSession`) | `SessionRevoked()` | `test_T6_MerchantInstantRevokeKillSwitch` |
| x402 invoice replay protection | `contracts/src/AgentSessionVault.sol` (`usedInvoices`) | `InvoiceAlreadyPaid(bytes32)` | `test_T7_RevertOnDuplicateX402InvoiceReplay` |
| Negative control (baseline without guardrails) | `contracts/test/AgentSessionVault.t.sol` (`VulnerableSessionVault`) | None (deliberately unchecked) | `test_NegativeControl_VulnerableVaultAllowsPromptInjectionDrain` |

## Quantitative and adversarial test results

- **Command:** `cd contracts && forge test -vv --fuzz-runs 1000`
- **Toolchain:** Foundry `v1.10.1`, Solc `0.8.24`, `evm_version = "shanghai"`
- **Date run:** 2026-12-07
- **Outcome:** **17 passed, 0 failed, 0 skipped** across 2 suites (`HanumPay.t.sol`: 7/7 passed; `AgentSessionVault.t.sol`: 10/10 passed).
- **Fuzz trials:** **2,000 total fuzz runs** (1,000 runs for per-tx cap enforcement + 1,000 runs for cumulative daily-limit Denial-of-Wallet enforcement). Unauthorized `tUSD8` moved across all 2,000 fuzz runs: **0**.
- **Negative control result:** `VulnerableSessionVault` (identical setup without the 5 guardrails) allowed a prompt-injected `$50.00 tUSD8` drain to unverified attacker wallet `0x9999...9999`. This confirms our adversarial tests genuinely detect missing guardrails.

## Live QDay Aevum Testnet (Chain 44005) proofs

| Artifact | Address / Tx Hash | Network |
|---|---|---|
| Official `tUSD8` stablecoin | `0x456569838f1d43009A91ebA4263147Afd7233483` | QDay Aevum (`44005`) |
| Official Aevum ERC-8004 Identity Registry | `0xF45E7f39Caba1d2055f613970575a7e7069636Be` | QDay Aevum (`44005`) |
| `ERC8004Registry.sol` | `0x5533628fE8bFa8A6227C69cca8F7E96e578709c9` | QDay Aevum (`44005`, Block `3310882`) |
| `SalesLedger.sol` | `0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5` | QDay Aevum (`44005`, Block `3310882`) |
| `LoanPool.sol` | `0x5FcF8175bc41B584322Af65979013AbB6FecA6DB` | QDay Aevum (`44005`, Block `3310882`) |
| `AIGuarantor.sol` | `0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64` | QDay Aevum (`44005`, Block `3310882`) |
| Live gasless QR sale receipt | `0x98731de9e728d4cd43b9eb7eed153d8a90ce526b1fc961f5fae80688784c55c6` | QDay Aevum (`44005`, `status: 0x1`) |
| Live community LP deposit | `0x1fc8460f1eeeede30c03db8793b7119b92039fe1ad2e8644bfbc324ef5413f4e` | QDay Aevum (`44005`, `status: 0x1`) |
| `AgentSessionVault.sol` | `0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F` | QDay Aevum (`44005`, Block `5083823`) |
| `AgentSessionVault.sol` deployment receipt | [`0x485fe939a0fb4b4daf27110ea5209a90335afed1f6b2dcc3d4ed10d55baa7645`](https://explorer-test.qday.info/tx/0x485fe939a0fb4b4daf27110ea5209a90335afed1f6b2dcc3d4ed10d55baa7645) | QDay Aevum (`44005`, `1,094,255` gas, `status: 0x1`) |
| Live `createSession` (`$1.00/tx` cap) | [`0x2d1279a911bd3ddfa3009a2cd77d1223ce45b353f87277bc47f1171b523733f1`](https://explorer-test.qday.info/tx/0x2d1279a911bd3ddfa3009a2cd77d1223ce45b353f87277bc47f1171b523733f1) | QDay Aevum (`44005`, Block `5196796`, `status: 0x1`, `2026-12-08T12:35:59Z`) |
| Live `executeX402Payment` (`$0.50 tUSD8` restock) | [`0x178d9b6b2418115d091bcb2db1474503bd9103ad8b1f37342cd96ecac9cfd5ab`](https://explorer-test.qday.info/tx/0x178d9b6b2418115d091bcb2db1474503bd9103ad8b1f37342cd96ecac9cfd5ab) | QDay Aevum (`44005`, Block `5197148`, `status: 0x1`, `2026-12-08T12:41:57Z`) |
| Live `eth_call` over-cap probe (`$50.00 tUSD8`) | `REVERT: ExceedsPerTxCap` (`eth_call` simulation only, no broadcast tx) | QDay Aevum (`44005`, `0` gas, `0.00 tUSD8` moved) |
| Live `revokeSession` (Kill Switch) | [`0x33a60586d8f354bdd83271c1a625873f149479a435dee07ab164bee5d51b5d77`](https://explorer-test.qday.info/tx/0x33a60586d8f354bdd83271c1a625873f149479a435dee07ab164bee5d51b5d77) | QDay Aevum (`44005`, Block `5198498`, `status: 0x1`, `2026-12-08T13:04:46Z`) |
| Live `LoanPool.deposit` (`1.00 tUSD8` Community LP) | [`0xfdc8a08387f936eea369cdab0e0e79c3b603e9243051a7775c8c54e2724773ea`](https://explorer-test.qday.info/tx/0xfdc8a08387f936eea369cdab0e0e79c3b603e9243051a7775c8c54e2724773ea) | QDay Aevum (`44005`, Block `5198644`, `status: 0x1`, `2026-12-08T13:07:14Z`) |

## One-command live verifier

Run `bash scripts/verify.sh` against a local or deployed HanumPay instance to independently verify QDay Aevum RPC (`0xabe5`), live contract bytecode, mined testnet receipt, HTTP `402` enforcement, malformed `X-PAYMENT` rejection, and deterministic prompt-injection blocking.
