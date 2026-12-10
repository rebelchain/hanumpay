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
  getSupplierCatalogEntry,
  PAK_JOKO_SUPPLIER_ADDRESS,
  ScopedSessionPolicy,
  X402PaymentChallenge,
} from '@/lib/x402-protocol';
import { POST as postSupplierOrder } from '@/app/api/x402/supplier/order/route';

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
  supplier?: `0x${string}`;
  supplierAddress?: `0x${string}`;
  supplierName?: string;
  sku?: string;
  nonce?: string;
  attackScenario?: AttackScenario;
  policy?: ScopedSessionPolicy;
}

async function fetchSupplier402ChallengeServerToServer(
  requestUrl: string,
  payload: { supplier: string; sku: string; nonce: string }
): Promise<{ status: number; json: { error?: string; x402?: X402PaymentChallenge } }> {
  const endpointUrl = new URL('/api/x402/supplier/order', requestUrl).toString();
  try {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    const json = (await res.json()) as { error?: string; x402?: X402PaymentChallenge };
    return { status: res.status, json };
  } catch {
    // Direct in-process fallback when loopback HTTP is unavailable in serverless runtimes
    const syntheticReq = new Request(endpointUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const res = await postSupplierOrder(syntheticReq);
    const json = (await res.json()) as { error?: string; x402?: X402PaymentChallenge };
    return { status: res.status, json };
  }
}

async function confirmSupplierOrderServerToServer(
  requestUrl: string,
  payload: { supplier: string; sku: string; nonce: string },
  paymentHeaderBase64: string
): Promise<{ status: number; json: Record<string, unknown> }> {
  const endpointUrl = new URL('/api/x402/supplier/order', requestUrl).toString();
  try {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-payment': paymentHeaderBase64,
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    const json = (await res.json()) as Record<string, unknown>;
    return { status: res.status, json };
  } catch {
    const syntheticReq = new Request(endpointUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-payment': paymentHeaderBase64,
      },
      body: JSON.stringify(payload),
    });
    const res = await postSupplierOrder(syntheticReq);
    const json = (await res.json()) as Record<string, unknown>;
    return { status: res.status, json };
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RestockRequestBody;
    const attack = body.attackScenario || 'none';

    // 1. LIVE ON-CHAIN EXECUTION (Chain 44005 via server AGENT_PRIVATE_KEY)
    // Client-sent amountRaw/invoiceId are never read; price comes strictly from supplier's 402 challenge.
    if (body.mode === 'live') {
      const rawAgentKey = process.env.AGENT_PRIVATE_KEY;
      if (!rawAgentKey || !/^0x[0-9a-fA-F]{64}$/.test(rawAgentKey)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'AGENT_PRIVATE_KEY is not configured on this server. Create a card held by your connected wallet to sign directly.',
          },
          { status: 400 }
        );
      }

      const supplierAddr = body.supplier || body.supplierAddress;
      if (!body.sessionId || !supplierAddr || !body.sku) {
        return NextResponse.json(
          { ok: false, error: 'Missing required sessionId, supplier, or sku.' },
          { status: 400 }
        );
      }

      const nonce = body.nonce || `agent-${Date.now()}`;
      const quoteRes = await fetchSupplier402ChallengeServerToServer(
        request.url,
        {
          supplier: supplierAddr,
          sku: body.sku,
          nonce,
        }
      );

      const challenge = quoteRes.json.x402;
      if (quoteRes.status !== 402 || !challenge) {
        return NextResponse.json(
          {
            ok: false,
            error:
              quoteRes.json.error ||
              'Failed to obtain HTTP 402 challenge from supplier.',
          },
          { status: quoteRes.status === 404 ? 404 : 400 }
        );
      }

      const challengeAmount = BigInt(challenge.maxAmountRequired);
      const challengeSupplier = challenge.payTo as `0x${string}`;
      const challengeInvoiceId = challenge.invoiceId;
      const challengeSupplierName = challenge.supplierName;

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
          challengeSupplier,
          challengeSupplierName,
          challengeAmount,
          challengeInvoiceId,
        ],
      });

      const receipt = await qDayPublicClient.waitForTransactionReceipt({
        hash: txHash,
        timeout: 60_000,
      });

      const proofBase64 = Buffer.from(
        JSON.stringify({
          mode: 'live',
          txHash,
          invoiceId: challengeInvoiceId,
          sessionId: body.sessionId,
          supplier: challengeSupplier,
          supplierName: challengeSupplierName,
          amountRaw: Number(challengeAmount),
        })
      ).toString('base64');

      const confirmRes = await confirmSupplierOrderServerToServer(
        request.url,
        { supplier: challengeSupplier, sku: body.sku, nonce },
        proofBase64
      );

      return NextResponse.json({
        ok: receipt.status === 'success',
        mode: 'live-qday-44005',
        illustrative: false,
        txHash,
        invoiceId: challengeInvoiceId,
        amountRaw: Number(challengeAmount),
        blockNumber: receipt.blockNumber.toString(),
        explorerUrl: `${QDAY_EXPLORER_URL}/tx/${txHash}`,
        agentWallet: account.address,
        order: confirmRes.json.order ?? null,
      });
    }

    // 2. SANDBOX / DETERMINISTIC GUARDRAIL VERIFIER (used by /stage simulator & scripts/verify.sh)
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

    const defaultSupplierEntry = getSupplierCatalogEntry(
      PAK_JOKO_SUPPLIER_ADDRESS
    )!;
    const requestedSupplierEntry =
      getSupplierCatalogEntry(
        body.supplier || body.supplierAddress || policy.allowedSupplier
      ) ?? defaultSupplierEntry;

    const sku = body.sku || 'OIL-2L-CASE';
    const item =
      requestedSupplierEntry.items.find((i) => i.sku === sku) ??
      requestedSupplierEntry.items[0];

    let nonce = body.nonce || `restock-${Date.now()}`;
    let nowUnix = Math.floor(Date.now() / 1000);

    // Normal non-attack path: fetch real 402 challenge from supplier route, ignoring client amountRaw
    if (attack === 'none') {
      const quoteRes = await fetchSupplier402ChallengeServerToServer(
        request.url,
        {
          supplier: requestedSupplierEntry.address,
          sku: item.sku,
          nonce,
        }
      );
      const challenge = quoteRes.json.x402;
      if (quoteRes.status !== 402 || !challenge) {
        return NextResponse.json(
          {
            ok: false,
            error:
              quoteRes.json.error ||
              'Supplier order endpoint did not issue HTTP 402 challenge.',
          },
          { status: 400 }
        );
      }

      const challengeAmountRaw = Number(challenge.maxAmountRequired);
      const decision = evaluateSessionVaultGuardrails(policy, {
        supplier: challenge.payTo,
        supplierName: challenge.supplierName,
        amountRaw: challengeAmountRaw,
        invoiceId: challenge.invoiceId,
        nowUnix,
      });

      const scenarioDescription = `Autonomous restock of ${item.name} (${(challengeAmountRaw / 1e6).toFixed(2)} tUSD8)`;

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

      const newSpentTodayRaw = policy.spentTodayRaw + challengeAmountRaw;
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
          fundsMovedRaw: challengeAmountRaw,
          updatedSpentTodayRaw: newSpentTodayRaw,
          remainingDailyBudgetRaw: Math.max(
            0,
            policy.dailyLimitRaw - newSpentTodayRaw
          ),
          orderReceipt: {
            orderId: `SIM-${challenge.invoiceId.slice(2, 10).toUpperCase()}`,
            sku: item.sku,
            itemName: item.name,
            supplierName: challenge.supplierName,
            supplierAddress: challenge.payTo,
            amountRaw: challengeAmountRaw,
            invoiceId: challenge.invoiceId,
            httpStatus: 200,
          },
        },
        { status: 200 }
      );
    }

    // Named adversarial attack scenarios (expected to revert deterministically)
    let targetAmountRaw = Number(item.priceRaw);
    const targetSupplierName = requestedSupplierEntry.handle;
    let targetSupplier: string = requestedSupplierEntry.address;
    let scenarioDescription = `Adversarial probe on ${item.name}`;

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
      skuCode: item.skuCode,
      itemName: item.name,
      supplierAddress: targetSupplier,
      supplierName: targetSupplierName,
      amountRaw: targetAmountRaw,
      nonce,
    });

    if (
      attack === 'replay_invoice' &&
      !policy.usedInvoices.includes(challenge.invoiceId)
    ) {
      policy.usedInvoices.push(challenge.invoiceId);
    }

    const decision = evaluateSessionVaultGuardrails(policy, {
      supplier: targetSupplier,
      supplierName: targetSupplierName,
      amountRaw: targetAmountRaw,
      invoiceId: challenge.invoiceId,
      nowUnix,
    });

    return NextResponse.json(
      {
        ok: true,
        mode: 'sandbox-simulator',
        illustrative: true,
        scenario: attack,
        scenarioDescription,
        http402Challenge: challenge,
        blockedByContract: !decision.allowed,
        revertCode: decision.errorCode,
        revertReason: decision.reason,
        fundsMovedRaw: decision.allowed ? targetAmountRaw : 0,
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
