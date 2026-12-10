import {
  decodeInvoiceId,
  lookupSku,
} from '@/lib/x402-protocol';

const IDR_PER_TUSD8 = 16_500;

export function formatTusd8Plain(raw: bigint): string {
  const num = Number(raw) / 1_000_000;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatIdrApprox(raw: bigint): string {
  const idr = Math.round((Number(raw) / 1_000_000) * IDR_PER_TUSD8);
  return `≈ Rp ${idr.toLocaleString('id-ID')}`;
}

export function formatWibTime(unixSec: number): string {
  const d = new Date(unixSec * 1000);
  const parts = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const hh = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hh}:${mm}`;
}

export function formatWibDateTime(unixMs: number): string {
  const d = new Date(unixMs);
  const datePart = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
  }).format(d);
  return `${datePart}, ${formatWibTime(Math.floor(unixMs / 1000))} WIB`;
}

export function computeNextUtcMidnightWib(nowUnixSec?: number): {
  nextResetUnix: number;
  label: string;
} {
  const now = nowUnixSec ?? Math.floor(Date.now() / 1000);
  const nextUtcMidnight = (Math.floor(now / 86_400) + 1) * 86_400;
  return {
    nextResetUnix: nextUtcMidnight,
    label: `${formatWibTime(nextUtcMidnight)} WIB`,
  };
}

export function formatMinutesLeft(expiresAtSec: number, nowSec?: number): number {
  const now = nowSec ?? Math.floor(Date.now() / 1000);
  return Math.max(0, Math.ceil((expiresAtSec - now) / 60));
}

export function shortInvoiceHex(invoiceId: string): string {
  if (!invoiceId || invoiceId.length < 12) return invoiceId;
  return `${invoiceId.slice(2, 6)}…${invoiceId.slice(-4)}`;
}

export function deriveOrderId(invoiceId: string): string {
  if (!invoiceId || invoiceId.length < 10) return 'ORD-00000000';
  return `ORD-${invoiceId.slice(2, 10).toUpperCase()}`;
}

export function describeInvoiceItem(
  supplier: `0x${string}`,
  invoiceId: string
): {
  decoded: boolean;
  itemName: string;
  unit: string | null;
  shortId: string;
} {
  const shortId = shortInvoiceHex(invoiceId);
  const parsed = decodeInvoiceId(invoiceId);
  if (parsed) {
    const item = lookupSku(supplier, parsed.skuCode);
    if (item) {
      return {
        decoded: true,
        itemName: item.name,
        unit: item.unit,
        shortId,
      };
    }
  }
  return {
    decoded: false,
    itemName: `Tagihan #${shortId}`,
    unit: null,
    shortId,
  };
}

