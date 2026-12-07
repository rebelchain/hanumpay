#!/usr/bin/env bash
set -euo pipefail

RPC_URL="${QDAY_RPC_URL:-https://rpc-test.qday.info}"
APP_URL="${APP_URL:-http://127.0.0.1:3000}"

PASS=0
TOTAL=0

check() {
  local name="$1"
  local ok="$2"
  TOTAL=$((TOTAL + 1))
  if [ "$ok" = "true" ]; then
    PASS=$((PASS + 1))
    echo "[PASS] $name"
  else
    echo "[FAIL] $name"
  fi
}

echo "=== HanumPay Live & Protocol Verifier ==="
echo "RPC_URL: $RPC_URL"
echo "APP_URL: $APP_URL"
echo ""

# 1. QDay Aevum Chain ID = 0xabe5 (44005)
CHAIN_RESP=$(curl -sS -m 15 "$RPC_URL" -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}' || true)
if echo "$CHAIN_RESP" | grep -qi '"result":"0xabe5"'; then
  check "QDay Aevum RPC chainId is 0xabe5 (44005)" "true"
else
  check "QDay Aevum RPC chainId is 0xabe5 (44005)" "false"
fi

# 2. Official tUSD8 bytecode on Chain 44005
TUSD8_CODE=$(curl -sS -m 15 "$RPC_URL" -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"eth_getCode","params":["0x456569838f1d43009A91ebA4263147Afd7233483","latest"]}' || true)
if echo "$TUSD8_CODE" | grep -q '"result":"0x60'; then
  check "Official tUSD8 contract holds live bytecode on Chain 44005" "true"
else
  check "Official tUSD8 contract holds live bytecode on Chain 44005" "false"
fi

# 3. Official Aevum ERC-8004 Identity Registry bytecode on Chain 44005
ERC8004_OFF=$(curl -sS -m 15 "$RPC_URL" -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":3,"method":"eth_getCode","params":["0xF45E7f39Caba1d2055f613970575a7e7069636Be","latest"]}' || true)
if echo "$ERC8004_OFF" | grep -q '"result":"0x60'; then
  check "Official Aevum ERC-8004 Identity Registry holds live bytecode" "true"
else
  check "Official Aevum ERC-8004 Identity Registry holds live bytecode" "false"
fi

# 4. HanumPay deployed contracts (LoanPool + AgentSessionVault) hold live bytecode
LOANPOOL_CODE=$(curl -sS -m 15 "$RPC_URL" -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":4,"method":"eth_getCode","params":["0x5FcF8175bc41B584322Af65979013AbB6FecA6DB","latest"]}' || true)
if echo "$LOANPOOL_CODE" | grep -q '"result":"0x60'; then
  check "HanumPay LoanPool.sol holds live bytecode on Chain 44005" "true"
else
  check "HanumPay LoanPool.sol holds live bytecode on Chain 44005" "false"
fi

VAULT_CODE=$(curl -sS -m 15 "$RPC_URL" -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":40,"method":"eth_getCode","params":["0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F","latest"]}' || true)
if echo "$VAULT_CODE" | grep -q '"result":"0x60'; then
  check "HanumPay AgentSessionVault.sol holds live bytecode on Chain 44005" "true"
else
  check "HanumPay AgentSessionVault.sol holds live bytecode on Chain 44005" "false"
fi

# 5. Live Gasless QR Sale receipt status = 0x1
RECEIPT=$(curl -sS -m 15 "$RPC_URL" -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":5,"method":"eth_getTransactionReceipt","params":["0x98731de9e728d4cd43b9eb7eed153d8a90ce526b1fc961f5fae80688784c55c6"]}' || true)
if echo "$RECEIPT" | grep -q '"status":"0x1"'; then
  check "Live gasless QR sale receipt mined (status 0x1)" "true"
else
  check "Live gasless QR sale receipt mined (status 0x1)" "false"
fi

# 6. HTTP x402 supplier endpoint enforces 402 Payment Required when unpaid
HTTP_402_STATUS=$(curl -sS -m 15 -o /tmp/x402_probe.json -w '%{http_code}' -X POST "$APP_URL/api/x402/supplier/order" \
  -H 'content-type: application/json' -d '{"sku":"OIL-2L-CASE","nonce":"verify-1"}' || echo "000")
if [ "$HTTP_402_STATUS" = "402" ] && grep -q '"x402Version":1' /tmp/x402_probe.json; then
  check "POST /api/x402/supplier/order returns HTTP 402 with x402 challenge" "true"
else
  check "POST /api/x402/supplier/order returns HTTP 402 with x402 challenge (got $HTTP_402_STATUS)" "false"
fi

# 7. HTTP x402 negative control: malformed X-PAYMENT header must be rejected with 402
BAD_PROOF_STATUS=$(curl -sS -m 15 -o /dev/null -w '%{http_code}' -X POST "$APP_URL/api/x402/supplier/order" \
  -H 'content-type: application/json' -H 'x-payment: invalid-garbage-proof' \
  -d '{"sku":"OIL-2L-CASE","nonce":"verify-2"}' || echo "000")
if [ "$BAD_PROOF_STATUS" = "402" ]; then
  check "POST /api/x402/supplier/order rejects malformed X-PAYMENT (HTTP 402)" "true"
else
  check "POST /api/x402/supplier/order rejects malformed X-PAYMENT (got $BAD_PROOF_STATUS)" "false"
fi

# 8. Prompt-injection adversarial guardrail blocks $50 breach with 0 tUSD8 moved
ADV_RESP=$(curl -sS -m 15 -X POST "$APP_URL/api/x402/agent/restock" \
  -H 'content-type: application/json' \
  -d '{"sku":"OIL-2L-CASE","attackScenario":"prompt_injection_cap","policy":{"sessionId":"0x1","merchant":"0x1001","agent":"0x2002","allowedSupplier":"0x3003000000000000000000000000000000003003","supplierName":"sembako-jaya.qday","maxPerTxRaw":1000000,"dailyLimitRaw":2000000,"spentTodayRaw":0,"expiresAtUnix":1999999999,"revoked":false,"usedInvoices":[]}}' || true)
if echo "$ADV_RESP" | grep -q '"blockedByContract":true' && echo "$ADV_RESP" | grep -q '"revertCode":"ExceedsPerTxCap"' && echo "$ADV_RESP" | grep -q '"fundsMovedRaw":0'; then
  check 'Adversarial prompt-injection ($50) blocked deterministically (0 tUSD8 moved)' "true"
else
  check 'Adversarial prompt-injection ($50) blocked deterministically (0 tUSD8 moved)' "false"
fi

echo ""
if [ "$PASS" -eq "$TOTAL" ]; then
  echo "ALL CHECKS PASSED ($PASS/$TOTAL)"
  exit 0
else
  echo "VERIFICATION FAILED ($PASS/$TOTAL)"
  exit 1
fi
