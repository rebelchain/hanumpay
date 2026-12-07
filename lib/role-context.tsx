'use client';

import React, { createContext, useContext, useState } from 'react';

export type HanumRole = 'owner' | 'kasir' | 'supplier' | 'investor';

export interface RoleMeta {
  id: HanumRole;
  label: string;
  shortTag: string;
  defaultRoute: string;
}

export const ROLE_DIRECTORY: Record<HanumRole, RoleMeta> = {
  owner: {
    id: 'owner',
    label: 'Merchant · Owner',
    shortTag: 'Owner',
    defaultRoute: '/app/dashboard',
  },
  kasir: {
    id: 'kasir',
    label: 'Mode Kasir',
    shortTag: 'Kasir',
    defaultRoute: '/kasir',
  },
  supplier: {
    id: 'supplier',
    label: 'Supplier (x402)',
    shortTag: 'Supplier',
    defaultRoute: '/app/supplier',
  },
  investor: {
    id: 'investor',
    label: 'Investor (LP)',
    shortTag: 'LP',
    defaultRoute: '/app/pool',
  },
};

interface RoleContextValue {
  role: HanumRole;
  roleMeta: RoleMeta;
  setRole: (role: HanumRole) => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<HanumRole>('owner');

  return (
    <RoleContext.Provider
      value={{
        role,
        roleMeta: ROLE_DIRECTORY[role],
        setRole,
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
