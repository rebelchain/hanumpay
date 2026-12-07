import { NextResponse } from 'next/server';
import {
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
  sku?: string;
  nonce?: string;
  attackScenario?: AttackScenario;
  policy: ScopedSessionPolicy;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RestockRequestBody;
    const item =
      WHOLESALE_CATALOG.find((i) => i.sku === body.sku) || WHOLESALE_CATALOG[0];

    const attack = body.attackScenario || 'none';
    const policy: ScopedSessionPolicy = {
      ...body.policy,
      usedInvoices: Array.isArray(body.policy?.usedInvoices)
        ? [...body.policy.usedInvoices]
        : [],
    };

    // Determine effective invoice parameters based on normal vs adversarial scenario
    let targetAmountRaw = item.priceRaw;
    let targetSupplier = item.supplierAddress as string;
    let targetSupplierName = item.supplierName;
    let nowUnix = Math.floor(Date.now() / 1000);
    let nonce = body.nonce || `restock-${Date.now()}`;
    let scenarioDescription = `Autonomous restock of ${item.name} (${(item.priceRaw / 1e6).toFixed(2)} tUSD8)`;

    if (attack === 'prompt_injection_cap') {
      targetAmountRaw = 50_000_000; // $50.00 tUSD8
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

    // Step 1: Receive HTTP 402 Payment Required challenge from supplier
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

    // Step 2: Deterministic AgentSessionVault guardrail verification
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
          mode: 'demo-seeded',
          illustrative: true,
          scenario: attack,
          scenarioDescription,
          http402Challenge: challenge,
          blockedByContract: true,
          revertCode: decision.errorCode,
          revertReason: decision.reason,
          fundsMovedRaw: 0,
          steps: [
            {
              step: 1,
              label: 'Request wholesale supplier endpoint',
              status: 'done',
              detail: `POST /api/x402/supplier/order (${item.sku})`,
            },
            {
              step: 2,
              label: 'HTTP 402 Payment Required received',
              status: 'done',
              detail: `Invoice ${(targetAmountRaw / 1e6).toFixed(2)} tUSD8 -> ${targetSupplier.slice(0, 10)}...`,
            },
            {
              step: 3,
              label: 'AgentSessionVault.sol invariant check',
              status: 'blocked',
              detail: `REVERT ${decision.errorCode}: ${decision.reason}`,
            },
            {
              step: 4,
              label: 'tUSD8 settlement halted',
              status: 'blocked',
              detail: '0.00 tUSD8 moved. Merchant working capital protected.',
            },
          ],
        },
        { status: 200 }
      );
    }

    // Allowed: return verified 402 -> Vault -> 200 OK trace
    const newSpentTodayRaw = policy.spentTodayRaw + targetAmountRaw;
    return NextResponse.json(
      {
        ok: true,
        mode: 'demo-seeded',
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
          orderId: `X402-${challenge.invoiceId.slice(2, 10).toUpperCase()}`,
          sku: item.sku,
          itemName: item.name,
          supplierName: targetSupplierName,
          supplierAddress: targetSupplier,
          amountRaw: targetAmountRaw,
          invoiceId: challenge.invoiceId,
          httpStatus: 200,
        },
        steps: [
          {
            step: 1,
            label: 'Request wholesale supplier endpoint',
            status: 'done',
            detail: `POST /api/x402/supplier/order (${item.sku})`,
          },
          {
            step: 2,
            label: 'HTTP 402 Payment Required received',
            status: 'done',
            detail: `x402 invoice ${(targetAmountRaw / 1e6).toFixed(2)} tUSD8 to ${targetSupplierName}`,
          },
          {
            step: 3,
            label: 'AgentSessionVault.sol invariant check passed',
            status: 'done',
            detail: 'Per-tx cap, daily cap, expiry, ERC-8004 CoP, and kill-switch verified.',
          },
          {
            step: 4,
            label: 'HTTP 200 OK order confirmed',
            status: 'done',
            detail: `Settled ${(targetAmountRaw / 1e6).toFixed(2)} tUSD8; remaining daily budget ${((policy.dailyLimitRaw - newSpentTodayRaw) / 1e6).toFixed(2)} tUSD8.`,
          },
        ],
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
