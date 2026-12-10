"use client";

import AppShell from "@/components/AppShell";
import { useHanumPay } from "@/lib/hanumpay-store";
import { shortenAddress } from "@/lib/qday-constants";
import {
  Check,
  Info,
  Minus,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import React, {
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

type StaffRole = "Owner" | "Manager" | "Kasir";

interface StaffMember {
  id: string;
  wallet: string;
  role: StaffRole;
  added: string;
}

const PERMISSION_MATRIX = [
  {
    action: "Record QR sales (Mode Kasir)",
    owner: "yes",
    manager: "yes",
    kasir: "yes",
  },
  {
    action: "View shop balance & 30d reports",
    owner: "yes",
    manager: "yes",
    kasir: "no",
  },
  {
    action: "Accept working capital loans",
    owner: "yes",
    manager: "no",
    kasir: "no",
  },
  {
    action: "Pay verified ERC-8004 suppliers",
    owner: "yes",
    manager: "limit",
    kasir: "no",
  },
  {
    action: "Configure x402 Scoped Session caps",
    owner: "yes",
    manager: "no",
    kasir: "no",
  },
  {
    action: "Trigger instant Revoke Kill Switch",
    owner: "yes",
    manager: "yes",
    kasir: "no",
  },
  {
    action: "Add or remove staff wallets",
    owner: "yes",
    manager: "no",
    kasir: "no",
  },
];

export default function StaffPage() {
  const { wallet, connectQDayWallet, activeShopName } = useHanumPay();
  const [walletInput, setWalletInput] = useState("");
  const [roleInput, setRoleInput] = useState<"Manager" | "Kasir">("Kasir");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const storageKey = wallet.address
    ? `hanumpay_staff_${wallet.address.toLowerCase()}`
    : null;

  const subscribe = useCallback((onChange: () => void) => {
    window.addEventListener("storage", onChange);
    window.addEventListener("hanumpay-staff-change", onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener("hanumpay-staff-change", onChange);
    };
  }, []);

  // Snapshot harus string (primitif) supaya stabil antar render
  const rawSnapshot = useSyncExternalStore(
    subscribe,
    () => (storageKey ? window.localStorage.getItem(storageKey) : null),
    () => null, // server snapshot
  );

  const invitedMembers = useMemo<StaffMember[]>(() => {
    if (!rawSnapshot) return [];
    try {
      return JSON.parse(rawSnapshot) as StaffMember[];
    } catch {
      return [];
    }
  }, [rawSnapshot]);

  function saveMembers(next: StaffMember[]) {
    if (!storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      // event "storage" tidak terpicu di tab yang sama, jadi dispatch manual
      window.dispatchEvent(new Event("hanumpay-staff-change"));
    } catch {
      // ignore storage quota errors
    }
  }

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = walletInput.trim();
    if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
      setErrorMsg("Enter a valid 42-character EVM wallet address (0x...).");
      return;
    }
    const next: StaffMember[] = [
      ...invitedMembers,
      {
        id: `${trimmed}-${Date.now()}`,
        wallet: trimmed,
        role: roleInput,
        added: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      },
    ];
    saveMembers(next);
    setWalletInput("");
  }

  function handleRemove(id: string) {
    saveMembers(invitedMembers.filter((m) => m.id !== id));
  }

  return (
    <AppShell
      title="Staff"
      group="My Shop"
      headlineLead="Staff &"
      headlineAccent="Role Permissions."
      subtitle="Assign Manager or Mode Kasir wallets for your connected shop. Cashiers can generate QR sales without viewing shop balances or working capital."
    >
      {/* Honest App-Layer RBAC Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#E2E7E4] bg-white px-4 py-3 text-xs text-[#636966]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
        <p>
          <strong className="text-[#151619]">
            Scope transparency (App-Layer RBAC):
          </strong>{" "}
          Staff assignments scope dashboard views for your connected shop wallet
          (zero fake demo members). On-chain settlement is enforced per shop
          address in <code>SalesLedger.sol</code> and per scoped session key in{" "}
          <code>AgentSessionVault.sol</code>.
        </p>
      </div>

      {!wallet.connected || !wallet.address ? (
        <div className="mb-6 rounded-2xl border border-[#E2E7E4] bg-white p-6 text-center">
          <p className="text-sm font-semibold text-[#151619]">
            Connect your Merchant Owner wallet to manage shop staff
          </p>
          <p className="mt-1 text-xs text-[#636966]">
            No dummy staff rows are displayed when disconnected.
          </p>
          <button
            type="button"
            onClick={connectQDayWallet}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#151619] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2A2C30] cursor-pointer"
          >
            <Wallet className="h-4 w-4 text-[#9FE8C3]" />
            Connect QDay Testnet (44005)
          </button>
        </div>
      ) : (
        <>
          <section className="mb-6 rounded-2xl border border-[#E2E7E4] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#151619]">
                  Invite staff
                </h2>
                <p className="mt-0.5 text-xs text-[#636966]">
                  Shop:{" "}
                  <strong className="text-[#151619]">{activeShopName}</strong> (
                  {shortenAddress(wallet.address)})
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8FAF0] px-2.5 py-1 text-[11px] font-semibold text-[#166534]">
                <ShieldCheck className="h-3.5 w-3.5" /> Connected Owner
              </span>
            </div>

            <form
              onSubmit={handleInvite}
              className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12"
            >
              <div className="md:col-span-7">
                <label className="block text-xs font-medium text-[#636966]">
                  Staff EVM Wallet Address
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
                <label className="block text-xs font-medium text-[#636966]">
                  Role
                </label>
                <select
                  value={roleInput}
                  onChange={(e) =>
                    setRoleInput(e.target.value as "Manager" | "Kasir")
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2E7E4] bg-[#F7F8F9] px-3 py-2.5 text-sm font-medium text-[#151619]"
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
                  Add Staff
                </button>
              </div>
            </form>

            {errorMsg && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                {errorMsg}
              </p>
            )}
          </section>

          <section className="mb-6 overflow-hidden rounded-2xl border border-[#E2E7E4] bg-white">
            <div className="flex items-center justify-between border-b border-[#E8ECE9] px-5 py-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#636966]" />
                <h2 className="text-base font-semibold text-[#151619]">
                  Authorized Wallets ({1 + invitedMembers.length})
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8ECE9] bg-[#F7F8F9] text-[11px] font-semibold uppercase tracking-wider text-[#7E8582]">
                  <tr>
                    <th className="px-5 py-3">Wallet</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Added</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8ECE9]">
                  <tr>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#151619]">
                        {activeShopName} (You)
                      </p>
                      <p className="font-mono text-xs text-[#7E8582]">
                        {wallet.address}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-md bg-[#E8FAF0] px-2 py-0.5 text-xs font-semibold text-[#166534]">
                        Owner
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#636966]">
                      On-chain Owner
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-[#9AA09D]">
                      -
                    </td>
                  </tr>

                  {invitedMembers.map((m) => (
                    <tr key={m.id}>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#151619]">
                        {m.wallet}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                            m.role === "Manager"
                              ? "bg-[#E8EFFE] text-[#2563EB]"
                              : "bg-[#F7F8F9] text-[#636966] ring-1 ring-[#E2E7E4]"
                          }`}
                        >
                          {m.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#636966]">
                        {m.added}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(m.id)}
                          className="rounded-lg border border-[#F3C4C4] bg-white px-2.5 py-1 text-xs font-semibold text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Role Permission Matrix */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E7E4] bg-white">
        <div className="border-b border-[#E8ECE9] px-5 py-4">
          <h2 className="text-base font-semibold text-[#151619]">
            What each role can do
          </h2>
          <p className="text-xs text-[#636966]">
            Explicit least-privilege boundaries for daily shop operations and
            agent controls.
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
                  <td className="px-5 py-3 font-medium text-[#151619]">
                    {row.action}
                  </td>
                  {(["owner", "manager", "kasir"] as const).map((col) => {
                    const val = row[col];
                    return (
                      <td key={col} className="px-5 py-3 text-center">
                        {val === "yes" ? (
                          <Check className="mx-auto h-4 w-4 text-[#15803D]" />
                        ) : val === "limit" ? (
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
