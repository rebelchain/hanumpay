'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  Wallet,
  XCircle,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import {
  DocHeading,
  extractMarkdownHeadings,
  GitBookCodeBlock,
  GitBookMarkdownRenderer,
} from '@/components/docs/GitBookView';
import { HANUMPAY_BLUEPRINTS, HACKATHON_ROADMAP } from '@/lib/hanumpay-blueprints';
import { useHanumPay } from '@/lib/hanumpay-store';
import {
  DEPLOYED_CONTRACTS,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  QDAY_CHAIN_ID_HEX,
  QDAY_EVM_VERSION,
  QDAY_EXPLORER_URL,
  QDAY_FAUCET_URL,
  QDAY_RPC_URL,
  shortenAddress,
  TUSD8_CONTRACT,
} from '@/lib/qday-constants';

const FOUNDRY_COMMANDS = `# 1. Run all 17 Foundry unit, fuzz (2,000 runs) & negative-control tests
cd contracts
forge test -vv --fuzz-runs 1000

# 2. Deploy core working-capital contracts + AgentSessionVault to QDay Aevum (Chain 44005)
export DEPLOYER_PRIVATE_KEY=0xYOUR_DEPLOYER_KEY
export AGENT_WALLET_ADDRESS=0xYOUR_AGENT_PUBLIC_ADDRESS
forge script script/Deploy.s.sol --rpc-url https://rpc-test.qday.info --broadcast --legacy
forge script script/DeploySessionVault.s.sol --rpc-url https://rpc-test.qday.info --broadcast --legacy

# 3. Run 9-point live Chain 44005 + HTTP x402 verifier & hygiene guard from repo root
cd ..
bash scripts/verify.sh
node scripts/check-hygiene.mjs`;

type DocPageId =
  | 'readiness'
  | 'limits'
  | 'deployments'
  | 'roadmap'
  | (typeof HANUMPAY_BLUEPRINTS)[number]['id'];

interface GitBookNavEntry {
  id: DocPageId;
  group: 'Getting Started' | 'Protocol Blueprints' | 'Smart Contracts';
  label: string;
  subtitle: string;
  kind: 'interactive' | 'markdown' | 'code';
}

const GUIDE_PAGES: GitBookNavEntry[] = [
  {
    id: 'readiness',
    group: 'Getting Started',
    label: 'Aevum Readiness & Setup',
    subtitle: 'Wallet, network, tQDAY/tUSD8 checks & QDay gotchas',
    kind: 'interactive',
  },
  {
    id: 'limits',
    group: 'Getting Started',
    label: 'Honest Limits & Roadmap',
    subtitle: 'What is live on Testnet today vs. real QRIS gateway production',
    kind: 'interactive',
  },
  {
    id: 'deployments',
    group: 'Getting Started',
    label: 'QDay Contracts & CLI',
    subtitle: 'All 5 deployed Chain 44005 addresses & Foundry/verify CLI',
    kind: 'interactive',
  },
  {
    id: 'roadmap',
    group: 'Getting Started',
    label: '25-Day Execution Plan',
    subtitle: 'Milestones from Stage 1 to DoraHacks submission',
    kind: 'interactive',
  },
  ...HANUMPAY_BLUEPRINTS.map((bp) => ({
    id: bp.id as DocPageId,
    group: (bp.category === 'docs' ? 'Protocol Blueprints' : 'Smart Contracts') as
      | 'Protocol Blueprints'
      | 'Smart Contracts',
    label: bp.filename.split('/').pop() || bp.title,
    subtitle: bp.description,
    kind: (bp.category === 'docs' ? 'markdown' : 'code') as 'markdown' | 'code',
  })),
];

