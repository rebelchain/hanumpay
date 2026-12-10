'use client';

import React from 'react';
import { ChevronDown, Wallet } from 'lucide-react';
import {
  DEPLOYED_CONTRACTS,
  OFFICIAL_AEVUM_ERC8004_ADDRESS,
  QDAY_CHAIN_ID,
  QDAY_EXPLORER_URL,
  shortenAddress,
  TUSD8_CONTRACT,
} from '@/lib/qday-constants';
import { COPY } from '../copy';

export function WorkspaceTopBar(props: {
  group: string;
  page: string;
  secondsSinceUpdate: number;
  walletConnected: boolean;
  walletAddress: `0x${string}` | null;
  walletConnecting: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const {
    group,
    page,
    secondsSinceUpdate,
    walletConnected,
    walletAddress,
    walletConnecting,
    onConnect,
    onDisconnect,
  } = props;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEEF0] pb-4">
      <div className="flex items-center gap-2 text-sm text-[#5B636C]">
        <span>{group}</span>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-[#15171A]">{page}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs text-[#5B636C] tabular-nums">
          {COPY.header.updatedSecondsAgo(secondsSinceUpdate)}
        </span>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEEF0] bg-white px-3 py-1 text-xs font-medium text-[#15171A]">
          <span className="h-2 w-2 rounded-full bg-[#16733F]" />
          {COPY.header.networkPill}
        </span>

        {walletConnected && walletAddress ? (
          <button
            type="button"
            onClick={onDisconnect}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEEF0] bg-white px-3.5 py-1 text-xs font-medium text-[#15171A] hover:bg-[#ECEEF0]/60 cursor-pointer"
          >
            <span className="font-mono">{shortenAddress(walletAddress)}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={walletConnecting}
            onClick={onConnect}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#2448D8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D3BB8] disabled:opacity-60 cursor-pointer"
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>
              {walletConnecting
                ? COPY.header.connectingWallet
                : COPY.header.connectWallet}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

export function TechnicalDetailsDrawer(props: { raw402Payload?: string | null }) {
  const { raw402Payload } = props;

  return (
    <details className="group rounded-[24px] border border-[#ECEEF0] bg-white px-5 py-4 text-xs text-[#5B636C] shadow-[0_20px_40px_-30px_rgba(21,23,26,0.35)]">
      <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#15171A]">
        <span>{COPY.technical.summary}</span>
        <ChevronDown className="h-4 w-4 text-[#5B636C] transition-transform group-open:rotate-180" />
      </summary>

      <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[#ECEEF0] pt-4 sm:grid-cols-2">
        <div className="rounded-[16px] bg-[#EEF0F2] p-3">
          <p className="text-[#5B636C]">{COPY.technical.vaultLabel}</p>
          <a
            href={`${QDAY_EXPLORER_URL}/address/${DEPLOYED_CONTRACTS.agentSessionVault}`}
            target="_blank"
            rel="noreferrer"
            className="mt-0.5 block font-mono text-[#15171A] underline break-all"
          >
            {DEPLOYED_CONTRACTS.agentSessionVault}
          </a>
        </div>

        <div className="rounded-[16px] bg-[#EEF0F2] p-3">
          <p className="text-[#5B636C]">{COPY.technical.erc8004Label}</p>
          <a
            href={`${QDAY_EXPLORER_URL}/address/${DEPLOYED_CONTRACTS.erc8004}`}
            target="_blank"
            rel="noreferrer"
            className="mt-0.5 block font-mono text-[#15171A] underline break-all"
          >
            {DEPLOYED_CONTRACTS.erc8004}
          </a>
        </div>

        <div className="rounded-[16px] bg-[#EEF0F2] p-3">
          <p className="text-[#5B636C]">{COPY.technical.officialRegistryLabel}</p>
          <p className="mt-0.5 font-mono text-[#15171A] break-all">
            {OFFICIAL_AEVUM_ERC8004_ADDRESS}
          </p>
        </div>

        <div className="rounded-[16px] bg-[#EEF0F2] p-3">
          <p className="text-[#5B636C]">{COPY.technical.assetLabel}</p>
          <p className="mt-0.5 font-mono text-[#15171A] break-all">
            {TUSD8_CONTRACT.address}
          </p>
          <p className="mt-1 text-[11px] text-[#5B636C]">
            {COPY.technical.networkLabel}: {QDAY_CHAIN_ID}
          </p>
        </div>
      </div>

      {raw402Payload && (
        <div className="mt-3 rounded-[16px] bg-[#15171A] p-3.5 text-[#ECEEF0]">
          <p className="mb-1.5 text-[11px] text-[#7EE2A8]">
            {COPY.technical.raw402Label}
          </p>
          <pre className="max-h-48 overflow-auto font-mono text-[11px] leading-relaxed">
            {raw402Payload}
          </pre>
        </div>
      )}
    </details>
  );
}
