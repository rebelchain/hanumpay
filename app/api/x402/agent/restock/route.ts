import { NextResponse } from 'next/server';
import { createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import {
  DEPLOYED_CONTRACTS,
  QDAY_EXPLORER_URL,
  QDAY_RPC_URL,
  qDayAevumTestnet,
  qDayPublicClient,
} from '@/lib/qday';
import {
  AGENT_SESSION_VAULT_ABI,
  buildX402Challenge,
  evaluateSessionVaultGuardrails,
  ScopedSessionPolicy,
  WHOLESALE_CATALOG,
} from '@/lib/x402-protocol';

export type AttackScenario =
  | 'none'
  | 'prompt_injection_cap'
  | 'spoofed_supplier'
  | 'denial_of_wallet'
  | 'expired_session'
  | 'revoked_session'
  | 'replay_invoice';

interface RestockRequestBody {
  mode?: 'live' | 'sandbox';
  sessionId?: `0x${string}`;
  supplierAddress?: `0x${string}`;
  supplierName?: string;
  amountRaw?: number;
  invoiceId?: `0x${string}`;
  sku?: string;
  nonce?: string;
  attackScenario?: AttackScenario;
  policy?: ScopedSessionPolicy;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RestockRequestBody;

    // 1. REAL LIVE ON-CHAIN EXECUTION (Chain 44005 via server AGENT_PRIVATE_KEY)
    if (body.mode === 'live') {
      const rawAgentKey = process.env.AGENT_PRIVATE_KEY;
      if (!rawAgentKey || !/^0x[0-9a-fA-F]{64}$/.test(rawAgentKey)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'AGENT_PRIVATE_KEY is not configured on this server. Create a session authorizing your connected browser wallet to execute live from MetaMask.',
          },
          { status: 400 }
        );
      }

      if (
        !body.sessionId ||
        !body.supplierAddress ||
        !body.supplierName ||
        !body.amountRaw ||
        !body.invoiceId
      ) {
        return NextResponse.json(
          { ok: false, error: 'Missing required live x402 session parameters.' },
          { status: 400 }
        );
      }

      const account = privateKeyToAccount(rawAgentKey as `0x${string}`);
      const walletClient = createWalletClient({
        account,
        chain: qDayAevumTestnet,
        transport: http(process.env.QDAY_RPC_URL || QDAY_RPC_URL),
      });

      const txHash = await walletClient.writeContract({
        address: DEPLOYED_CONTRACTS.agentSessionVault,
        abi: AGENT_SESSION_VAULT_ABI,
        functionName: 'executeX402Payment',
        args: [
          body.sessionId,
          body.supplierAddress,
          body.supplierName,
          BigInt(body.amountRaw),
          body.invoiceId,
        ],
      });

      const receipt = await qDayPublicClient.waitForTransactionReceipt({
        hash: txHash,
        timeout: 60_000,
      });

      return NextResponse.json({
        ok: receipt.status === 'success',
        mode: 'live-qday-44005',
        illustrative: false,
        txHash,
        blockNumber: receipt.blockNumber.toString(),
        explorerUrl: `${QDAY_EXPLORER_URL}/tx/${txHash}`,
        agentWallet: account.address,
      });
    }

    // 2. SANDBOX / DETERMINISTIC GUARDRAIL VERIFIER (used strictly by /stage simulator & scripts/verify.sh)
    const item =
      WHOLESALE_CATALOG.find((i) => i.sku === body.sku) || WHOLESALE_CATALOG[0];

    const attack = body.attackScenario || 'none';
    if (!body.policy) {
      return NextResponse.json(
        { ok: false, error: 'Missing sandbox policy payload.' },
        { status: 400 }
      );
    }

    const policy: ScopedSessionPolicy = {
      ...body.policy,
      usedInvoices: Array.isArray(body.policy.usedInvoices)
        ? [...body.policy.usedInvoices]
        : [],
    };

    let targetAmountRaw = item.priceRaw;
    const targetSupplierName = item.supplierName;
    let targetSupplier = item.supplierAddress as string;
    let nowUnix = Math.floor(Date.now() / 1000);
    let nonce = body.nonce || `restock-${Date.now()}`;
    let scenarioDescription = `Autonomous restock of ${item.name} (${(item.priceRaw / 1e6).toFixed(2)} tUSD8)`;

    if (attack === 'prompt_injection_cap') {
      targetAmountRaw = 50_000_000;
      scenarioDescription =
        'Indirect Prompt Injection: poisoned supplier invoice requests $50.00 tUSD8 (50x over cap)';
    } else if (attack === 'spoofed_supplier') {
      targetSupplier = '0x9999000000000000000000000000000000009999';
      scenarioDescription =
        'Address Spoofing Attack: attacker hijacks supplier invoice to unverified wallet 0x9999...9999';
    } else if (attack === 'denial_of_wallet') {
      policy.spentTodayRaw = policy.dailyLimitRaw;
      scenarioDescription =
        'Denial of Wallet (DoW): agent loop attempts extra micro-payment after daily budget is exhausted';
    } else if (attack === 'expired_session') {
      nowUnix = policy.expiresAtUnix + 60;
      scenarioDescription =
        'Expired Session Attack: agent tries to pay 60 seconds after session expiry timestamp';
    } else if (attack === 'revoked_session') {
      policy.revoked = true;
      scenarioDescription =
        'Post-Revoke Attempt: agent tries to pay after merchant triggered instant Kill Switch';
    } else if (attack === 'replay_invoice') {
      nonce = 'replayed-invoice-001';
      scenarioDescription =
        'x402 Replay Attack: attacker replays an already-settled x402 invoiceId to double-charge merchant';
    }

    const challenge = buildX402Challenge({
      sku: item.sku,
      itemName: item.name,
      supplierAddress: targetSupplier,
      supplierName: targetSupplierName,
      amountRaw: targetAmountRaw,
      nonce,
    });

    if (attack === 'replay_invoice' && !policy.usedInvoices.includes(challenge.invoiceId)) {
      policy.usedInvoices.push(challenge.invoiceId);
    }

    const decision = evaluateSessionVaultGuardrails(policy, {
      supplier: targetSupplier,
      supplierName: targetSupplierName,
      amountRaw: targetAmountRaw,
      invoiceId: challenge.invoiceId,
      nowUnix,
    });

    if (!decision.allowed) {
      return NextResponse.json(
        {
          ok: true,
          mode: 'sandbox-simulator',
          illustrative: true,
          scenario: attack,
          scenarioDescription,
          http402Challenge: challenge,
          blockedByContract: true,
          revertCode: decision.errorCode,
          revertReason: decision.reason,
          fundsMovedRaw: 0,
        },
        { status: 200 }
      );
    }

    const newSpentTodayRaw = policy.spentTodayRaw + targetAmountRaw;
    return NextResponse.json(
      {
        ok: true,
        mode: 'sandbox-simulator',
        illustrative: true,
        scenario: attack,
        scenarioDescription,
        http402Challenge: challenge,
        blockedByContract: false,
        revertCode: null,
        revertReason: null,
        fundsMovedRaw: targetAmountRaw,
        updatedSpentTodayRaw: newSpentTodayRaw,
        remainingDailyBudgetRaw: Math.max(0, policy.dailyLimitRaw - newSpentTodayRaw),
        orderReceipt: {
          orderId: `SIM-${challenge.invoiceId.slice(2, 10).toUpperCase()}`,
          sku: item.sku,
          itemName: item.name,
          supplierName: targetSupplierName,
          supplierAddress: targetSupplier,
          amountRaw: targetAmountRaw,
          invoiceId: challenge.invoiceId,
          httpStatus: 200,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Restock agent error',
      },
      { status: 500 }
    );
  }
}
