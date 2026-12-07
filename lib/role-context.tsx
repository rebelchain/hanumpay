'use client';

import React, { createContext, useContext, useState } from 'react';
import { VERIFIED_ERC8004_SUPPLIERS } from '@/lib/x402-protocol';

export type HanumRole = 'owner' | 'kasir' | 'supplier' | 'investor';

export interface X402InboxOrder {
  orderId: string;
  timestampWib: string;
  merchantName: string;
  merchantWallet: string;
  sku: string;
  itemName: string;
  amountRaw: number;
  invoiceId: string;
  status: 'settled_x402' | 'blocked_invariant';
  revertCode?: string | null;
  mode: 'demo-seeded' | 'live-qday-44005';
}

export interface RoleMeta {
  id: HanumRole;
  label: string;
  shortTag: string;
  initials: string;
  entityName: string;
  walletPreview: string;
  defaultRoute: string;
}

export const ROLE_DIRECTORY: Record<HanumRole, RoleMeta> = {
  owner: {
    id: 'owner',
    label: 'Merchant · Owner',
    shortTag: 'Owner',
    initials: 'WS',
    entityName: 'Warung Bu Sari',
    walletPreview: '0x3f9a…c21e',
    defaultRoute: '/app/dashboard',
  },
  kasir: {
    id: 'kasir',
    label: 'Mode Kasir',
    shortTag: 'Kasir',
    initials: 'RK',
    entityName: 'Warung Bu Sari · Raka',
    walletPreview: '0x5b0e…a17d',
    defaultRoute: '/kasir',
  },
  supplier: {
    id: 'supplier',
    label: 'Supplier (x402)',
    shortTag: 'Supplier',
    initials: 'SG',
    entityName: 'CV Sumber Grosir',
    walletPreview: '0x9d4b…7731',
    defaultRoute: '/app/supplier',
  },
  investor: {
    id: 'investor',
    label: 'Investor (LP)',
    shortTag: 'LP',
    initials: 'LP',
    entityName: 'Community LP',
    walletPreview: '0x2ae8…40bf',
    defaultRoute: '/app/pool',
  },
};

const SEEDED_X402_ORDERS: X402InboxOrder[] = [
  {
    orderId: 'X402-9A41C20E',
    timestampWib: 'Today, 09:42 WIB',
    merchantName: 'Warung Bu Sari',
    merchantWallet: '0x3f9a…c21e',
    sku: 'OIL-2L-CASE',
    itemName: 'Minyak Goreng 2L (Restock Pack)',
    amountRaw: 500_000,
    invoiceId: '0x44af891c3e2b0d7f2e901234567890abcdef1234567890abcdef123456782e90',
    status: 'settled_x402',
    revertCode: null,
    mode: 'demo-seeded',
  },
  {
    orderId: 'X402-7C18B03F',
    timestampWib: 'Yesterday, 16:02 WIB',
    merchantName: 'Toko Makmur Jaya',
    merchantWallet: '0x81c4…91a2',
    sku: 'RICE-5KG',
    itemName: 'Beras Premium 5kg (Wholesale)',
    amountRaw: 750_000,
    invoiceId: '0x91be4502aa1100ff3344556677889900aabbccddeeff00112233445566778899',
    status: 'settled_x402',
    revertCode: null,
    mode: 'demo-seeded',
  },
];

interface RoleContextValue {
  role: HanumRole;
  roleMeta: RoleMeta;
  setRole: (role: HanumRole) => void;
  x402Orders: X402InboxOrder[];
  pushX402Order: (order: X402InboxOrder) => void;
  sessionRevoked: boolean;
  setSessionRevoked: (revoked: boolean) => void;
  sessionDailySpentRaw: number;
  sessionDailyLimitRaw: number;
  addSessionSpend: (amountRaw: number) => void;
  resetSessionDemoState: () => void;
  pinnedSupplierName: string;
  pinnedSupplierAddress: string;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<HanumRole>('owner');
  const [x402Orders, setX402Orders] = useState<X402InboxOrder[]>(SEEDED_X402_ORDERS);
  const [sessionRevoked, setSessionRevoked] = useState<boolean>(false);
  const [sessionDailySpentRaw, setSessionDailySpentRaw] = useState<number>(500_000);
  const sessionDailyLimitRaw = 2_000_000;

  function pushX402Order(order: X402InboxOrder) {
    setX402Orders((prev) => [order, ...prev]);
  }

  function addSessionSpend(amountRaw: number) {
    setSessionDailySpentRaw((prev) => prev + amountRaw);
  }

  function resetSessionDemoState() {
    setSessionRevoked(false);
    setSessionDailySpentRaw(0);
    setX402Orders(SEEDED_X402_ORDERS);
  }

  return (
    <RoleContext.Provider
      value={{
        role,
        roleMeta: ROLE_DIRECTORY[role],
        setRole,
        x402Orders,
        pushX402Order,
        sessionRevoked,
        setSessionRevoked,
        sessionDailySpentRaw,
        sessionDailyLimitRaw,
        addSessionSpend,
        resetSessionDemoState,
        pinnedSupplierName: 'sembako-jaya.qday',
        pinnedSupplierAddress: VERIFIED_ERC8004_SUPPLIERS['sembako-jaya.qday'],
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useHanumRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error('useHanumRole must be used within RoleProvider');
  }
  return ctx;
}
