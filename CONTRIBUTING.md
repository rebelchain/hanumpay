# Contributing to HanumPay

Contributions are welcome. Please follow these guidelines:

1. Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `ci:`, `chore:`, `refactor:`).
2. Never commit `.env`, `.env.local`, private keys, mnemonics, or local agent config files (`CLAUDE.md`, `AGENTS.md`, `metadata.json`).
3. Run all verification checks before opening a pull request:
   - `cd contracts && forge test -vv --fuzz-runs 1000`
   - `node scripts/check-hygiene.mjs`
   - `npm run build`
