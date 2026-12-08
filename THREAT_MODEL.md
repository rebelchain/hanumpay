# Threat model

## Assets protected

- Merchant `tUSD8` working capital held in the merchant wallet and approved to `AgentSessionVault.sol`.
- Community LP `tUSD8` liquidity held inside `LoanPool.sol`.
- Supplier payee integrity resolved through `ERC8004Registry.sol` and QDay's official ERC-8004 Identity Registry (`0xF45E7f39Caba1d2055f613970575a7e7069636Be`).

## Trust boundaries

- **Untrusted:** LLM outputs (Gemini), external supplier HTTP responses, invoice strings, user prompts, and browser client requests.
- **Trusted (deterministic):** On-chain Solidity state and checks in `AgentSessionVault.sol`, `AIGuarantor.sol`, `LoanPool.sol`, `SalesLedger.sol`, and `ERC8004Registry.sol`.

## Threat matrix and deterministic mitigations

| Threat                            | Attack vector                                                                | Deterministic mitigation                                                                                                                              | Code / test reference                                                                |
| --------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Indirect prompt injection         | Poisoned supplier invoice instructs AI agent to pay `$50` instead of `$0.50` | `AgentSessionVault.executeX402Payment` reverts `ExceedsPerTxCap` before `transferFrom`                                                                | `AgentSessionVault.sol` / `testFuzz_T2_NeverExceedsPerTxCap`                         |
| Denial of Wallet (DoW)            | Attacker triggers rapid loop of small invoices to drain merchant balance     | Per-day rolling accumulator `_dailySpent[sessionId][dayKey]` reverts `ExceedsDailyLimit`                                                              | `AgentSessionVault.sol` / `testFuzz_T3_CumulativeDailyBudgetNeverBreached`           |
| Address spoofing / payee hijack   | Attacker substitutes their own wallet for `sembako-jaya.qday`                | `_verifySupplierERC8004` + pinned `allowedSupplier` revert `SupplierNotVerified` / `SupplierNotAllowed`                                               | `AgentSessionVault.sol` / `test_T5_RevertOnSpoofedSupplierAndSupportOfficialERC8004` |
| Compromised agent session key     | Leaked agent key used after task ends or after merchant notices anomaly      | Hard `expiresAt` timestamp + instant merchant `revokeSession()` kill switch                                                                           | `AgentSessionVault.sol` / `test_T4` & `test_T6`                                      |
| x402 invoice replay               | Attacker replays a valid `invoiceId` to double-charge merchant               | `usedInvoices[invoiceId]` marked before `transferFrom` (CEI pattern); reverts `InvoiceAlreadyPaid`                                                    | `AgentSessionVault.sol` / `test_T7_RevertOnDuplicateX402InvoiceReplay`               |
| Forged `X-PAYMENT` HTTP header    | Caller sends fake tx hash to `/api/x402/supplier/order`                      | Live mode verifies `eth_getTransactionReceipt` (`status === 'success'`) on Chain `44005`; returns HTTP `402` on failure                               | `app/api/x402/supplier/order/route.ts` / `scripts/verify.sh`                         |
| Sybil / wash-trading loan farming | Fake merchant generates self-sales to drain `LoanPool`                       | `SalesLedger.sol` + `AIGuarantor.sol` require `>= 30 days` history, `>= 5` unique buyers, `10%` revenue cap (`$500` max), and `80%` pool exposure cap | `AIGuarantor.sol` / `HanumPay.t.sol`                                                 |

## Residual risks

- **Compromised main wallet:** If a merchant's own main wallet private key is compromised, the attacker can create or revoke sessions directly.
- **Unaudited contracts:** Smart contracts have not undergone an external third-party security audit.
- **Off-platform payment diversion (default risk):** After receiving a loan, a merchant could stop routing sales through HanumPay QR to avoid the 10% automatic repayment. On-chain exposure is strictly bounded per merchant (`10%` of 30d revenue, `$500` cap, `80%` pool utilization cap), while full deterrence requires mainnet KYC, distributor-anchored whitelisting, and routing loan disbursement exclusively into ERC-8004 supplier restocks.
