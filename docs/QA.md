# Quality assurance and verification report (HanumPay)

Repository: `https://github.com/rebelchain/hanumpay`
Date verified: 2026-12-07
Time mode: About 24 hours (short-form design + full QA Q0-Q5 completed; Q6 pending final submission tag)
Money-handling status: **Yes** (testnet `tUSD8` smart contracts on QDay Aevum Chain `44005`; unaudited hackathon MVP)
AI model usage: **Yes** (Gemini underwriting/restock proposal drafting behind deterministic Solidity guardrails)

## Spec-first test results (`T1` to `T11`)

| ID | Claim | Test type | Where it runs | Result | Negative control | Status |
|---|---|---|---|---|---|---|
| T1 | Valid scoped session executes `tUSD8` x402 payment to verified ERC-8004 supplier | Foundry unit | `contracts/test/AgentSessionVault.t.sol` | `test_T1_ValidX402PaymentSucceeds` passed | Verified via `VulnerableSessionVault` | `passing (1 of 1)` |
| T2 | Payment exceeding `maxPerTx` reverts (`ExceedsPerTxCap`) | Foundry unit + fuzz (1,000 runs) | `contracts/test/AgentSessionVault.t.sol` | Unit + 1,000 fuzz runs passed, `0 tUSD8` lost | `VulnerableSessionVault` allowed `$50` drain (`passing`) | `passing (2 of 2)` |
| T3 | Cumulative Denial-of-Wallet exceeding `dailyLimit` reverts (`ExceedsDailyLimit`) | Foundry unit + fuzz (1,000 runs) | `contracts/test/AgentSessionVault.t.sol` | Unit + 1,000 fuzz runs passed, resets next day | `VulnerableSessionVault` allowed unchecked drain (`passing`) | `passing (2 of 2)` |
| T4 | Expired session reverts (`SessionExpired`) | Foundry unit (`vm.warp`) | `contracts/test/AgentSessionVault.t.sol` | `test_T4_RevertWhenSessionExpired` passed | Unchecked baseline bypasses expiry | `passing (1 of 1)` |
| T5 | Spoofed/unverified ERC-8004 supplier reverts (`SupplierNotVerified`); official Aevum ERC-8004 supported | Foundry unit | `contracts/test/AgentSessionVault.t.sol` | `test_T5_RevertOnSpoofedSupplierAndSupportOfficialERC8004` passed | `VulnerableSessionVault` paid unverified `0x9999...9999` | `passing (1 of 1)` |
| T6 | Merchant instant `revokeSession()` immediately blocks further agent calls (`SessionRevoked`) | Foundry unit | `contracts/test/AgentSessionVault.t.sol` | `test_T6_MerchantInstantRevokeKillSwitch` passed | Unchecked baseline has no revoke | `passing (1 of 1)` |
| T7 | Duplicate x402 `invoiceId` replay reverts (`InvoiceAlreadyPaid`) | Foundry unit | `contracts/test/AgentSessionVault.t.sol` | `test_T7_RevertOnDuplicateX402InvoiceReplay` passed | Unchecked baseline allows double spend | `passing (1 of 1)` |
| T8 | Existing 4 HanumPay contracts pass all regression tests on `shanghai` EVM | Foundry unit | `contracts/test/HanumPay.t.sol` | 7/7 passed, 0 failed, 0 skipped | Existing regression suite | `passing (7 of 7)` |
| T9 | Live QDay Aevum Chain `44005` (including `AgentSessionVault` at `0x3b27...489F`) + HTTP `402` endpoint + malformed `X-PAYMENT` rejection + prompt-injection block | Live verifier script | `bash scripts/verify.sh` | `ALL CHECKS PASSED (9/9)` | Malformed `X-PAYMENT` returned HTTP `402` (`passing`) | `passing (9 of 9)` |
| T10 | 60-second demo path works in Zero-Wallet Demo Mode at `1440x900` & `390x844` with 0 console errors | Browser E2E (Q3 & D7) | Built-in browser on `http://127.0.0.1:3000/app/restock` | 5/5 steps passed, 0 console errors, no mobile overflow | N/A | `passing (5 of 5)` |
| T11 | Repo hygiene guard (no secrets, no `metadata.json`, no em dashes, valid README links) + production Next.js build | Hygiene & build | `node scripts/check-hygiene.mjs` & `npm run build` | `HYGIENE CHECK PASSED (8 doc rules + 125 tracked files)`, `next build` 24/24 pages | Verified catching em dash & placeholder before cleanup | `passing (2 of 2)` |

## Summary of command runs (2026-12-07)

1. `cd contracts && forge test -vv --fuzz-runs 1000` -> **17 passed, 0 failed, 0 skipped** (2,000 total fuzz runs, 0 compiler warnings).
2. `npm run build` -> **Compiled successfully in 15.3s** (0 TypeScript errors, 24/24 static routes generated).
3. `node scripts/check-hygiene.mjs` -> **HYGIENE CHECK PASSED (8 doc rules + 125 tracked files scanned)**.
4. `bash scripts/verify.sh` -> **ALL CHECKS PASSED (9/9)** against live `https://rpc-test.qday.info` (including live `AgentSessionVault.sol` bytecode at `0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F`, Block `5083823`) and `http://127.0.0.1:3000`.
5. Browser E2E QA on `http://127.0.0.1:3000/app/restock` -> **5/5 steps passed, 0 console errors** on `1440x900` and `390x844`.

## Live Chain 44005 end-to-end session receipts (2026-12-08)

- `AgentSessionVault.createSession` (`$1.00/tx` cap): `0x2d1279a911bd3ddfa3009a2cd77d1223ce45b353f87277bc47f1171b523733f1` (Block `5196796`, `status: 0x1`)
- `AgentSessionVault.executeX402Payment` (`$0.50 tUSD8` restock): `0x178d9b6b2418115d091bcb2db1474503bd9103ad8b1f37342cd96ecac9cfd5ab` (Block `5197148`, `status: 0x1`)
- `eth_call` simulation (`$50.00 tUSD8` over-cap attack): `REVERT: ExceedsPerTxCap` (`0` gas, `0.00 tUSD8` moved, no broadcast tx)
- `AgentSessionVault.revokeSession` (Kill Switch): `0x33a60586d8f354bdd83271c1a625873f149479a435dee07ab164bee5d51b5d77` (Block `5198498`, `status: 0x1`)
- `LoanPool.deposit` (`1.00 tUSD8` Community LP): `0xfdc8a08387f936eea369cdab0e0e79c3b603e9243051a7775c8c54e2724773ea` (Block `5198644`, `status: 0x1`)

## Known open items & what was not tested

- **External security audit:** Not audited (hackathon MVP).
- **Primary user demand check:** Not run during the build window (documented in `docs/problem-evidence.md` and `LIMITS.md`).
- **Gate Q6 (Fresh-clone check & submission-day run):** Scheduled after Remotion demo video and final commit tag `v1.0-aevum-submission`.
