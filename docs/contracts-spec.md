# Smart Contracts & x402 Specification

All five HanumPay contracts are compiled with Solidity `^0.8.24` using `evm_version = "shanghai"` and deployed on **QDay Aevum Testnet (Chain ID `44005`)**.

---

## Deployed Addresses (Chain ID `44005`)

| Contract | Address | Block / Deployment TX |
| --- | --- | --- |
| `AgentSessionVault.sol` | `0x3b27BBA1cd4C46e2fAA6ab521878941d4424489F` | Block `5083823` (`0x485fe939a0fb4b4daf27110ea5209a90335afed1f6b2dcc3d4ed10d55baa7645`) |
| `ERC8004Registry.sol` | `0x5533628fE8bFa8A6227C69cca8F7E96e578709c9` | Block `3310882` (`0x61225c341f230224c2b8423e0138aaa142962f52e38f67579fd32be311709419`) |
| `SalesLedger.sol` | `0xbFCe0404F4abbe73Bf4eDB2e0E7F7a0e69d33BE5` | Block `3310882` |
| `LoanPool.sol` | `0x5FcF8175bc41B584322Af65979013AbB6FecA6DB` | Block `3310882` |
| `AIGuarantor.sol` | `0x35E37e86b7676FEA5fb4704b5ce6C015492c1d64` | Block `3310882` |
| Official `tUSD8` *(Token)* | `0x456569838f1d43009A91ebA4263147Afd7233483` | `6 decimals` |
| Official Aevum ERC-8004 | `0xF45E7f39Caba1d2055f613970575a7e7069636Be` | Native QDay Identity Registry |

---

## Core Contract Interfaces

### `AgentSessionVault.sol`
- `createSession(address agent, address allowedSupplier, uint256 maxPerTx, uint256 dailyLimit, uint256 durationSeconds, bool requireOfficialERC8004) -> bytes32 sessionId`
- `executeX402Payment(bytes32 sessionId, address supplier, string supplierName, uint256 amount, bytes32 invoiceId)`
- `revokeSession(bytes32 sessionId)` - Instant merchant Kill Switch (`SessionRevoked`).
- `getMerchantSessions(address merchant) -> bytes32[]` / `getSession(bytes32 sessionId) -> Session`

### `ERC8004Registry.sol`
- `register(string name, string category, bytes metadata)` - Registers a `"shop"`, `"agent"`, `"supplier"`, or `"lender"`.
- `resolve(string name) -> address` / `isVerified(string name) -> bool` / `nameOf(address wallet) -> string`

### `SalesLedger.sol`
- `recordSale(address shop, uint256 amountUSD8, bytes32 customerId, uint256 deadline, bytes signature)`
- `getShopStats(address shop) -> ShopStats` / `getShops(uint256 offset, uint256 limit) -> address[]`

### `AIGuarantor.sol` & `LoanPool.sol`
- `AIGuarantor.proposeLoan(address shop) -> uint256 loanId` / `setAgentPaused(bool paused)`
- `LoanPool.acceptLoan(uint256 loanId, uint256 deadline, bytes signature)`
- `LoanPool.repayFromSale(address shop, uint256 saleAmount) -> uint256 netAmount`
- `LoanPool.deposit(uint256 amount)` / `withdraw(uint256 shares)`

---

## HTTP `x402` Wire Protocol (`POST /api/x402/supplier/order`)

1. **Unpaid Request (`No X-PAYMENT header`):** Server responds `HTTP 402 Payment Required` with `WWW-Authenticate: x402` and a structured JSON challenge (`chainId: 44005`, `asset: tUSD8`, `payTo`, `maxAmountRequired`, `invoiceId`, `vault`).
2. **On-Chain Settlement:** Authorized session agent executes `AgentSessionVault.executeX402Payment(...)` on QDay Aevum Chain `44005`.
3. **Verified Retry (`X-PAYMENT` header with `txHash`):** Server queries `eth_getTransactionReceipt` on `https://rpc-test.qday.info`, confirms `status === 'success'`, and returns `HTTP 200 OK` with an order confirmation receipt.
