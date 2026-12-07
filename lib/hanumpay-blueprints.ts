export interface BlueprintDoc {
  id: string;
  filename: string;
  title: string;
  category: 'docs' | 'contracts';
  description: string;
  content: string;
}

export const HANUMPAY_BLUEPRINTS: BlueprintDoc[] = [
  {
    id: 'project-md',
    filename: 'docs/PROJECT.md',
    title: 'PROJECT.md - Vision & Problem Statement',
    category: 'docs',
    description: 'MSME working-capital gap, HTTP x402 agentic restock, and QDay alignment.',
    content: `# PROJECT.md - HanumPay

## One-sentence summary

Revenue-backed tUSD8 working capital and a contract-bounded HTTP x402 autonomous restock agent for Indonesian micro-merchants on QDay Aevum Testnet (Chain ID 44005).

## Why it matters

1. **MSME credit gap ($165B-$235B)**: Roughly 47% of Indonesian MSME credit demand is unmet and 65%-67% of micro-merchants operate informally without fixed collateral (World Bank/IFC, IMF/ADB, Bank Indonesia).
2. **Agentic payment safety (OWASP / Visa)**: Delegating wholesale restocking to an AI assistant with a raw private key risks indirect prompt injection, spoofed supplier addresses, and Denial of Wallet (DoW).

## End-to-end loop on QDay Aevum (Chain 44005)

1. **Gasless QR sales (SalesLedger.sol)**: Counter sales in tUSD8 settle via EIP-712 relayer signatures with 0 tQDAY merchant gas.
2. **Contract-bounded working capital (AIGuarantor.sol + LoanPool.sol)**: Unlocks up to 10% of trailing 30d sales ($500 tUSD8 cap, 5% flat fee, 0% late penalties, 10% auto-repay per future sale).
3. **Scoped HTTP x402 restocking (AgentSessionVault.sol)**: Merchants grant a scoped session key (per-tx cap, daily cap, expiry, ERC-8004 verified supplier, instant revokeSession kill switch). The Restock Agent negotiates HTTP 402 Payment Required invoices and settles tUSD8 on Chain 44005.`,
  },
  {
    id: 'architecture-md',
    filename: 'docs/ARCHITECTURE.md',
    title: 'ARCHITECTURE.md - 5-Contract & x402 Data Flow',
    category: 'docs',
    description: 'Contract dependency graph, HTTP x402 protocol flow, and hard invariants.',
    content: `# ARCHITECTURE.md - HanumPay System Architecture

## Deployed contracts on QDay Aevum (Chain ID 44005)

| Contract | Address | Block |
|----------|---------|-------|
| Official tUSD8 (6 decimals) | \`0x456569838f1d43009A91ebA4263147Afd7233483\` | Genesis / Kit |
| Official Aevum ERC-8004 Registry | \`0xF45E7f39Caba1d2055f613970575a7e7069636Be\` | Genesis / Kit |
| ERC8004Registry.sol | \`0x5533628fE8bFa8A6227C69cca8F7E96e578709c9\` | \`3310882\` |
| SalesLedger.sol | \`0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5\` | \`3310882\` |
| LoanPool.sol | \`0x5FcF8175bc41B584322Af65979013AbB6FecA6DB\` | \`3310882\` |
| AIGuarantor.sol | \`0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64\` | \`3310882\` |
| AgentSessionVault.sol | \`0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F\` | \`5083823\` |

## Real vs Simulator boundary

- **Live On-Chain Workspace (\`/app/*\`)**: Connects directly to QDay Aevum Chain \`44005\` RPC (\`https://rpc-test.qday.info\`), reading real contract state and executing real EIP-712 / MetaMask / x402 transactions.
- **2-Phone Sandbox Simulator (\`/stage\`)**: Self-contained interactive sandbox for instant zero-wallet testing.

## Deterministic Solidity invariants

| Invariant | Bound | Enforced in |
|-----------|-------|-------------|
| Session per-tx cap | \`amount <= s.maxPerTx\` | \`AgentSessionVault.sol\` |
| Session daily budget (DoW defense) | \`usedToday + amount <= s.dailyLimit\` | \`AgentSessionVault.sol\` |
| Session expiration & kill switch | \`block.timestamp <= s.expiresAt && !s.revoked\` | \`AgentSessionVault.sol\` |
| ERC-8004 supplier CoP | HanumPay CoP + Official Aevum \`0xF45E...36Be\` | \`AgentSessionVault.sol\` |
| x402 replay defense | \`!usedInvoices[invoiceId]\` | \`AgentSessionVault.sol\` |
| Max working capital | \`10%\` of 30d sales, max \`$500 tUSD8\`, \`5%\` flat fee | \`AIGuarantor.sol\` / \`LoanPool.sol\` |
| Max pool utilization | \`80%\` of TVL (\`20%\` idle buffer) | \`LoanPool.sol\` |`,
  },
  {
    id: 'proof-md',
    filename: 'PROOF.md',
    title: 'PROOF.md - Fuzz, Negative Control & Live Verifier',
    category: 'docs',
    description: '17/17 Foundry tests (2,000 fuzz runs), VulnerableSessionVault negative control, and 9/9 live verifier.',
    content: `# PROOF.md - Verification Summary

## 1. Foundry unit, fuzz, and negative-control suite

- Command: \`cd contracts && forge test -vv --fuzz-runs 1000\`
- Result: **17 passed, 0 failed, 0 skipped** (Solc \`0.8.24\`, \`evm_version = "shanghai"\`).
- Fuzz trials: **2,000 total fuzz runs** across \`testFuzz_T2_NeverExceedsPerTxCap\` and \`testFuzz_T3_CumulativeDailyBudgetNeverBreached\` with **0 unauthorized tUSD8 moved**.
- Negative control: \`VulnerableSessionVault\` proves an unchecked agent key allows a \`$50.00 tUSD8\` prompt-injection drain to an unverified attacker address.

## 2. Live 9-point verifier

- Command: \`bash scripts/verify.sh\`
- Verifies QDay Aevum Chain ID (\`0xabe5\`), live bytecode on \`tUSD8\`, Official Aevum ERC-8004, \`LoanPool\`, and \`AgentSessionVault\` (\`0x3b27...489F\`), mined QR sale receipt (\`0x98731de9...55c6\`), HTTP \`402\` challenge, malformed \`X-PAYMENT\` rejection, and deterministic prompt-injection revert.`,
  },
  {
    id: 'contracts-spec-md',
    filename: 'docs/CONTRACTS_SPEC.md',
    title: 'CONTRACTS_SPEC.md - Solidity & x402 API Spec',
    category: 'docs',
    description: 'ABI signatures, EIP-712 domains, HTTP 402 headers, and 6-decimal tUSD8 rules.',
    content: `# CONTRACTS_SPEC.md - HanumPay Interfaces

## Core Contract Functions

- \`AgentSessionVault.createSession(agent, allowedSupplier, maxPerTx, dailyLimit, durationSeconds, requireOfficialERC8004) -> sessionId\`
- \`AgentSessionVault.executeX402Payment(sessionId, supplier, supplierName, amount, invoiceId)\`
- \`AgentSessionVault.revokeSession(sessionId)\`
- \`ERC8004Registry.register(name, category, metadata)\` / \`resolve(name)\`
- \`SalesLedger.recordSale(shop, amountUSD8, customerId, deadline, signature)\`
- \`AIGuarantor.proposeLoan(shop) -> loanId\` / \`setAgentPaused(paused)\`
- \`LoanPool.acceptLoan(loanId, deadline, signature)\` / \`deposit(amount)\` / \`withdraw(shares)\`

## HTTP x402 Endpoints

- \`POST /api/x402/supplier/order\`: Returns \`HTTP 402 Payment Required\` challenge when called without \`X-PAYMENT\`; verifies mined Chain \`44005\` receipt when \`X-PAYMENT\` is supplied and returns \`HTTP 200 OK\`.
- \`POST /api/x402/agent/restock\`: Executes autonomous server-agent x402 settlement on Chain \`44005\` when \`AGENT_PRIVATE_KEY\` is configured, or runs deterministic guardrail checks.`,
  },
  {
    id: 'agent-session-vault-sol',
    filename: 'contracts/src/AgentSessionVault.sol',
    title: 'AgentSessionVault.sol - Scoped x402 Session Vault',
    category: 'contracts',
    description: 'Deployed at 0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F (Block 5083823). Enforces per-tx cap, daily cap, expiry, ERC-8004 CoP, replay defense, and instant revoke.',
    content: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Deployed on QDay Aevum Testnet (Chain 44005) at:
// 0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F (Block 5083823)
// Bridges HanumPay ERC8004Registry (0x5533...09c9) + Official Aevum ERC-8004 (0xF45E...36Be).
// Enforces 5 hard checks before tUSD8.transferFrom:
// 1. !s.revoked && msg.sender == s.agent
// 2. block.timestamp <= s.expiresAt
// 3. amount > 0 && amount <= s.maxPerTx
// 4. usedToday + amount <= s.dailyLimit && !usedInvoices[invoiceId]
// 5. _verifySupplierERC8004(supplier, supplierName, s.requireOfficialERC8004)
// Full source: contracts/src/AgentSessionVault.sol`,
  },
  {
    id: 'erc8004-sol',
    filename: 'contracts/src/ERC8004Registry.sol',
    title: 'ERC8004Registry.sol - Confirmation of Payee',
    category: 'contracts',
    description: 'Deployed at 0x5533628fE8bFa8A6227C69cca8F7E96e578709c9 (Block 3310882). On-chain directory for shops, agents, suppliers, and lenders.',
    content: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Deployed on QDay Aevum Testnet (Chain 44005) at:
// 0x5533628fE8bFa8A6227C69cca8F7E96e578709c9
// Full source: contracts/src/ERC8004Registry.sol`,
  },
  {
    id: 'sales-ledger-sol',
    filename: 'contracts/src/SalesLedger.sol',
    title: 'SalesLedger.sol - Gasless QR Sales Ledger',
    category: 'contracts',
    description: 'Deployed at 0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5 (Block 3310882). EIP-712 sales recording and 10% auto-repay hook.',
    content: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Deployed on QDay Aevum Testnet (Chain 44005) at:
// 0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5
// Full source: contracts/src/SalesLedger.sol`,
  },
  {
    id: 'ai-guarantor-sol',
    filename: 'contracts/src/AIGuarantor.sol',
    title: 'AIGuarantor.sol - Contract-Bounded AI Underwriter',
    category: 'contracts',
    description: 'Deployed at 0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64 (Block 3310882). Enforces $500 cap, 10 proposals/day, and merchant pause switch.',
    content: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Deployed on QDay Aevum Testnet (Chain 44005) at:
// 0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64
// Full source: contracts/src/AIGuarantor.sol`,
  },
  {
    id: 'loan-pool-sol',
    filename: 'contracts/src/LoanPool.sol',
    title: 'LoanPool.sol - Treasury, EIP-712 & Credit Passport',
    category: 'contracts',
    description: 'Deployed at 0x5FcF8175bc41B584322Af65979013AbB6FecA6DB (Block 3310882). Manages tUSD8 liquidity, 80% exposure cap, and 5% flat fee.',
    content: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Deployed on QDay Aevum Testnet (Chain 44005) at:
// 0x5FcF8175bc41B584322Af65979013AbB6FecA6DB
// Full source: contracts/src/LoanPool.sol`,
  },
  {
    id: 'foundry-tests-sol',
    filename: 'contracts/test/AgentSessionVault.t.sol',
    title: 'AgentSessionVault.t.sol & HanumPay.t.sol - 17/17 Foundry Suite',
    category: 'contracts',
    description: '17/17 unit, fuzz (2,000 runs), and negative-control tests across all 5 contracts.',
    content: `// Run from /contracts:
// forge test -vv --fuzz-runs 1000
//
// HanumPay.t.sol (7/7 passed):
// - testCannotProposeWithFewerThan5Customers
// - testEndToEndGaslessSaleAndAIProposal
// - testMerchantCanPauseAndResumeAgentAccess
// - testAcceptLoanAutoRepayAndCooldown
// - testPoolMaxExposure80PercentCap
// - testLoanPrincipalHardCappedAt500
// - testERC8004ConfirmationOfPayeeAndRevoke
//
// AgentSessionVault.t.sol (10/10 passed, 2,000 fuzz runs):
// - test_T1_ValidX402PaymentSucceeds
// - test_T2_RevertWhenExceedsPerTxCap + testFuzz_T2_NeverExceedsPerTxCap (1,000 runs)
// - test_T3_RevertOnDailyLimitDenialOfWalletAndResetNextDay + testFuzz_T3 (1,000 runs)
// - test_T4_RevertWhenSessionExpired
// - test_T5_RevertOnSpoofedSupplierAndSupportOfficialERC8004
// - test_T6_MerchantInstantRevokeKillSwitch
// - test_T7_RevertOnDuplicateX402InvoiceReplay
// - test_NegativeControl_VulnerableVaultAllowsPromptInjectionDrain`,
  },
];

