import { decodeErrorResult, parseAbi } from 'viem';
import { shortenAddress } from '@/lib/qday-constants';
import {
  AGENT_SESSION_VAULT_ABI,
  getSupplierCatalogEntry,
} from '@/lib/x402-protocol';
import { formatTusd8Plain, formatWibTime } from './copy';

const OZ_ERC20_ERRORS_ABI = parseAbi([
  'error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)',
  'error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)',
  'error Error(string message)',
  'error Panic(uint256 code)',
]);

const COMBINED_ERROR_ABI = [
  ...AGENT_SESSION_VAULT_ABI,
  ...OZ_ERC20_ERRORS_ABI,
] as const;

export interface MappedVaultError {
  errorName: string | null;
  message: string;
  txHash?: string;
}

function extractRevertHex(err: unknown): `0x${string}` | null {
  const visited = new Set<unknown>();
  const queue: unknown[] = [err];

  while (queue.length > 0) {
    const cur = queue.shift();
    if (!cur || typeof cur !== 'object' || visited.has(cur)) continue;
    visited.add(cur);

    const rec = cur as Record<string, unknown>;
    if (typeof rec.data === 'string' && /^0x[0-9a-fA-F]{8,}$/.test(rec.data)) {
      return rec.data as `0x${string}`;
    }
    if (
      rec.data &&
      typeof rec.data === 'object' &&
      typeof (rec.data as Record<string, unknown>).data === 'string' &&
      /^0x[0-9a-fA-F]{8,}$/.test(
        (rec.data as Record<string, unknown>).data as string
      )
    ) {
      return (rec.data as Record<string, unknown>).data as `0x${string}`;
    }

    const msgFields = [rec.details, rec.shortMessage, rec.message];
    for (const m of msgFields) {
      if (typeof m === 'string') {
        const hexMatch = m.match(/0x[0-9a-fA-F]{8,}/);
        // Ignore 20-byte addresses (42 chars) and 32-byte tx hashes (66 chars) unless 4-byte selector length (10 chars or 10 + 64*k)
        if (
          hexMatch &&
          hexMatch[0].length >= 10 &&
          (hexMatch[0].length - 10) % 64 === 0
        ) {
          return hexMatch[0] as `0x${string}`;
        }
      }
    }

    if (rec.cause) queue.push(rec.cause);
    if (rec.error) queue.push(rec.error);
  }

  return null;
}

function findDecodedViemError(
  err: unknown
): { errorName: string; args?: readonly unknown[] } | null {
  const visited = new Set<unknown>();
  const queue: unknown[] = [err];

  while (queue.length > 0) {
    const cur = queue.shift();
    if (!cur || typeof cur !== 'object' || visited.has(cur)) continue;
    visited.add(cur);

    const rec = cur as Record<string, unknown>;
    if (
      rec.data &&
      typeof rec.data === 'object' &&
      typeof (rec.data as Record<string, unknown>).errorName === 'string'
    ) {
      const d = rec.data as { errorName: string; args?: readonly unknown[] };
      return { errorName: d.errorName, args: d.args };
    }
    if (typeof rec.errorName === 'string') {
      return {
        errorName: rec.errorName,
        args: Array.isArray(rec.args) ? rec.args : undefined,
      };
    }

    if (rec.cause) queue.push(rec.cause);
  }

  return null;
}

function collectErrorText(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err;
  if (err instanceof Error) {
    const causeText = (err as Error & { cause?: unknown }).cause
      ? collectErrorText((err as Error & { cause?: unknown }).cause)
      : '';
    return `${err.message} ${causeText}`;
  }
  return String(err);
}

function resolveSupplierHandle(
  addr: string | undefined,
  fallbackHandle?: string
): string {
  if (fallbackHandle && fallbackHandle.trim().length > 0) {
    return fallbackHandle.trim();
  }
  if (addr) {
    const cat = getSupplierCatalogEntry(addr);
    if (cat) return cat.handle;
    return shortenAddress(addr);
  }
  return 'supplier terdaftar';
}