const DEPLOYED_TABLE = [
  {
    name: 'AgentSessionVault.sol',
    role: 'Scoped x402 Session Keys, Daily Caps, ERC-8004 Bridge & Kill Switch (Block 5083823)',
    address:
      DEPLOYED_CONTRACTS.agentSessionVault || '0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F',
  },
  {
    name: 'ERC8004Registry.sol',
    role: 'Confirmation of Payee & Credit Passport Registry (Block 3310882)',
    address: DEPLOYED_CONTRACTS.erc8004 || '0x5533628fE8bFa8A6227C69cca8F7E96e578709c9',
  },
  {
    name: 'SalesLedger.sol',
    role: 'Gasless EIP-712 QR Sales & 30d Sybil Filter (Block 3310882)',
    address: DEPLOYED_CONTRACTS.salesLedger || '0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5',
  },
  {
    name: 'LoanPool.sol',
    role: 'tUSD8 Community Pool, 80% Cap & 10% Auto-Repay (Block 3310882)',
    address: DEPLOYED_CONTRACTS.loanPool || '0x5FcF8175bc41B584322Af65979013AbB6FecA6DB',
  },
  {
    name: 'AIGuarantor.sol',
    role: 'Contract-Bounded AI Proposal Agent ($500 / 10-day Cap, Block 3310882)',
    address: DEPLOYED_CONTRACTS.aiGuarantor || '0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64',
  },
  {
    name: 'Official Aevum ERC-8004',
    role: 'QDay Native Agent & Supplier Identity Registry',
    address: OFFICIAL_AEVUM_ERC8004_ADDRESS,
  },
];