export const HACKATHON_ROADMAP = [
  {
    phase: 'Stage 1 · Foundation',
    dates: 'Nov 16 - Nov 18',
    focus: 'Foundry shanghai setup, QDay Aevum Testnet faucets, ERC-8004 schema & architecture.',
    tasks: [
      'Configure Foundry with evm_version = "shanghai" & QDay RPC (Chain ID 44005)',
      'Claim tQDAY and tUSD8 test tokens from faucet.qday.info',
      'Finalize HanumPay specs and ERC-8004 Confirmation of Payee schema',
    ],
  },
  {
    phase: 'Stage 2 · Core Credit Contracts',
    dates: 'Nov 19 - Nov 24',
    focus: 'Write, test, and deploy the 4 core working-capital contracts at Block 3310882.',
    tasks: [
      'Implement & test ERC8004Registry.sol and SalesLedger.sol (EIP-712 + keccak256)',
      'Implement & test LoanPool.sol (80% cap, LP shares) and AIGuarantor.sol',
      'Deploy to Chain 44005 (Block 3310882) and verify live QR sale + LP deposit receipts',
    ],
  },
  {
    phase: 'Stage 3 · Multi-Role Workspace & Cashier',
    dates: 'Nov 25 - Dec 2',
    focus: 'Build 4-role Figma workspace (Owner, Kasir, Supplier, LP) & isolated /stage simulator.',
    tasks: [
      'Connect /app/* strictly to live QDay Chain 44005 RPC & MetaMask EOA EIP-3085',
      'Build distraction-free /kasir Rupiah POS and /app/staff role permission matrix',
      'Isolate zero-wallet sandbox scenarios inside /stage 2-Phone Simulator',
    ],
  },
  {
    phase: 'Stage 4 · x402 Restock & Session Vault',
    dates: 'Dec 3 - Dec 7',
    focus: 'Deploy AgentSessionVault.sol (Block 5083823) + HTTP 402 wholesale supplier protocol.',
    tasks: [
      'Deploy AgentSessionVault.sol (0x3b27...489F) bridging Official Aevum ERC-8004 (0xF45E...36Be)',
      'Ship POST /api/x402/supplier/order (HTTP 402 -> Chain 44005 receipt check -> 200 OK)',
      'Pass 17/17 Foundry tests (2,000 fuzz runs + negative control) and 9/9 live verify.sh',
    ],
  },
  {
    phase: 'Stage 5 · Auditor Docs, Demo Video & Submit',
    dates: 'Dec 8 - Dec 11',
    focus: 'Auditor Suite docs, GitBook sync, Remotion demo video & DoraHacks submission.',
    tasks: [
      'Publish PROOF.md, LIMITS.md, THREAT_MODEL.md, AI_USAGE.md, and GitHub Actions CI',
      'Render 1080p Remotion walkthrough combining motion graphics + live QDay Chain 44005 flow',
      'Submit to dorahacks.io/hackathon/qday ahead of Dec 11, 15:00 WIB (16:00 HKT)',
    ],
  },
];
