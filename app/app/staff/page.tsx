'use client';

import React, { useState } from 'react';
import { Check, Info, Minus, ShieldCheck, UserPlus, Users } from 'lucide-react';
import AppShell from '@/components/AppShell';

type StaffRole = 'Owner' | 'Manager' | 'Kasir';

interface StaffMember {
  id: string;
  name: string;
  wallet: string;
  role: StaffRole;
  added: string;
  status: 'Active' | 'Waiting for accept';
}

const INITIAL_STAFF: StaffMember[] = [
  {
    id: '1',
    name: 'You (Warung Bu Sari)',
    wallet: '0x3f9a…c21e',
    role: 'Owner',
    added: 'Oct 1, 2026',
    status: 'Active',
  },
  {
    id: '2',
    name: 'Dewi',
    wallet: '0x71c2…9e04',
    role: 'Manager',
    added: 'Oct 3, 2026',
    status: 'Active',
  },
  {
    id: '3',
    name: 'Raka',
    wallet: '0x5b0e…a17d',
    role: 'Kasir',
    added: 'Nov 12, 2026',
    status: 'Active',
  },
  {
    id: '4',
    name: 'Budi',
    wallet: '0x84aa…11f0',
    role: 'Kasir',
    added: 'Dec 4, 2026',
    status: 'Waiting for accept',
  },
];

const PERMISSION_MATRIX = [
  { action: 'Record QR sales (Mode Kasir)', owner: 'yes', manager: 'yes', kasir: 'yes' },
  { action: 'View shop balance & 30d reports', owner: 'yes', manager: 'yes', kasir: 'no' },
  { action: 'Accept working capital loans', owner: 'yes', manager: 'no', kasir: 'no' },
  { action: 'Pay verified ERC-8004 suppliers', owner: 'yes', manager: 'limit', kasir: 'no' },
  { action: 'Configure x402 Scoped Session caps', owner: 'yes', manager: 'no', kasir: 'no' },
  { action: 'Trigger instant Revoke Kill Switch', owner: 'yes', manager: 'yes', kasir: 'no' },
  { action: 'Add or remove staff wallets', owner: 'yes', manager: 'no', kasir: 'no' },
];

