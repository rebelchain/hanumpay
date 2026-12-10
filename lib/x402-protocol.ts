import { keccak256, toHex } from 'viem';
import {
  DEPLOYED_CONTRACTS,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  TUSD8_CONTRACT,
} from './qday-constants';

export const SESSION_VAULT_DEPLOY_BLOCK = BigInt(5083823);

// Resolved once from ERC8004Registry.resolve("Pak Joko Distributor") on QDay Chain 44005
export const PAK_JOKO_SUPPLIER_ADDRESS =
  '0x92aD4D7164b10EFb4306bc5F415e6f751e855025' as const;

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
    type: 'function',
    name: 'usedInvoices',
    stateMutability: 'view',
    inputs: [{ name: '', type: 'bytes32' }],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'event',
    name: 'SessionCreated',
    inputs: [
      { name: 'sessionId', type: 'bytes32', indexed: true },
      { name: 'merchant', type: 'address', indexed: true },
      { name: 'agent', type: 'address', indexed: true },
      { name: 'allowedSupplier', type: 'address', indexed: false },
      { name: 'maxPerTx', type: 'uint256', indexed: false },
      { name: 'dailyLimit', type: 'uint256', indexed: false },
      { name: 'expiresAt', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'SessionRevokedEvent',
    inputs: [
      { name: 'sessionId', type: 'bytes32', indexed: true },
      { name: 'merchant', type: 'address', indexed: true },
      { name: 'timestamp', type: 'uint256', indexed: false },
    ],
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
  { type: 'error', name: 'ZeroAddress', inputs: [] },
  { type: 'error', name: 'InvalidLimits', inputs: [] },
  { type: 'error', name: 'InvalidExpiry', inputs: [] },
  { type: 'error', name: 'SessionNotFound', inputs: [] },
  { type: 'error', name: 'NotSessionMerchant', inputs: [] },
  { type: 'error', name: 'NotSessionAgent', inputs: [] },
  { type: 'error', name: 'SessionRevoked', inputs: [] },
  {
    type: 'error',
    name: 'SessionExpired',
    inputs: [
      { name: 'nowTs', type: 'uint256' },
      { name: 'expiresAt', type: 'uint256' },
    ],
  },
  { type: 'error', name: 'ZeroAmount', inputs: [] },
  {
    type: 'error',
    name: 'ExceedsPerTxCap',
    inputs: [
      { name: 'amount', type: 'uint256' },
      { name: 'maxPerTx', type: 'uint256' },
    ],
  },
  {
    type: 'error',
    name: 'ExceedsDailyLimit',
    inputs: [
      { name: 'spentToday', type: 'uint256' },
      { name: 'amount', type: 'uint256' },
      { name: 'dailyLimit', type: 'uint256' },
    ],
  },
  {
    type: 'error',
    name: 'InvoiceAlreadyPaid',
    inputs: [{ name: 'invoiceId', type: 'bytes32' }],
  },
  {
    type: 'error',
    name: 'SupplierNotAllowed',
    inputs: [
      { name: 'supplier', type: 'address' },
      { name: 'allowedSupplier', type: 'address' },
    ],
  },
  {
    type: 'error',
    name: 'SupplierNotVerified',
    inputs: [
      { name: 'supplier', type: 'address' },
      { name: 'supplierName', type: 'string' },
    ],
  },
  { type: 'error', name: 'TransferFailed', inputs: [] },
] as const;

export type CatalogItem = {
  sku: string;
  skuCode: number;
  name: string;
  unit: string;
  priceRaw: bigint;
};

export const SUPPLIER_CATALOGS: Record<
  `0x${string}`,
  { handle: string; items: CatalogItem[] }
> = {
  [PAK_JOKO_SUPPLIER_ADDRESS.toLowerCase() as `0x${string}`]: {
    handle: 'Pak Joko Distributor',
    items: [
      {
        sku: 'OIL-2L-CASE',
        skuCode: 1,
        name: 'Minyak Goreng 2L (Restock Pack)',
        unit: '1 pack',
        priceRaw: BigInt(500_000), // 0.50 tUSD8
      },
      {
        sku: 'RICE-5KG',
        skuCode: 2,
        name: 'Beras Premium 5kg (Wholesale)',
        unit: '1 karung',
        priceRaw: BigInt(750_000), // 0.75 tUSD8
      },
      {
        sku: 'SUGAR-1KG-BUNDLE',
        skuCode: 3,
        name: 'Gula Pasir 1kg Bundle',
        unit: '1 ikat',
        priceRaw: BigInt(350_000), // 0.35 tUSD8
      },
    ],
  },
};

export function getCatalog(supplier: `0x${string}`): CatalogItem[] | null {
  if (!supplier) return null;
  const entry = SUPPLIER_CATALOGS[supplier.toLowerCase() as `0x${string}`];
  return entry ? entry.items : null;
}

export function getSupplierCatalogEntry(
  supplier: string
): { address: `0x${string}`; handle: string; items: CatalogItem[] } | null {
  if (!supplier || !/^0x[0-9a-fA-F]{40}$/.test(supplier)) return null;
  const key = supplier.toLowerCase() as `0x${string}`;
  const entry = SUPPLIER_CATALOGS[key];
  if (!entry) return null;
  const canonicalAddress =
    key === PAK_JOKO_SUPPLIER_ADDRESS.toLowerCase()
      ? PAK_JOKO_SUPPLIER_ADDRESS
      : (supplier as `0x${string}`);
  return {
    address: canonicalAddress,
    handle: entry.handle,
    items: entry.items,
  };
}

/**
 * Encodes SKU metadata inside a bytes32 invoiceId without on-chain storage changes:
 * - byte 0: version 0x01
 * - bytes 1-2: uint16 big-endian skuCode
 * - bytes 3-31: first 29 bytes of keccak256(seed)
 */
export function encodeInvoiceId(skuCode: number, seed: string): `0x${string}` {
  const safeCode = Math.max(0, Math.min(0xffff, Math.trunc(skuCode)));
  const codeHex = safeCode.toString(16).padStart(4, '0');
  const digest = keccak256(toHex(seed));
  const tail29Bytes = digest.slice(2, 60); // 58 hex chars = 29 bytes
  return `0x01${codeHex}${tail29Bytes}` as `0x${string}`;
}

export function decodeInvoiceId(
  id: string
): { version: number; skuCode: number } | null {
  if (!id || !/^0x[0-9a-fA-F]{64}$/.test(id)) return null;
  const version = parseInt(id.slice(2, 4), 16);
  if (version !== 1) return null;
  const skuCode = parseInt(id.slice(4, 8), 16);
  if (!Number.isInteger(skuCode) || skuCode <= 0) return null;
  return { version, skuCode };
}

export function lookupSku(
  supplier: `0x${string}`,
  skuCode: number
): CatalogItem | null {
  const catalog = getCatalog(supplier);
  if (!catalog) return null;
  return catalog.find((item) => item.skuCode === skuCode) ?? null;
}

export const VERIFIED_ERC8004_SUPPLIERS: Record<string, `0x${string}`> = {
  'Pak Joko Distributor': PAK_JOKO_SUPPLIER_ADDRESS,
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
  skuCode?: number;
  itemName: string;
  supplierAddress: string;
  supplierName: string;
  amountRaw: bigint | number;
  nonce?: string;
}): X402PaymentChallenge {
  const amountStr =
    typeof params.amountRaw === 'bigint'
      ? params.amountRaw.toString()
      : String(Math.trunc(params.amountRaw));
  const uniqueSeed = `${params.sku}:${params.supplierAddress}:${amountStr}:${params.nonce || 'seed-1'}`;
  const resolvedCode =
    params.skuCode ??
    getCatalog(params.supplierAddress as `0x${string}`)?.find(
      (i) => i.sku === params.sku
    )?.skuCode ??
    0;
  const invoiceId =
    resolvedCode > 0
      ? encodeInvoiceId(resolvedCode, uniqueSeed)
      : keccak256(toHex(uniqueSeed));

  return {
    x402Version: 1,
    scheme: 'exact',
    network: 'qday-aevum-44005',
    chainId: QDAY_CHAIN_ID,
    asset: TUSD8_CONTRACT.address,
    assetSymbol: TUSD8_CONTRACT.symbol,
    payTo: params.supplierAddress,
    supplierName: params.supplierName,
    maxAmountRequired: amountStr,
    invoiceId,
    vault:
      DEPLOYED_CONTRACTS.agentSessionVault ||
      'AgentSessionVault (pending testnet address)',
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
  if (
    !verifiedAddr ||
    verifiedAddr.toLowerCase() !== payment.supplier.toLowerCase()
  ) {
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