function formatDecodedError(
  errorName: string,
  args: readonly unknown[] | undefined,
  opts?: { pinnedHandle?: string; txHash?: string }
): MappedVaultError {
  switch (errorName) {
    case 'ExceedsPerTxCap': {
      const amount = BigInt((args?.[0] as bigint | number | string) ?? 0);
      const maxPerTx = BigInt((args?.[1] as bigint | number | string) ?? 0);
      return {
        errorName,
        txHash: opts?.txHash,
        message: `Tagihan ${formatTusd8Plain(amount)} tUSD8 melebihi batas per nota ${formatTusd8Plain(maxPerTx)} tUSD8. Buat kartu dengan batas lebih tinggi.`,
      };
    }
    case 'ExceedsDailyLimit': {
      const spentToday = BigInt((args?.[0] as bigint | number | string) ?? 0);
      const amount = BigInt((args?.[1] as bigint | number | string) ?? 0);
      const dailyLimit = BigInt((args?.[2] as bigint | number | string) ?? 0);
      const remaining =
        dailyLimit > spentToday ? dailyLimit - spentToday : BigInt(0);
      return {
        errorName,
        txHash: opts?.txHash,
        message: `Sisa hari ini ${formatTusd8Plain(remaining)} tUSD8, tagihan ${formatTusd8Plain(amount)} tUSD8. Batas reset pukul 07:00 WIB.`,
      };
    }
    case 'SessionExpired': {
      const expiresAt = Number((args?.[1] as bigint | number | string) ?? 0);
      const hhmm = expiresAt > 0 ? formatWibTime(expiresAt) : '--:--';
      return {
        errorName,
        txHash: opts?.txHash,
        message: `Kartu berakhir pukul ${hhmm} WIB. Buat kartu baru untuk lanjut.`,
      };
    }
    case 'SessionRevoked':
      return {
        errorName,
        txHash: opts?.txHash,
        message: 'Kartu ini sudah ditarik dan tidak bisa dipakai lagi.',
      };
    case 'SupplierNotAllowed': {
      const allowedAddr =
        typeof args?.[1] === 'string' ? (args[1] as string) : undefined;
      const handle = resolveSupplierHandle(allowedAddr, opts?.pinnedHandle);
      return {
        errorName,
        txHash: opts?.txHash,
        message: `Kartu ini hanya untuk ${handle}. Tagihan datang dari alamat lain.`,
      };
    }
    case 'SupplierNotVerified':
      return {
        errorName,
        txHash: opts?.txHash,
        message: 'Supplier ini belum terdaftar di ERC-8004.',
      };
    case 'InvoiceAlreadyPaid':
      return {
        errorName,
        txHash: opts?.txHash,
        message: 'Tagihan ini sudah dibayar.',
      };
    case 'NotSessionAgent':
      return {
        errorName,
        txHash: opts?.txHash,
        message: 'Dompet yang terhubung bukan pemegang kartu ini.',
      };
    case 'SessionNotFound':
      return {
        errorName,
        txHash: opts?.txHash,
        message: 'Kartu tidak ditemukan di vault.',
      };
    case 'TransferFailed':
    case 'ERC20InsufficientAllowance':
    case 'ERC20InsufficientBalance':
      return {
        errorName,
        txHash: opts?.txHash,
        message: 'Saldo atau izin vault tidak cukup untuk tagihan ini.',
      };
    case 'Error': {
      const reason = typeof args?.[0] === 'string' ? args[0] : '';
      if (/allowance|balance|exceeds|ERC20/i.test(reason)) {
        return {
          errorName: 'ERC20TransferFrom',
          txHash: opts?.txHash,
          message: 'Saldo atau izin vault tidak cukup untuk tagihan ini.',
        };
      }
      return {
        errorName: null,
        txHash: opts?.txHash,
        message: 'Pembayaran gagal di chain. Lihat transaksi di explorer.',
      };
    }
    default:
      return {
        errorName,
        txHash: opts?.txHash,
        message: 'Pembayaran gagal di chain. Lihat transaksi di explorer.',
      };
  }
}

export function mapVaultError(
  err: unknown,
  opts?: { pinnedHandle?: string; txHash?: string }
): MappedVaultError {
  // 1. Try raw hex decoding via viem's decodeErrorResult against AGENT_SESSION_VAULT_ABI + ERC20
  const rawHex = extractRevertHex(err);
  if (rawHex) {
    try {
      const decoded = decodeErrorResult({
        abi: COMBINED_ERROR_ABI,
        data: rawHex,
      });
      return formatDecodedError(decoded.errorName, decoded.args, opts);
    } catch {
      // continue to pre-decoded viem walk or text fallback
    }
  }

  // 2. Check if viem already decoded ContractFunctionRevertedError
  const preDecoded = findDecodedViemError(err);
  if (preDecoded) {
    return formatDecodedError(preDecoded.errorName, preDecoded.args, opts);
  }

  // 3. Check ERC-20 transferFrom revert text patterns
  const fullText = collectErrorText(err);
  if (
    /ERC20InsufficientAllowance|ERC20InsufficientBalance|insufficient allowance|transfer amount exceeds balance|transfer amount exceeds allowance/i.test(
      fullText
    )
  ) {
    return {
      errorName: 'ERC20TransferFrom',
      txHash: opts?.txHash,
      message: 'Saldo atau izin vault tidak cukup untuk tagihan ini.',
    };
  }

  return {
    errorName: null,
    txHash: opts?.txHash,
    message: 'Pembayaran gagal di chain. Lihat transaksi di explorer.',
  };
}