export default function StaffPage() {
  const [members, setMembers] = useState<StaffMember[]>(INITIAL_STAFF);
  const [walletInput, setWalletInput] = useState('');
  const [roleInput, setRoleInput] = useState<'Manager' | 'Kasir'>('Kasir');
  const [notice, setNotice] = useState<string | null>(null);

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = walletInput.trim();
    if (!trimmed) return;
    const short =
      trimmed.length > 12 ? `${trimmed.slice(0, 6)}…${trimmed.slice(-4)}` : trimmed;
    setMembers((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: `Invited ${roleInput}`,
        wallet: short,
        role: roleInput,
        added: 'Today',
        status: 'Waiting for accept',
      },
    ]);
    setWalletInput('');
    setNotice(`Invite queued for ${short} as ${roleInput} (App-Layer RBAC demo).`);
  }

  function handleRemove(id: string) {
    setMembers((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <AppShell
      title="Staff"
      group="My Shop"
      headlineLead="Staff &"
      headlineAccent="Role Permissions."
      subtitle="Invite a manager or cashier by wallet address. Every permission boundary is explicit so cashiers never see shop balances or touch working capital."
    >
      {/* Honest App-Layer RBAC Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#E2E7E4] bg-white px-4 py-3 text-xs text-[#636966]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
        <p>
          <strong className="text-[#151619]">Scope transparency (App-Layer RBAC):</strong>{' '}
          Staff roles control dashboard access and Mode Kasir isolation in the web app.
          On-chain settlement on QDay Aevum Chain <code>44005</code> is enforced per shop
          wallet in <code>SalesLedger.sol</code> and per scoped agent key in{' '}
          <code>AgentSessionVault.sol</code>.
        </p>
      </div>

      {/* Invite Staff Card (Figma 1:333) */}
      <section className="mb-6 rounded-2xl border border-[#E2E7E4] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#151619]">Invite staff</h2>
            <p className="mt-0.5 text-xs text-[#636966]">
              Assign a Manager or Kasir wallet. Every change is logged in the activity trail.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8FAF0] px-2.5 py-1 text-[11px] font-semibold text-[#166534]">
            <ShieldCheck className="h-3.5 w-3.5" /> Owner Authority
          </span>
        </div>

        <form onSubmit={handleInvite} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-7">
            <label className="block text-xs font-medium text-[#636966]">
              Wallet address
            </label>
            <input
              type="text"
              value={walletInput}
              onChange={(e) => setWalletInput(e.target.value)}
              placeholder="0x..."
              className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2.5 font-mono text-sm text-[#151619] placeholder:text-[#9AA09D] focus:border-[#151619] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-[#636966]">Role</label>
            <select
              value={roleInput}
              onChange={(e) => setRoleInput(e.target.value as 'Manager' | 'Kasir')}
              className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2.5 text-sm font-medium text-[#151619] focus:border-[#151619] focus:outline-none"
            >
              <option value="Kasir">Kasir (POS Only)</option>
              <option value="Manager">Manager (Up to $20/day)</option>
            </select>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#151619] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2A2C30] cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Send invite
            </button>
          </div>
        </form>

        {notice && (
          <p className="mt-3 rounded-lg bg-[#E8FAF0] px-3 py-2 text-xs font-medium text-[#166534]">
            {notice}
          </p>
        )}
      </section>

      {/* Active Team Table */}
      <section className="mb-6 overflow-hidden rounded-2xl border border-[#E2E7E4] bg-white">
        <div className="flex items-center justify-between border-b border-[#E8ECE9] px-5 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#636966]" />
            <div>
              <h2 className="text-base font-semibold text-[#151619]">Team</h2>
              <p className="text-xs text-[#636966]">
                People who can open Warung Bu Sari in HanumPay
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-[#7E8582]">{members.length} members</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8ECE9] bg-[#F7F8F9] text-[11px] font-semibold uppercase tracking-wider text-[#7E8582]">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Added</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8ECE9]">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-[#F7F8F9]/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#151619]">{m.name}</p>
                    <p className="font-mono text-xs text-[#7E8582]">{m.wallet}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                        m.role === 'Owner'
                          ? 'bg-[#E8FAF0] text-[#166534]'
                          : m.role === 'Manager'
                            ? 'bg-[#E8EFFE] text-[#2563EB]'
                            : 'bg-[#F7F8F9] text-[#636966] ring-1 ring-[#E2E7E4]'
                      }`}
                    >
                      {m.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#636966]">{m.added}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        m.status === 'Active' ? 'text-[#15803D]' : 'text-[#B45309]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          m.status === 'Active' ? 'bg-[#15803D]' : 'bg-[#D97706]'
                        }`}
                      />
                      {m.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {m.role === 'Owner' ? (
                      <span className="text-xs text-[#9AA09D]">-</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRemove(m.id)}
                        className="rounded-lg border border-[#F3C4C4] bg-white px-2.5 py-1 text-xs font-semibold text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Role Permission Matrix (Figma 1:333) */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E7E4] bg-white">
        <div className="border-b border-[#E8ECE9] px-5 py-4">
          <h2 className="text-base font-semibold text-[#151619]">What each role can do</h2>
          <p className="text-xs text-[#636966]">
            Explicit least-privilege boundaries for daily shop operations and agent controls.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8ECE9] bg-[#F7F8F9] text-[11px] font-semibold uppercase tracking-wider text-[#7E8582]">
              <tr>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3 text-center">Owner</th>
                <th className="px-5 py-3 text-center">Manager</th>
                <th className="px-5 py-3 text-center">Kasir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8ECE9] text-xs">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.action}>
                  <td className="px-5 py-3 font-medium text-[#151619]">{row.action}</td>
                  {(['owner', 'manager', 'kasir'] as const).map((col) => {
                    const val = row[col];
                    return (
                      <td key={col} className="px-5 py-3 text-center">
                        {val === 'yes' ? (
                          <Check className="mx-auto h-4 w-4 text-[#15803D]" />
                        ) : val === 'limit' ? (
                          <span className="font-mono text-[11px] font-semibold text-[#B45309]">
                            Up to $20/day
                          </span>
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-[#C9CDCB]" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
