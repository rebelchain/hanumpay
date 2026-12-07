# AI usage disclosure

This project was developed during the Aevum Builder Challenge #1 window (16 Nov to 11 Dec 2026) with AI-assisted engineering tools under human direction and verification.

## Where AI was used during development
- **Architecture and research synthesis:** Assisting with market evidence synthesis, prior-art comparison, and documentation structure (all public institutional sources cited in `docs/problem-evidence.md`).
- **Code and test drafting:** Drafting `AgentSessionVault.sol`, Foundry fuzz and negative-control tests (`AgentSessionVault.t.sol`), HTTP `x402` Next.js API routes, the `/app/restock` console UI, hygiene/verifier scripts, and documentation.
- **Verification rule:** Every test, production build, hygiene check, and browser E2E step was executed locally and verified from real command outputs before claiming completion.

## Where AI runs inside the product
- **Gemini underwriting and red-team (`/api/agent/audit`, `/api/agent/red-team`):** Generates plain-language merchant underwriting summaries and adversarial test prompts.
- **Strict safety boundary ("AI drafts, deterministic code decides"):** No AI model holds custody of merchant private keys or can override Solidity caps in `AgentSessionVault.sol`, `AIGuarantor.sol`, or `LoanPool.sol`. If the Gemini API is unavailable, the application degrades cleanly to deterministic contract rules.
