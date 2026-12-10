import { NextResponse } from 'next/server';
import { createPublicClient, http } from 'viem';
import {
  QDAY_CHAIN_ID,
  QDAY_EXPLORER_URL,
  QDAY_RPC_URL,
} from '@/lib/qday-constants';
import {
  buildX402Challenge,
  getSupplierCatalogEntry,
  PAK_JOKO_SUPPLIER_ADDRESS,
} from '@/lib/x402-protocol';

interface XPaymentProof {
  mode: 'live' | 'demo';
  txHash?: `0x${string}`;
  invoiceId: string;
  sessionId: string;
  supplier: string;
  supplierName: string;
  amountRaw: number;
}

function parsePaymentHeader(rawHeader: string): XPaymentProof | null {
  try {
    const decoded = rawHeader.trim().startsWith('{')
      ? rawHeader
      : Buffer.from(rawHeader, 'base64').toString('utf8');
    const parsed = JSON.parse(decoded) as XPaymentProof;
    if (!parsed || !parsed.invoiceId || !parsed.supplier || !parsed.amountRaw) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    // Only supplier, sku, and nonce are read; any client price or payee override is ignored.
    const body = (await request.json().catch(() => ({}))) as {
      supplier?: string;
      sku?: string;
      nonce?: string;
    };

    const requestedSupplier =
      typeof body.supplier === 'string' && body.supplier.trim().length > 0
        ? body.supplier.trim()
        : PAK_JOKO_SUPPLIER_ADDRESS;

    const supplierEntry = getSupplierCatalogEntry(requestedSupplier);
    if (!supplierEntry) {
      return NextResponse.json(
        { error: 'Supplier has no catalog' },
        { status: 404 }
      );
    }

    const item = body.sku
      ? supplierEntry.items.find((i) => i.sku === body.sku)
      : undefined;
    if (!item) {
      return NextResponse.json(
        { error: 'Unknown SKU for this supplier' },
        { status: 400 }
      );
    }

    const amountRaw = Number(item.priceRaw);
    const supplierAddress = supplierEntry.address;

    const challenge = buildX402Challenge({
      sku: item.sku,
      skuCode: item.skuCode,
      itemName: item.name,
      supplierAddress,
      supplierName: supplierEntry.handle,
      amountRaw: item.priceRaw,
      nonce: body.nonce,
    });

    const paymentHeader = request.headers.get('x-payment');

    // Step 1 of HTTP x402: No payment proof -> return 402 Payment Required at catalog price
    if (!paymentHeader) {
      return NextResponse.json(
        {
          ok: false,
          status: 402,
          error: 'Payment Required',
          x402: challenge,
        },
        {
          status: 402,
          headers: {
            'WWW-Authenticate': `x402 network="qday-aevum-${QDAY_CHAIN_ID}", asset="${challenge.asset}", amount="${challenge.maxAmountRequired}"`,
            'X-402-Version': '1',
          },
        }
      );
    }

    // Step 2 of HTTP x402: Validate X-PAYMENT header
    const proof = parsePaymentHeader(paymentHeader);
    if (!proof) {
      return NextResponse.json(
        {
          ok: false,
          status: 402,
          error: 'Malformed X-PAYMENT proof header',
          x402: challenge,
        },
        { status: 402 }
      );
    }

    // Live mode: verify transaction receipt on QDay Aevum Chain 44005
    if (proof.mode === 'live') {
      if (!proof.txHash || !/^0x[0-9a-fA-F]{64}$/.test(proof.txHash)) {
        return NextResponse.json(
          {
            ok: false,
            status: 402,
            error: 'Invalid or missing Chain 44005 txHash in X-PAYMENT proof',
            x402: challenge,
          },
          { status: 402 }
        );
      }

      const client = createPublicClient({
        transport: http(process.env.QDAY_RPC_URL || QDAY_RPC_URL),
      });

      try {
        const receipt = await client.getTransactionReceipt({
          hash: proof.txHash,
        });

        if (receipt.status !== 'success') {
          return NextResponse.json(
            {
              ok: false,
              status: 402,
              error: 'On-chain transaction reverted on Chain 44005',
              txHash: proof.txHash,
              x402: challenge,
            },
            { status: 402 }
          );
        }

        return NextResponse.json(
          {
            ok: true,
            status: 200,
            mode: 'live-qday-44005',
            illustrative: false,
            order: {
              orderId: `ORD-${proof.invoiceId.slice(2, 10).toUpperCase()}`,
              sku: item.sku,
              skuCode: item.skuCode,
              itemName: item.name,
              supplierName: supplierEntry.handle,
              supplierAddress,
              amountRaw,
              asset: 'tUSD8',
              settledOnChain: true,
              txHash: proof.txHash,
              blockNumber: receipt.blockNumber.toString(),
              explorerUrl: `${QDAY_EXPLORER_URL}/tx/${proof.txHash}`,
            },
          },
          { status: 200 }
        );
      } catch {
        return NextResponse.json(
          {
            ok: false,
            status: 402,
            error: 'Transaction receipt not found on QDay Aevum Chain 44005',
            txHash: proof.txHash,
            x402: challenge,
          },
          { status: 402 }
        );
      }
    }

    // Zero-wallet demo mode (explicitly labeled illustrative)
    if (proof.mode === 'demo' && proof.invoiceId === challenge.invoiceId) {
      return NextResponse.json(
        {
          ok: true,
          status: 200,
          mode: 'demo-seeded',
          illustrative: true,
          order: {
            orderId: `DEMO-${proof.invoiceId.slice(2, 10).toUpperCase()}`,
            sku: item.sku,
            skuCode: item.skuCode,
            itemName: item.name,
            supplierName: supplierEntry.handle,
            supplierAddress,
            amountRaw,
            asset: 'tUSD8',
            settledOnChain: false,
            txHash: proof.txHash || null,
            note: 'Zero-wallet Demo Mode (seeded deterministic verification).',
          },
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        status: 402,
        error: 'X-PAYMENT proof invoiceId mismatch',
        x402: challenge,
      },
      { status: 402 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected x402 supplier error',
      },
      { status: 500 }
    );
  }
}