export const COPY = {
  header: {
    groupShop: 'Toko Saya',
    pageRestock: 'Restock',
    groupSupplier: 'Supplier',
    pageSupplier: 'Kotak Pesanan',
    networkPill: 'QDay Testnet',
    connectWallet: 'Hubungkan Dompet',
    connectingWallet: 'Menghubungkan…',
    updatedSecondsAgo: (sec: number) => `diperbarui ${sec} dtk lalu`,
  },
  disconnected: {
    heading: 'Hubungkan dompet untuk mengelola kartu belanja restock.',
    lead: 'Halaman ini membaca batas kartu belanja, izin penarikan vault, dan nota pembayaran langsung dari jaringan uji.',
    connectBtn: 'Hubungkan Dompet',
    sandboxLink: 'Buka Simulasi Tanpa Dompet (/stage)',
  },
  headlines: {
    noCard: 'Belum ada kartu belanja aktif.',
    revokedCard: 'Kartu belanja terakhir sudah ditarik.',
    expiredCard: (timeWib: string) =>
      `Kartu belanja berakhir pukul ${timeWib} WIB.`,
    needsAllowance: (dailyCap: string) =>
      `Vault membutuhkan izin penarikan minimal ${dailyCap} tUSD8.`,
    activeCard: (remaining: string) =>
      `Kartu belanja aktif, sisa ${remaining} tUSD8 hari ini.`,
    holderServer:
      'Agent HanumPay memegang kartu ini dan hanya mengeksekusi pembayaran saat kamu menekan tombol bayar.',
    holderSelf:
      'Dompet kamu memegang kartu ini (mode uji) dan menandatangani pembayaran tagihan saat kamu menekan tombol bayar.',
    composerLead:
      'Tentukan batas per nota, batas harian, masa berlaku, dan supplier tujuan sebelum membuat kartu belanja.',
  },
  tabs: {
    shop: 'Belanja',
    guardrails: 'Uji Pengaman',
  },
  allowanceGate: {
    heading: 'Izin penarikan dana oleh vault',
    body: 'Vault menarik tUSD8 langsung dari dompet ini ke supplier saat tagihan dibayar, sehingga dompet perlu memberi izin nominal terlebih dahulu.',
    currentLabel: 'Izin saat ini',
    neededLabel: 'Kebutuhan batas harian kartu',
    approveBtn: 'Izinkan Vault',
    approvingBtn: 'Menunggu Tanda Tangan…',
  },
  composer: {
    heading: 'Buat kartu belanja baru',
    stepApprove: 'Langkah 1 dari 2: beri izin penarikan vault',
    stepCreate: 'Langkah 2 dari 2: simpan aturan kartu belanja',
    stepSingle: 'Izin vault sudah mencukupi batas harian',
    holderLabel: 'Pemegang kartu',
    holderSelfOption: (shortAddr: string) =>
      `Dompet saya (${shortAddr}) · mode uji`,
    holderServerOption: (shortAddr: string) =>
      `Agent HanumPay (${shortAddr})`,
    supplierLabel: 'Supplier tujuan',
    supplierAnyOption: 'Semua supplier terdaftar',
    supplierHandlePlaceholder: 'Nama supplier terdaftar, mis. Pak Joko Distributor',
    resolveBtn: 'Cek Alamat',
    resolvingBtn: 'Mengecek…',
    maxPerTxLabel: 'Maks per nota (tUSD8)',
    dailyLimitLabel: 'Batas harian (tUSD8)',
    durationLabel: 'Masa berlaku',
    durationOptions: [
      { seconds: 3600, label: '1 jam' },
      { seconds: 86_400, label: '24 jam' },
      { seconds: 604_800, label: '7 hari' },
    ],
    officialRegistryLabel: 'Wajib terdaftar di registri resmi Aevum',
    approveActionBtn: 'Izinkan Vault',
    createActionBtn: 'Buat Kartu Belanja',
    creatingBtn: 'Membuat Kartu…',
    cancelComposerBtn: 'Kembali ke Kartu',
    previewBadge: 'Pratinjau Kartu',
    reasons: {
      invalidAmounts: 'Masukkan nominal batas per nota dan batas harian lebih dari 0.',
      perTxExceedsDaily: 'Batas per nota tidak boleh melebihi batas harian.',
      unresolvedSupplier: 'Pilih atau cek alamat supplier terdaftar terlebih dahulu.',
      busy: 'Menunggu transaksi selesai diproses.',
    },
  },
  spendCard: {
    statusActive: 'Aktif',
    statusExpired: 'Kedaluwarsa',
    statusRevoked: 'Ditarik',
    spentToday: (spent: string, limit: string) =>
      `Terpakai hari ini ${spent} / ${limit} tUSD8`,
    resetHint: (resetLabel: string) => `Batas harian reset pukul ${resetLabel}`,
    rowMaxPerNota: 'Maks per nota',
    rowOnlyTo: (handle: string) => `Hanya ke ${handle}`,
    rowAllRegistered: 'Semua supplier terdaftar',
    rowOfficialRegistry: 'Wajib registri resmi Aevum',
    yes: 'Ya',
    no: 'Tidak',
    rowValidUntil: 'Berlaku sampai',
    validUntilValue: (hhmm: string, minsLeft: number) =>
      `${hhmm} WIB, ${minsLeft} mnt lagi`,
    expiredValue: (hhmm: string) => `${hhmm} WIB (berakhir)`,
    rowHolder: 'Pemegang',
    holderSelfShort: 'Dompet ini (mode uji)',
    holderServerShort: 'Agent HanumPay',
    revokeBtn: 'Tarik Kartu',
    revokeConfirmPrompt: 'Tarik kartu ini secara permanen?',
    revokeConfirmYes: 'Ya, Tarik Kartu',
    revokeConfirmCancel: 'Batal',
    revokingBtn: 'Menarik Kartu…',
    newCardBtn: 'Buat Kartu Baru',
    otherCardsLink: (count: number) => `Kartu lain (${count})`,
    pickerHeading: 'Pilih kartu belanja',
  },
  invoicePanel: {
    progressSteps: [
      'Pilih barang',
      'Tagihan diterima',
      'Bayar',
      'Dikonfirmasi',
    ] as const,
    erc8004Badge: 'Terdaftar ERC-8004',
    catalogHeading: 'Katalog grosir supplier',
    noCatalogForSupplier:
      'Supplier pada kartu ini belum memiliki katalog barang di aplikasi.',
    quoteBtn: 'Minta Tagihan',
    quotingBtn: 'Meminta Tagihan…',
    quotedCaption: (shortId: string) =>
      `Tagihan #${shortId} · harga dari supplier lewat HTTP 402`,
    readinessHeading: 'Pemeriksaan kesiapan pembayaran',
    checks: {
      perTx: 'Batas per nota',
      daily: 'Sisa hari ini',
      allowance: 'Izin vault',
      balance: 'Saldo dompet',
    },
    payBtn: (amount: string) => `Bayar ${amount} tUSD8`,
    signingBtn: 'Menunggu Tanda Tangan…',
    miningBtn: 'Menunggu Konfirmasi Blok…',
    cancelBtn: 'Batalkan',
    newOrderBtn: 'Pesan Barang Lain',
    confirmedBanner: (orderId: string, amount: string) =>
      `Pesanan ${orderId} dikonfirmasi sebesar ${amount} tUSD8.`,
    explorerLink: 'Lihat transaksi di explorer',
    reasons: {
      selectSku: 'Pilih salah satu barang dari katalog terlebih dahulu.',
      noCatalog: 'Supplier ini belum menyediakan katalog HTTP 402.',
      cardInactive: 'Kartu belanja sudah tidak aktif.',
      busy: 'Pembayaran sedang diproses.',
      checkFailed: (label: string, limit: string) =>
        `${label} tidak mencukupi (tersedia ${limit} tUSD8).`,
    },
  },
  notaList: {
    heading: 'Daftar nota pembayaran',
    empty:
      'Belum ada nota. Bayar tagihan pertama untuk melihat jejaknya di chain.',
    stamps: ['Ditagih', 'Dibayar', 'Pesanan dikonfirmasi'] as const,
    blockPrefix: (block: string) => `Blok #${block}`,
    txLink: 'Transaksi',
  },
  guardrails: {
    heading: 'Uji batas keamanan kartu belanja',
    note: 'Simulasi eth_call, tidak tercatat di chain, 0.00 tUSD8 berpindah.',
    expectedLabel: 'Error yang diharapkan',
    passedPill: 'Ditolak sesuai harapan',
    unexpectedPassPill: 'Tidak tertolak (periksa batas kartu)',
    runProbeBtn: 'Jalankan Uji',
    runningProbeBtn: 'Menguji…',
    noActiveCardHint:
      'Pilih atau buat kartu belanja terlebih dahulu untuk menjalankan simulasi terhadap aturan kartu tersebut.',
    overCapTitle: 'Tagihan melebihi batas per nota (+50.00 tUSD8)',
    overCapDesc:
      'Mensimulasikan tagihan 50.00 tUSD8 di atas batas per nota kartu saat ini.',
    spoofedTitle: 'Tagihan dari alamat supplier tidak terdaftar',
    spoofedDesc:
      'Mensimulasikan pembayaran ke alamat luar yang tidak cocok dengan supplier kartu.',
  },
  technical: {
    summary: 'Detail teknis',
    vaultLabel: 'Kontrak vault',
    erc8004Label: 'Registri ERC-8004 HanumPay',
    officialRegistryLabel: 'Registri resmi Aevum',
    assetLabel: 'Token pembayaran',
    networkLabel: 'Jaringan & ID chain',
    raw402Label: 'Muatan JSON HTTP 402 terakhir',
  },
  supplierPage: {
    headingConnected: (name: string) => `Kotak pesanan ${name}`,
    headingDisconnected: 'Kotak pesanan supplier grosir',
    lead: 'Menampilkan tagihan HTTP 402 yang sudah dibayar langsung ke alamat dompet supplier yang terhubung.',
    disconnectedEmpty:
      'Hubungkan dompet supplier untuk melihat pesanan masuk dan katalog milik alamat tersebut.',
    ordersHeading: 'Pesanan masuk',
    emptyOrders: 'Belum ada pesanan untuk alamat ini.',
    paidPill: 'Dibayar',
    buyerCol: 'Pembeli',
    itemCol: 'Barang & Nota',
    blockCol: 'Blok & Waktu',
    amountCol: 'Nominal',
    catalogHeading: 'Katalog kamu',
    catalogNote:
      'Harga ini yang ditagih lewat HTTP 402. Toko tidak bisa mengubahnya.',
    emptyCatalog: 'Alamat dompet ini belum memiliki katalog HTTP 402 terdaftar.',
    registeredBadge: 'Terdaftar ERC-8004',
  },
} as const;
