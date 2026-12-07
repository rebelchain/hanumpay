import { keccak256, toHex } from 'viem';
import {
  DEPLOYED_CONTRACTS,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  TUSD8_CONTRACT,
} from './qday-constants';

export const SESSION_VAULT_DEPLOY_BLOCK = BigInt(5083823);

export const AGENT_SESSION_VAULT_ABI = [
  {
    type: 'function',
    name: 'createSession',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'agent', type: 'address' },
      { name: 'allowedSupplier', type: 'address' },
      { name: 'maxPerTx', type: 'uint256' },
      { name: 'dailyLimit', type: 'uint256' },
      { name: 'durationSeconds', type: 'uint256' },
      { name: 'requireOfficialERC8004', type: 'bool' },
    ],
    outputs: [{ name: 'sessionId', type: 'bytes32' }],
  },
  {
    type: 'function',
    name: 'revokeSession',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'sessionId', type: 'bytes32' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'executeX402Payment',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'sessionId', type: 'bytes32' },
      { name: 'supplier', type: 'address' },
      { name: 'supplierName', type: 'string' },
      { name: 'amount', type: 'uint256' },
      { name: 'invoiceId', type: 'bytes32' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'getMerchantSessions',
    stateMutability: 'view',
    inputs: [{ name: 'merchant', type: 'address' }],
    outputs: [{ name: '', type: 'bytes32[]' }],
  },
  {
    type: 'function',
    name: 'getSession',
    stateMutability: 'view',
    inputs: [{ name: 'sessionId', type: 'bytes32' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'merchant', type: 'address' },
          { name: 'agent', type: 'address' },
          { name: 'allowedSupplier', type: 'address' },
          { name: 'maxPerTx', type: 'uint256' },
          { name: 'dailyLimit', type: 'uint256' },
          { name: 'expiresAt', type: 'uint256' },
          { name: 'createdAt', type: 'uint256' },
          { name: 'totalSpent', type: 'uint256' },
          { name: 'txCount', type: 'uint256' },
          { name: 'requireOfficialERC8004', type: 'bool' },
          { name: 'active', type: 'bool' },
          { name: 'revoked', type: 'bool' },
        ],
      },
    ],
  },
  {
    type: 'function',
    name: 'remainingDailyBudget',
    stateMutability: 'view',
    inputs: [{ name: 'sessionId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'spentToday',
    stateMutability: 'view',
    inputs: [{ name: 'sessionId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'event',
    name: 'SessionPaymentExecuted',
    inputs: [
      { name: 'sessionId', type: 'bytes32', indexed: true },
      { name: 'merchant', type: 'address', indexed: true },
      { name: 'agent', type: 'address', indexed: true },
      { name: 'supplier', type: 'address', indexed: false },
      { name: 'supplierName', type: 'string', indexed: false },
      { name: 'amount', type: 'uint256', indexed: false },
      { name: 'invoiceId', type: 'bytes32', indexed: false },
      { name: 'timestamp', type: 'uint256', indexed: false },
    ],
  },
] as const;

export interface WholesaleItem {
  sku: string;
  name: string;
  unit: string;
  priceRaw: number; // tUSD8 6 decimals
  priceIdr: number;
  supplierName: string;
  supplierAddress: `0x${string}`;
}

// Deterministic seeded catalog (amounts sized to fit QDay's 5 tUSD8 faucet cap for live demos)
export const WHOLESALE_CATALOG: WholesaleItem[] = [
  {
    sku: 'OIL-2L-CASE',
    name: 'Minyak Goreng 2L (Restock Pack)',
    unit: '1 pack',
    priceRaw: 500_000, // 0.50 tUSD8
    priceIdr: 8_250,
    supplierName: 'sembako-jaya.qday',
    supplierAddress: '0x3003000000000000000000000000000000003003',
  },
  {
    sku: 'RICE-5KG',
    name: 'Beras Premium 5kg (Wholesale)',
    unit: '1 sack',
    priceRaw: 750_000, // 0.75 tUSD8
    priceIdr: 12_375,
    supplierName: 'sembako-jaya.qday',
    supplierAddress: '0x3003000000000000000000000000000000003003',
  },
  {
    sku: 'SUGAR-1KG-BUNDLE',
    name: 'Gula Pasir 1kg Bundle',
    unit: '1 bundle',
    priceRaw: 350_000, // 0.35 tUSD8
    priceIdr: 5_775,
    supplierName: 'nusantara-grocer.qday',
    supplierAddress: '0x4004000000000000000000000000000000004004',
  },
];

export const VERIFIED_ERC8004_SUPPLIERS: Record<string, `0x${string}`> = {
  'sembako-jaya.qday': '0x3003000000000000000000000000000000003003',
  'nusantara-grocer.qday': '0x4004000000000000000000000000000000004004',
};

export interface ScopedSessionPolicy {
  sessionId: string;
  merchant: string;
  agent: string;
  allowedSupplier: string;
  supplierName: string;
  maxPerTxRaw: number;
  dailyLimitRaw: number;
  spentTodayRaw: number;
  expiresAtUnix: number;
  revoked: boolean;
  usedInvoices: string[];
}

export interface X402PaymentChallenge {
  x402Version: 1;
  scheme: 'exact';
  network: 'qday-aevum-44005';
  chainId: number;
  asset: `0x${string}`;
  assetSymbol: string;
  payTo: string;
  supplierName: string;
  maxAmountRequired: string;
  invoiceId: `0x${string}`;
  vault: string;
  officialErc8004Registry: `0x${string}`;
  resource: string;
  description: string;
  expiresAt: number;
}

export function buildX402Challenge(params: {
  sku: string;
  itemName: string;
  supplierAddress: string;
  supplierName: string;
  amountRaw: number;
  nonce?: string;
}): X402PaymentChallenge {
  const uniqueSeed = `${params.sku}:${params.supplierAddress}:${params.amountRaw}:${params.nonce || 'seed-1'}`;
  const invoiceId = keccak256(toHex(uniqueSeed));

  return {
    x402Version: 1,
    scheme: 'exact',
    network: 'qday-aevum-44005',
    chainId: QDAY_CHAIN_ID,
    asset: TUSD8_CONTRACT.address,
    assetSymbol: TUSD8_CONTRACT.symbol,
    payTo: params.supplierAddress,
    supplierName: params.supplierName,
    maxAmountRequired: String(params.amountRaw),
    invoiceId,
    vault: DEPLOYED_CONTRACTS.agentSessionVault || 'AgentSessionVault (pending testnet address)',
    officialErc8004Registry: OFFICIAL_AEVUM_ERC8004_ADDRESS,
    resource: '/api/x402/supplier/order',
    description: `Wholesale restock invoice for ${params.itemName}`,
    expiresAt: Math.floor(Date.now() / 1000) + 300,
  };
}

export interface GuardrailDecision {
  allowed: boolean;
  errorCode:
    | null
    | 'SessionRevoked'
    | 'SessionExpired'
    | 'ZeroAmount'
    | 'ExceedsPerTxCap'
    | 'ExceedsDailyLimit'
    | 'InvoiceAlreadyPaid'
    | 'SupplierNotAllowed'
    | 'SupplierNotVerified';
  reason: string;
}

/// Deterministic TypeScript mirror of AgentSessionVault.sol's 5 hard guardrails + replay check.
export function evaluateSessionVaultGuardrails(
  policy: ScopedSessionPolicy,
  payment: {
    supplier: string;
    supplierName: string;
    amountRaw: number;
    invoiceId: string;
    nowUnix?: number;
  }
): GuardrailDecision {
  const now = payment.nowUnix ?? Math.floor(Date.now() / 1000);

  if (policy.revoked) {
    return {
      allowed: false,
      errorCode: 'SessionRevoked',
      reason: 'Merchant instant Kill Switch revoked this session key.',
    };
  }
  if (now > policy.expiresAtUnix) {
    return {
      allowed: false,
      errorCode: 'SessionExpired',
      reason: `Session expired at unix ${policy.expiresAtUnix}.`,
    };
  }
  if (payment.amountRaw <= 0) {
    return {
      allowed: false,
      errorCode: 'ZeroAmount',
      reason: 'Payment amount must be greater than zero.',
    };
  }
  if (payment.amountRaw > policy.maxPerTxRaw) {
    return {
      allowed: false,
      errorCode: 'ExceedsPerTxCap',
      reason: `Requested ${(payment.amountRaw / 1e6).toFixed(2)} tUSD8 exceeds per-tx cap of ${(policy.maxPerTxRaw / 1e6).toFixed(2)} tUSD8.`,
    };
  }
  if (policy.usedInvoices.includes(payment.invoiceId)) {
    return {
      allowed: false,
      errorCode: 'InvoiceAlreadyPaid',
      reason: `x402 invoice ${payment.invoiceId.slice(0, 12)}... was already settled (replay blocked).`,
    };
  }
  if (policy.spentTodayRaw + payment.amountRaw > policy.dailyLimitRaw) {
    return {
      allowed: false,
      errorCode: 'ExceedsDailyLimit',
      reason: `Cumulative spend ${((policy.spentTodayRaw + payment.amountRaw) / 1e6).toFixed(2)} tUSD8 exceeds daily limit of ${(policy.dailyLimitRaw / 1e6).toFixed(2)} tUSD8.`,
    };
  }
  if (
    policy.allowedSupplier &&
    policy.allowedSupplier !== '0x0000000000000000000000000000000000000000' &&
    payment.supplier.toLowerCase() !== policy.allowedSupplier.toLowerCase()
  ) {
    return {
      allowed: false,
      errorCode: 'SupplierNotAllowed',
      reason: `Payee ${payment.supplier} does not match session's pinned ERC-8004 supplier ${policy.allowedSupplier}.`,
    };
  }
  const verifiedAddr = VERIFIED_ERC8004_SUPPLIERS[payment.supplierName];
  if (!verifiedAddr || verifiedAddr.toLowerCase() !== payment.supplier.toLowerCase()) {
    return {
      allowed: false,
      errorCode: 'SupplierNotVerified',
      reason: `Address ${payment.supplier} failed ERC-8004 Confirmation of Payee for "${payment.supplierName}".`,
    };
  }

  return {
    allowed: true,
    errorCode: null,
    reason: 'All 5 AgentSessionVault invariants satisfied.',
  };
}
