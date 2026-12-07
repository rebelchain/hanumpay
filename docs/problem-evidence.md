# Problem evidence and market context

This document summarizes the public institutional research and security frameworks informing HanumPay's design on QDay Aevum Testnet (Chain ID `44005`).

## 1. Indonesian MSME working-capital gap

- **Financing gap scale:** Institutional assessments from the World Bank / IFC place Indonesia's micro, small, and medium enterprise (MSME) financing gap between **$165 billion and $235 billion**, with roughly **47%** of credit demand remaining unmet by formal lenders (Sources: [World Bank](https://worldbank.org), [IMF / ADB / EY datasets](https://imf.org), retrieved 2026-12-07).
- **Informality and collateral barrier:** Approximately **65% to 67%** of Indonesian MSMEs operate in the informal sector without audited financial statements or fixed land/building collateral required by traditional banks (Sources: [IMF](https://imf.org), [Bank Indonesia](https://bi.go.id), retrieved 2026-12-07).
- **Design implication:** HanumPay uses verifiable, gasless on-chain QR counter sales (`SalesLedger.sol`) to underwrite short-term inventory working capital (`<= 10%` of 30-day revenue, `$500` max, `5%` flat fee, `0%` late penalties) instead of requiring physical or overcollateralized crypto assets.

## 2. Agentic payment security (prompt injection and Denial of Wallet)

- **Indirect prompt injection and tool abuse:** OWASP identifies indirect prompt injection (malicious instructions embedded in external invoices or web responses) and Denial of Wallet (high-frequency micro-transaction loops draining linked accounts) as primary risks in autonomous agentic commerce (Source: [OWASP](https://owasp.org), retrieved 2026-12-07).
- **Industry mandate for scoped credentials:** Major payment networks including Visa (*Trusted Agent Protocol*) and Stripe mandate that autonomous agents operate strictly with restricted, scoped payment tokens carrying hard per-transaction caps, velocity limits, merchant allowlists, and human revocation controls rather than raw account credentials (Sources: [Visa](https://visa.com), [Patronus](https://patronusec.com), retrieved 2026-12-07).
- **Design implication:** `AgentSessionVault.sol` (deployed at `0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F`, Block `5083823`) enforces all five guardrails deterministically on-chain (per-tx cap, rolling daily budget, session expiry, ERC-8004 Confirmation of Payee, and instant merchant `revokeSession()` Kill Switch) plus x402 invoice replay protection.

## 3. Research transparency

Primary field interviews with Indonesian micro-merchants were not conducted during the hackathon build window; problem sizing relies on the secondary institutional datasets cited above.