export default function DocsAndContractsPage() {
  const { wallet, connectQDayWallet, refreshWalletBalances } = useHanumPay();
  const [selectedId, setSelectedId] = useState<DocPageId>('readiness');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyContent(id: string, text: string) {
    await navigator.clipboard?.writeText(text).catch(() => null);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const allDeployed = Boolean(
    DEPLOYED_CONTRACTS.erc8004 &&
      DEPLOYED_CONTRACTS.salesLedger &&
      DEPLOYED_CONTRACTS.loanPool &&
      DEPLOYED_CONTRACTS.aiGuarantor &&
      DEPLOYED_CONTRACTS.agentSessionVault
  );

  const isCorrectNetwork = wallet.connected && wallet.chainId === QDAY_CHAIN_ID;
  const hasGasBalance = wallet.connected && parseFloat(wallet.tqdayBalance) > 0;
  const hasTusd8Balance = wallet.connected && parseFloat(wallet.tusd8Balance.replace(/,/g, '')) > 0;

  const readinessItems = [
    {
      id: 'wallet',
      title: '1. Wallet connected',
      detail: 'Connect MetaMask, Rabby, or any browser EVM wallet using the top-right button.',
      status: wallet.connected ? ('pass' as const) : ('fail' as const),
      valueLabel: wallet.connected && wallet.address ? shortenAddress(wallet.address) : 'not connected',
    },
    {
      id: 'network',
      title: '2. Network',
      detail: `Requires QDay Aevum Testnet (Chain ID ${QDAY_CHAIN_ID} / ${QDAY_CHAIN_ID_HEX}).`,
      status: !wallet.connected
        ? ('idle' as const)
        : isCorrectNetwork
          ? ('pass' as const)
          : ('fail' as const),
      valueLabel: !wallet.connected
        ? '—'
        : isCorrectNetwork
          ? 'QDay Aevum (44005)'
          : `Wrong chain (${wallet.chainId ?? '?'})`,
    },
    {
      id: 'tqday',
      title: '3. Gas (tQDAY)',
      detail: 'Pays for direct transactions. Gasless EIP-712 checkout does not require tQDAY.',
      status: !wallet.connected
        ? ('idle' as const)
        : hasGasBalance
          ? ('pass' as const)
          : ('fail' as const),
      valueLabel: wallet.connected ? `${wallet.tqdayBalance} tQDAY` : '—',
    },
    {
      id: 'tusd8',
      title: '4. tUSD8 balance',
      detail: 'Stablecoin used for QR checkout and MSME working capital (6 decimals).',
      status: !wallet.connected
        ? ('idle' as const)
        : hasTusd8Balance
          ? ('pass' as const)
          : ('fail' as const),
      valueLabel: wallet.connected ? `${wallet.tusd8Balance} tUSD8` : '—',
    },
    {
      id: 'contracts',
      title: '5. HanumPay contracts (5/5)',
      detail: allDeployed
        ? 'All five contracts (including AgentSessionVault at Block 5083823) deployed and live on QDay Aevum Testnet.'
        : 'Contract addresses are missing. Configure NEXT_PUBLIC_* env vars or test in /stage.',
      status: allDeployed ? ('pass' as const) : ('idle' as const),
      valueLabel: allDeployed
        ? shortenAddress(DEPLOYED_CONTRACTS.agentSessionVault)
        : 'Not Configured',
    },
  ];

  const readyCount = readinessItems.filter((item) => item.status === 'pass').length;
  const remainingCount = readinessItems.length - readyCount;

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GUIDE_PAGES;
    return GUIDE_PAGES.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const currentIdx = GUIDE_PAGES.findIndex((p) => p.id === selectedId);
  const currentEntry = GUIDE_PAGES[currentIdx] ?? GUIDE_PAGES[0];
  const prevEntry = currentIdx > 0 ? GUIDE_PAGES[currentIdx - 1] : null;
  const nextEntry = currentIdx < GUIDE_PAGES.length - 1 ? GUIDE_PAGES[currentIdx + 1] : null;

  const activeBlueprint = HANUMPAY_BLUEPRINTS.find((b) => b.id === selectedId) ?? null;

  const outlineHeadings: DocHeading[] = useMemo(() => {
    if (selectedId === 'readiness') {
      return [
        { id: 'wallet-status', text: 'Wallet & Relayer Status', level: 2 },
        { id: 'readiness-check', text: 'Aevum Readiness Check (5/5)', level: 2 },
        { id: 'gotchas', text: 'Known Gotchas & Wallet SDK', level: 2 },
      ];
    }
    if (selectedId === 'limits') {
      return [
        { id: 'qris-money-flow', text: 'How QRIS Money Moves', level: 2 },
        { id: 'honest-testnet-limits', text: 'Honest Testnet Limits', level: 2 },
        { id: 'product-roadmap', text: 'Production Roadmap (v1 → v4)', level: 2 },
      ];
    }
    if (selectedId === 'deployments') {
      return [
        { id: 'deployed-addresses', text: 'Deployed Addresses (44005)', level: 2 },
        { id: 'foundry-cli', text: 'Foundry Quickstart CLI', level: 2 },
      ];
    }
    if (selectedId === 'roadmap') {
      return [
        { id: 'execution-stages', text: '5 Hackathon Stages', level: 2 },
      ];
    }
    if (activeBlueprint && activeBlueprint.category === 'docs') {
      return extractMarkdownHeadings(activeBlueprint.content);
    }
    return [{ id: 'source-code', text: activeBlueprint?.filename ?? 'Source Code', level: 2 }];
  }, [activeBlueprint, selectedId]);

  const groups: Array<'Getting Started' | 'Protocol Blueprints' | 'Smart Contracts'> = [
    'Getting Started',
    'Protocol Blueprints',
    'Smart Contracts',
  ];

  return (
    <AppShell
      group="Tools & Guides"
      title="Guides & Tech"
      headlineLead="Clear answers,"
      headlineAccent="open proof."
      subtitle="Check your wallet setup readiness, explore step-by-step guides, or inspect the underlying smart contracts."
    >
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left GitBook Table of Contents Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border border-[#E2E7E4] rounded-2xl p-4 space-y-4 lg:sticky lg:top-20">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#636966] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search docs..."
              aria-label="Search GitBook documentation"
              className="w-full pl-8 pr-3 py-2 text-xs bg-[#F5F7F5] border border-[#E2E7E4] rounded-xl text-[#151619] placeholder:text-[#636966] focus:outline-none focus:ring-2 focus:ring-[#151619]"
            />
          </div>

          <nav aria-label="Documentation chapters" className="space-y-4 max-h-[65vh] overflow-y-auto pr-0.5">
            {groups.map((grp) => {
              const entries = filteredPages.filter((p) => p.group === grp);
              if (entries.length === 0) return null;
              return (
                <div key={grp} className="space-y-1">
                  <p className="px-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#636966]">
                    {grp}
                  </p>
                  {entries.map((entry) => {
                    const active = entry.id === selectedId;
                    const Icon =
                      entry.kind === 'code'
                        ? Code2
                        : entry.kind === 'markdown'
                          ? FileText
                          : BookOpen;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E8FAF0] text-[#151619] font-semibold ring-1 ring-[#9FE8C3]'
                            : 'text-[#5C6260] hover:bg-[#F5F7F5] hover:text-[#151619]'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-[#15803D]' : 'text-[#636966]'
                          }`}
                        />
                        <span className="truncate">{entry.label}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Center GitBook Reading Canvas */}
        <article className="flex-1 min-w-0 w-full bg-white border border-[#E2E7E4] rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Chapter Breadcrumb & Header */}
          <div className="border-b border-[#E2E7E4] pb-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#636966]">
                <span>Docs</span>
                <span>/</span>
                <span>{currentEntry.group}</span>
                <span>/</span>
                <span className="text-[#15803D] font-semibold">{currentEntry.label}</span>
              </div>
              {activeBlueprint && (
                <button
                  type="button"
                  onClick={() => copyContent(activeBlueprint.id, activeBlueprint.content)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#151619] bg-[#F5F7F5] hover:bg-[#E8FAF0] border border-[#E2E7E4] rounded-lg cursor-pointer"
                >
                  {copiedId === activeBlueprint.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#5C6260]" />
                      <span>Copy Raw</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#151619]">
              {activeBlueprint ? activeBlueprint.title : currentEntry.label}
            </h2>
            <p className="text-sm text-[#5C6260]">{currentEntry.subtitle}</p>
          </div>

          {/* Interactive Page 1: Aevum Readiness & Setup */}
          {selectedId === 'readiness' && (
            <div className="space-y-8">
              <section id="wallet-status" className="scroll-mt-20 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#151619]">
                      Wallet &amp; Relayer Status
                    </h3>
                    <p className="text-xs text-[#5C6260] mt-0.5 font-mono">
                      Chain {QDAY_CHAIN_ID} ({QDAY_CHAIN_ID_HEX}) · {QDAY_RPC_URL} · EVM{' '}
                      {QDAY_EVM_VERSION}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={QDAY_FAUCET_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#151619] border border-[#E2E7E4] bg-[#F5F7F5] rounded-xl hover:bg-[#E8FAF0] min-h-[38px]"
                    >
                      <span>Claim Faucet (1 tQDAY / 5 tUSD8)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {wallet.connected ? (
                      <button
                        type="button"
                        onClick={refreshWalletBalances}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#151619] rounded-xl hover:bg-[#24282D] min-h-[38px] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh Balances</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={connectQDayWallet}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#151619] rounded-xl hover:bg-[#24282D] min-h-[38px] cursor-pointer"
                      >
                        <Wallet className="w-3.5 h-3.5 text-[#9FE8C3]" />
                        <span>Connect QDay Testnet</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                  <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4]">
                    <p className="text-xs text-[#636966]">tUSD8 (6 decimals)</p>
                    <p className="font-mono text-xs text-[#151619] break-all mt-1">
                      {TUSD8_CONTRACT.address}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4]">
                    <p className="text-xs text-[#636966]">tQDAY Balance</p>
                    <p className="font-mono tabular-nums text-base font-semibold text-[#151619] mt-1">
                      {wallet.connected ? wallet.tqdayBalance : 'Not connected'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4]">
                    <p className="text-xs text-[#636966]">tUSD8 Balance</p>
                    <p className="font-mono tabular-nums text-base font-semibold text-[#15803D] mt-1">
                      {wallet.connected ? wallet.tusd8Balance : 'Not connected'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#E8FAF0] border border-[#9FE8C3]">
                    <p className="text-xs text-[#15803D] font-medium">Contract Mode</p>
                    <p className="font-mono text-xs font-semibold text-[#151619] mt-1">
                      {allDeployed ? '5 Contracts Live (44005)' : 'Contracts Not Configured'}
                    </p>
                  </div>
                </div>
              </section>

              <section id="readiness-check" className="scroll-mt-20 space-y-4">
                <div className="flex items-center justify-between gap-4 border-b border-[#E2E7E4] pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#151619]">
                      5-Step Aevum Readiness Check
                    </h3>
                    <p className="text-xs text-[#5C6260]">
                      Verifies browser wallet, Chain 44005, gas/stablecoin balances, and contracts.
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono tabular-nums text-xl font-semibold text-[#151619]">
                      {readyCount} <span className="text-sm font-normal text-[#636966]">/ 5</span>
                    </p>
                    <p
                      className={`text-[11px] font-semibold ${
                        remainingCount === 0 ? 'text-[#15803D]' : 'text-[#B45309]'
                      }`}
                    >
                      {remainingCount === 0 ? 'Fully ready!' : `${remainingCount} items to verify`}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {readinessItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4]"
                    >
                      <div className="flex items-start gap-2.5">
                        {item.status === 'pass' ? (
                          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                        ) : item.status === 'fail' ? (
                          <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#636966]/40 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="text-xs font-semibold text-[#151619]">{item.title}</p>
                          <p className="text-xs text-[#5C6260] mt-0.5 leading-relaxed">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[11px] shrink-0 text-right ${
                          item.status === 'pass'
                            ? 'text-[#15803D] font-semibold'
                            : item.status === 'fail'
                              ? 'text-[#DC2626] font-semibold'
                              : 'text-[#636966]'
                        }`}
                      >
                        {item.valueLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section id="gotchas" className="scroll-mt-20 space-y-4">
                <div className="p-4 rounded-xl bg-[#E8FAF0] border border-[#9FE8C3] space-y-2">
                  <div className="flex items-center gap-2 text-[#15803D]">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <h3 className="text-sm font-semibold text-[#151619]">
                      Wallet Integration: Active EOA vs Q1 2027 SDK
                    </h3>
                  </div>
                  <p className="text-xs text-[#5C6260] leading-relaxed">
                    Official <code className="font-mono text-[#151619]">@qday-io/sdk</code> and{' '}
                    <code className="font-mono text-[#151619]">@qday-io/cli</code> packages launch in{' '}
                    <strong className="text-[#151619]">Q1 2027</strong>. HanumPay uses the active
                    path today: standard <strong className="text-[#151619]">EOA wallets</strong>{' '}
                    (MetaMask/Rabby via <code className="font-mono">window.ethereum</code> + EIP-3085{' '}
                    <code className="font-mono">{QDAY_CHAIN_ID_HEX}</code>) paired with{' '}
                    <strong className="text-[#151619]">gasless EIP-712</strong> relayers.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-2.5">
                  <div className="flex items-center gap-2 text-[#B45309]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <h3 className="text-sm font-semibold text-[#151619]">
                      Known Gotchas on QDay Aevum
                    </h3>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#5C6260] leading-relaxed list-disc pl-4 marker:text-[#15803D]">
                    <li>
                      <strong className="text-[#151619]">EVM {QDAY_EVM_VERSION}:</strong>{' '}
                      <code className="font-mono">contracts/foundry.toml</code> locks{' '}
                      <code className="font-mono">evm_version = &quot;shanghai&quot;</code> to prevent{' '}
                      <code className="font-mono">MCOPY</code> opcodes.
                    </li>
                    <li>
                      <strong className="text-[#151619]">HTTPS Polling Only:</strong> Poll{' '}
                      <code className="font-mono">{QDAY_RPC_URL}</code> over HTTPS; no{' '}
                      <code className="font-mono">wss://</code> endpoints exist on Aevum Testnet.
                    </li>
                    <li>
                      <strong className="text-[#151619]">eth_getLogs 1,000-block limit:</strong>{' '}
                      Always query events via <code className="font-mono">getLogsChunked</code> in{' '}
                      <code className="font-mono">lib/qday.ts</code>.
                    </li>
                  </ul>
                </div>
              </section>
            </div>
          )}

          {/* Interactive Page 1b: Honest Limits & Production Roadmap */}
          {selectedId === 'limits' && (
            <div className="space-y-8">
              <section id="qris-money-flow" className="scroll-mt-20 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-[#151619]">
                    How Customer Rupiah QRIS Payments Work with On-Chain Loans
                  </h3>
                  <p className="text-xs text-[#5C6260] mt-1 leading-relaxed">
                    Buyers pay in ordinary Indonesian Rupiah (<code className="font-mono">Rp</code>) via any QRIS e-wallet or bank
                    app—they never touch MetaMask or pay crypto gas fees.
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-1.5">
                    <p className="text-xs font-semibold text-[#15803D]">1. Customer Pays IDR</p>
                    <p className="text-xs text-[#5C6260] leading-relaxed">
                      Customer scans QR at <code className="font-mono text-[#151619]">/kasir</code>{' '}
                      using GoPay, Dana, OVO, or bank app in Rupiah. Zero blockchain steps for buyers.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-1.5">
                    <p className="text-xs font-semibold text-[#15803D]">2. Gateway Settled + Relayed</p>
                    <p className="text-xs text-[#5C6260] leading-relaxed">
                      The testnet relayer simulates gateway settlement by transferring{' '}
                      <code className="font-mono">tUSD8</code> to the shop wallet and paying all{' '}
                      <code className="font-mono">tQDAY</code> gas.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#E8FAF0] border border-[#9FE8C3] space-y-1.5">
                    <p className="text-xs font-semibold text-[#15803D]">3. 90% Shop / 10% Pool</p>
                    <p className="text-xs text-[#151619] leading-relaxed">
                      If a loan is active, <code className="font-mono">LoanPool</code> pulls{' '}
                      <strong>10%</strong> automatically and <strong>90%</strong> stays in the shop
                      wallet (<strong>100%</strong> if no loan).
                    </p>
                  </div>
                </div>
              </section>

              <section id="honest-testnet-limits" className="scroll-mt-20 space-y-4">
                <div className="border-b border-[#E2E7E4] pb-3">
                  <h3 className="text-base font-semibold text-[#151619]">
                    Honest Limits (QDay Aevum Testnet MVP)
                  </h3>
                  <p className="text-xs text-[#5C6260] mt-0.5">
                    Clear engineering boundaries between what runs live on-chain today and what is
                    simulated for testnet evaluation.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-1">
                    <p className="text-xs font-semibold text-[#151619]">
                      1. Testnet Uses tUSD8 Today (IDRX Migration for Indonesia Compliance)
                    </p>
                    <p className="text-xs text-[#5C6260] leading-relaxed">
                      Under Indonesian payment regulations, domestic commerce must settle in
                      Rupiah (<code className="font-mono">IDR</code>), not USD. Because QDay
                      Aevum Testnet currently provides <code className="font-mono">tUSD8</code> in
                      its starter kit and faucet (with no native <code className="font-mono">IDRX</code>{' '}
                      deployed yet), this MVP settles in <code className="font-mono">tUSD8</code>{' '}
                      while displaying <code className="font-mono">Rp</code> amounts. The smart
                      contracts accept an ERC-20 constructor token, making migration to{' '}
                      <strong className="text-[#151619]">IDRX</strong> straightforward in v2.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-1">
                    <p className="text-xs font-semibold text-[#151619]">
                      2. QRIS Fiat Gateway Is Simulated by the Relayer
                    </p>
                    <p className="text-xs text-[#5C6260] leading-relaxed">
                      Live BI-SNAP / Xendit / Midtrans QRIS webhooks and licensed IDR bank
                      settlement rails are not connected on Testnet. Instead,{' '}
                      <code className="font-mono text-[#151619]">/api/relay/record-sale</code> checks
                      the relayer&apos;s <code className="font-mono">tUSD8</code> reserve and
                      transfers 100% <code className="font-mono">tUSD8</code> to the merchant before
                      recording the sale, falling back safely if reserves are empty.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-1">
                    <p className="text-xs font-semibold text-[#151619]">
                      3. One-Time Onboarding Needs Test Gas (Daily Sales Are Gasless)
                    </p>
                    <p className="text-xs text-[#5C6260] leading-relaxed">
                      Recording daily QR sales (<code className="font-mono">recordSale</code>) and
                      accepting credit (<code className="font-mono">acceptLoan</code>) cost{' '}
                      <strong className="text-[#151619]">0 tQDAY</strong> for the shop via EIP-712
                      relayers. However, one-time onboarding calls (
                      <code className="font-mono">registerShop</code> and{' '}
                      <code className="font-mono">tUSD8.approve</code>) still execute from the
                      merchant wallet and require tiny <code className="font-mono">tQDAY</code> gas.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-1">
                    <p className="text-xs font-semibold text-[#151619]">
                      4. Two-Step Repayment Split &amp; Faucet Testnet Caps
                    </p>
                    <p className="text-xs text-[#5C6260] leading-relaxed">
                      Settlement currently runs as two sequential calls (gateway{' '}
                      <code className="font-mono">tUSD8</code> transfer →{' '}
                      <code className="font-mono">SalesLedger.recordSale</code> →{' '}
                      <code className="font-mono">LoanPool.repayFromSale</code>). Testnet pool
                      liquidity is bounded by the <code className="font-mono">5 tUSD8</code> faucet
                      cap, and smart contracts are unaudited hackathon MVP deployments.
                    </p>
                  </div>
                </div>
              </section>

              <section id="product-roadmap" className="scroll-mt-20 space-y-4">
                <div className="border-b border-[#E2E7E4] pb-3">
                  <h3 className="text-base font-semibold text-[#151619]">
                    Production Roadmap (Testnet v1 → Real QRIS &amp; Mainnet)
                  </h3>
                  <p className="text-xs text-[#5C6260] mt-0.5">
                    Phased path from today&apos;s QDay Aevum MVP to full Indonesian MSME scale.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#E8FAF0] border border-[#9FE8C3] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#15803D]">Phase 1 · Live Now</span>
                      <span className="text-[11px] font-mono text-[#636966]">Testnet v1</span>
                    </div>
                    <p className="text-sm font-semibold text-[#151619]">
                      QDay Aevum MVP, x402 Session Vault &amp; 4-Role Workspace
                    </p>
                    <ul className="space-y-1 text-xs text-[#5C6260] leading-relaxed">
                      <li>· 5 Foundry-verified contracts live on Chain 44005 (Blocks 3310882 &amp; 5083823).</li>
                      <li>· Scoped HTTP x402 Restock Agent (<code className="font-mono">AgentSessionVault.sol</code>) + Official Aevum ERC-8004 bridge.</li>
                      <li>· Strict boundary: <code className="font-mono">/app/*</code> is 100% live Chain 44005; <code className="font-mono">/stage</code> isolates all simulation.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#15803D]">Phase 2 · v2 Upgrade</span>
                      <span className="text-[11px] font-mono text-[#636966]">IDRX &amp; QRIS</span>
                    </div>
                    <p className="text-sm font-semibold text-[#151619]">
                      IDRX Settlement, Real QRIS Rails &amp; Escrow
                    </p>
                    <ul className="space-y-1 text-xs text-[#5C6260] leading-relaxed">
                      <li>· Swap <code className="font-mono">tUSD8</code> to Rupiah-backed <code className="font-mono">IDRX</code> (1:1 IDR) for full Indonesian compliance &amp; zero USD FX spread.</li>
                      <li>· Live BI-SNAP / QRIS webhooks (GoPay, Dana, banks) settling 90% shop / 10% pool in IDRX.</li>
                      <li>· Closed-loop ERC-8004 supplier escrow, IDR bank off-ramp &amp; Day-30 KYB tiers.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#15803D]">Phase 3 · Q1 2027</span>
                      <span className="text-[11px] font-mono text-[#636966]">Mainnet AA</span>
                    </div>
                    <p className="text-sm font-semibold text-[#151619]">
                      Zero-Gas Onboarding &amp; Treasury Split
                    </p>
                    <ul className="space-y-1 text-xs text-[#5C6260] leading-relaxed">
                      <li>· Adopt <code className="font-mono">@qday-io/sdk</code> ERC-4337 Smart Accounts &amp; <code className="font-mono">USD8</code> Paymasters for 0-gas onboarding.</li>
                      <li>· Activate sustainable treasury split from the 5% flat fee (4% LPs / 1% relayer &amp; ops).</li>
                      <li>· Subgraph indexing to replace 1,000-block RPC log polling.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F5F7F5] border border-[#E2E7E4] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#15803D]">Phase 4 · Ecosystem</span>
                      <span className="text-[11px] font-mono text-[#636966]">Scale</span>
                    </div>
                    <p className="text-sm font-semibold text-[#151619]">
                      Distributor Network &amp; Credit Passport API
                    </p>
                    <ul className="space-y-1 text-xs text-[#5C6260] leading-relaxed">
                      <li>· Regional FMCG distributors co-anchor trusted warung identities on-chain.</li>
                      <li>· Portable Credit Passport APIs for cooperatives and neo-bank partners.</li>
                    </ul>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* Interactive Page 2: Deployed Contracts & Foundry CLI */}
          {selectedId === 'deployments' && (
            <div className="space-y-8">
              <section id="deployed-addresses" className="scroll-mt-20 space-y-3">
                <h3 className="text-base font-semibold text-[#151619]">
                  Deployed Contracts on QDay Aevum (Blocks 3310882 &amp; 5083823)
                </h3>
                <div className="overflow-x-auto rounded-xl border border-[#E2E7E4]">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F5F7F5] border-b border-[#E2E7E4] text-xs font-semibold text-[#151619]">
                        <th className="py-2.5 px-4">Contract</th>
                        <th className="py-2.5 px-4">Role</th>
                        <th className="py-2.5 px-4">Address (Chain 44005)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E7E4] text-xs">
                      {DEPLOYED_TABLE.map((row) => (
                        <tr key={row.name} className="hover:bg-[#F5F7F5]/60">
                          <td className="py-3 px-4 font-mono font-semibold text-[#151619] whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="py-3 px-4 text-[#5C6260]">{row.role}</td>
                          <td className="py-3 px-4 font-mono">
                            <div className="flex items-center gap-2">
                              <a
                                href={`${QDAY_EXPLORER_URL}/address/${row.address}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#15803D] hover:underline"
                              >
                                {shortenAddress(row.address)}
                              </a>
                              <button
                                type="button"
                                onClick={() => copyContent(row.name, row.address)}
                                className="p-1 rounded border border-[#E2E7E4] hover:bg-[#E8FAF0] cursor-pointer"
                                aria-label={`Copy ${row.name} address`}
                              >
                                {copiedId === row.name ? (
                                  <Check className="w-3 h-3 text-[#15803D]" />
                                ) : (
                                  <Copy className="w-3 h-3 text-[#636966]" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="foundry-cli" className="scroll-mt-20 space-y-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#15803D]" />
                  <h3 className="text-base font-semibold text-[#151619]">
                    Foundry Quickstart (Compile, Test &amp; Deploy)
                  </h3>
                </div>
                <GitBookCodeBlock
                  code={FOUNDRY_COMMANDS}
                  language="bash"
                  filename="contracts/foundry.toml · Deploy.s.sol"
                />
              </section>
            </div>
          )}

          {/* Interactive Page 3: 25-Day Execution Roadmap */}
          {selectedId === 'roadmap' && (
            <section id="execution-stages" className="scroll-mt-20 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                {HACKATHON_ROADMAP.map((stage, idx) => (
                  <div
                    key={stage.phase}
                    className={`p-4 rounded-xl border space-y-2 ${
                      idx === 3
                        ? 'bg-[#E8FAF0] border-[#9FE8C3]'
                        : 'bg-[#F5F7F5] border-[#E2E7E4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">{stage.phase}</p>
                      <p className="text-[11px] font-mono text-[#636966]">{stage.dates}</p>
                    </div>
                    <p className="text-sm font-semibold text-[#151619]">{stage.focus}</p>
                    <ul className="space-y-1 pt-1">
                      {stage.tasks.map((t) => (
                        <li key={t} className="text-xs text-[#5C6260] leading-relaxed">
                          · {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Rendered Markdown Blueprint Pages */}
          {activeBlueprint && activeBlueprint.category === 'docs' && (
            <GitBookMarkdownRenderer content={activeBlueprint.content} />
          )}

          {/* Clean Light Solidity / Script Code Pages */}
          {activeBlueprint && activeBlueprint.category === 'contracts' && (
            <div id="source-code" className="scroll-mt-20">
              <GitBookCodeBlock
                code={activeBlueprint.content}
                language="solidity"
                filename={activeBlueprint.filename}
              />
            </div>
          )}

          {/* GitBook Previous / Next Chapter Cards */}
          <div className="pt-6 border-t border-[#E2E7E4] grid sm:grid-cols-2 gap-3">
            {prevEntry ? (
              <button
                type="button"
                onClick={() => setSelectedId(prevEntry.id)}
                className="flex items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E7E4] bg-[#F5F7F5]/60 hover:bg-[#E8FAF0]/70 hover:border-[#9FE8C3] text-left transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[#636966] shrink-0" />
                <div className="min-w-0 flex-1 text-right">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#636966]">
                    Previous
                  </p>
                  <p className="text-xs font-semibold text-[#151619] truncate mt-0.5">
                    {prevEntry.label}
                  </p>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextEntry ? (
              <button
                type="button"
                onClick={() => setSelectedId(nextEntry.id)}
                className="flex items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E7E4] bg-[#F5F7F5]/60 hover:bg-[#E8FAF0]/70 hover:border-[#9FE8C3] text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#636966]">
                    Next
                  </p>
                  <p className="text-xs font-semibold text-[#151619] truncate mt-0.5">
                    {nextEntry.label}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#15803D] shrink-0" />
              </button>
            ) : (
              <div />
            )}
          </div>
        </article>

        {/* Right "On This Page" GitBook Outline Rail */}
        <aside className="hidden xl:block w-52 shrink-0 space-y-4 sticky top-20">
          <div className="bg-white border border-[#E2E7E4] rounded-2xl p-4 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#636966]">
              On this page
            </p>
            <ul className="space-y-2 border-l border-[#E2E7E4] pl-3">
              {outlineHeadings.map((h) => (
                <li key={h.id} className={h.level === 3 ? 'pl-2.5' : ''}>
                  <a
                    href={`#${h.id}`}
                    className="block text-xs text-[#5C6260] hover:text-[#15803D] transition-colors leading-snug"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#F5F7F5] border border-[#E2E7E4] rounded-2xl p-4 space-y-2 text-xs">
            <p className="font-semibold text-[#151619]">QDay Aevum Links</p>
            <a
              href={QDAY_EXPLORER_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between text-[#15803D] hover:underline"
            >
              <span>Block Explorer</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={QDAY_FAUCET_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between text-[#15803D] hover:underline"
            >
              <span>Testnet Faucet</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
