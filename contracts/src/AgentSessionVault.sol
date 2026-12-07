// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20TransferFrom {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

interface IHanumERC8004 {
    function resolve(string calldata name) external view returns (address);
    function isVerified(string calldata name) external view returns (bool);
}

interface IOfficialERC8004Identity {
    function balanceOf(address owner) external view returns (uint256);
}

/// @title AgentSessionVault
/// @notice Scoped session key vault for autonomous HTTP x402 supplier restocking in tUSD8.
/// @dev Enforces 5 deterministic on-chain guardrails: per-tx cap, daily cap, expiry,
///      ERC-8004 supplier verification (HanumPay CoP + official Aevum ERC-8004 registry),
///      and instant merchant revoke kill switch, plus x402 invoice replay protection.
contract AgentSessionVault {
    struct Session {
        address merchant;
        address agent;
        address allowedSupplier; // optional pin; address(0) allows any verified ERC-8004 supplier
        uint256 maxPerTx;
        uint256 dailyLimit;
        uint256 expiresAt;
        uint256 createdAt;
        uint256 totalSpent;
        uint256 txCount;
        bool    requireOfficialERC8004;
        bool    active;
        bool    revoked;
    }

    IERC20TransferFrom public immutable tUSD8;
    IHanumERC8004 public immutable hanumRegistry;
    address public immutable officialAevumERC8004;

    mapping(bytes32 => Session) private _sessions;
    mapping(bytes32 => mapping(uint256 => uint256)) private _dailySpent;
    mapping(bytes32 => bool) public usedInvoices;
    mapping(address => bytes32[]) private _merchantSessions;

    event SessionCreated(
        bytes32 indexed sessionId,
        address indexed merchant,
        address indexed agent,
        address allowedSupplier,
        uint256 maxPerTx,
        uint256 dailyLimit,
        uint256 expiresAt
    );

    event SessionRevokedEvent(
        bytes32 indexed sessionId,
        address indexed merchant,
        uint256 timestamp
    );

    event SessionPaymentExecuted(
        bytes32 indexed sessionId,
        address indexed merchant,
        address indexed agent,
        address supplier,
        string  supplierName,
        uint256 amount,
        bytes32 invoiceId,
        uint256 timestamp
    );

    error ZeroAddress();
    error InvalidLimits();
    error InvalidExpiry();
    error SessionNotFound();
    error NotSessionMerchant();
    error NotSessionAgent();
    error SessionRevoked();
    error SessionExpired(uint256 nowTs, uint256 expiresAt);
    error ZeroAmount();
    error ExceedsPerTxCap(uint256 amount, uint256 maxPerTx);
    error ExceedsDailyLimit(uint256 spentToday, uint256 amount, uint256 dailyLimit);
    error InvoiceAlreadyPaid(bytes32 invoiceId);
    error SupplierNotAllowed(address supplier, address allowedSupplier);
    error SupplierNotVerified(address supplier, string supplierName);
    error TransferFailed();

    constructor(
        address _tUSD8,
        address _hanumRegistry,
        address _officialAevumERC8004
    ) {
        if (_tUSD8 == address(0) || _hanumRegistry == address(0)) revert ZeroAddress();
        tUSD8 = IERC20TransferFrom(_tUSD8);
        hanumRegistry = IHanumERC8004(_hanumRegistry);
        officialAevumERC8004 = _officialAevumERC8004;
    }

    /// @notice Merchant creates a scoped session key for an autonomous x402 restock agent.
    function createSession(
        address agent,
        address allowedSupplier,
        uint256 maxPerTx,
        uint256 dailyLimit,
        uint256 durationSeconds,
        bool requireOfficialERC8004
    ) external returns (bytes32 sessionId) {
        if (agent == address(0)) revert ZeroAddress();
        if (maxPerTx == 0 || dailyLimit == 0 || maxPerTx > dailyLimit) revert InvalidLimits();
        if (durationSeconds == 0 || durationSeconds > 30 days) revert InvalidExpiry();

        uint256 expiresAt = block.timestamp + durationSeconds;
        sessionId = keccak256(
            abi.encodePacked(
                msg.sender,
                agent,
                allowedSupplier,
                maxPerTx,
                dailyLimit,
                expiresAt,
                _merchantSessions[msg.sender].length
            )
        );

        _sessions[sessionId] = Session({
            merchant: msg.sender,
            agent: agent,
            allowedSupplier: allowedSupplier,
            maxPerTx: maxPerTx,
            dailyLimit: dailyLimit,
            expiresAt: expiresAt,
            createdAt: block.timestamp,
            totalSpent: 0,
            txCount: 0,
            requireOfficialERC8004: requireOfficialERC8004,
            active: true,
            revoked: false
        });

        _merchantSessions[msg.sender].push(sessionId);

        emit SessionCreated(
            sessionId,
            msg.sender,
            agent,
            allowedSupplier,
            maxPerTx,
            dailyLimit,
            expiresAt
        );
    }

    /// @notice Merchant instant kill switch to permanently revoke a session key.
    function revokeSession(bytes32 sessionId) external {
        Session storage s = _sessions[sessionId];
        if (!s.active) revert SessionNotFound();
        if (s.merchant != msg.sender) revert NotSessionMerchant();
        s.revoked = true;
        emit SessionRevokedEvent(sessionId, msg.sender, block.timestamp);
    }

    /// @notice Agent settles an HTTP x402 supplier invoice in tUSD8 within deterministic bounds.
    function executeX402Payment(
        bytes32 sessionId,
        address supplier,
        string calldata supplierName,
        uint256 amount,
        bytes32 invoiceId
    ) external {
        Session storage s = _sessions[sessionId];
        if (!s.active) revert SessionNotFound();
        if (msg.sender != s.agent) revert NotSessionAgent();
        if (s.revoked) revert SessionRevoked();
        if (block.timestamp > s.expiresAt) revert SessionExpired(block.timestamp, s.expiresAt);
        if (amount == 0) revert ZeroAmount();
        if (amount > s.maxPerTx) revert ExceedsPerTxCap(amount, s.maxPerTx);
        if (usedInvoices[invoiceId]) revert InvoiceAlreadyPaid(invoiceId);

        uint256 dayKey = block.timestamp / 1 days;
        uint256 usedToday = _dailySpent[sessionId][dayKey];
        if (usedToday + amount > s.dailyLimit) {
            revert ExceedsDailyLimit(usedToday, amount, s.dailyLimit);
        }

        if (s.allowedSupplier != address(0) && supplier != s.allowedSupplier) {
            revert SupplierNotAllowed(supplier, s.allowedSupplier);
        }

        if (!_verifySupplierERC8004(supplier, supplierName, s.requireOfficialERC8004)) {
            revert SupplierNotVerified(supplier, supplierName);
        }

        // Effects before interactions (CEI)
        usedInvoices[invoiceId] = true;
        _dailySpent[sessionId][dayKey] = usedToday + amount;
        s.totalSpent += amount;
        s.txCount += 1;

        bool ok = tUSD8.transferFrom(s.merchant, supplier, amount);
        if (!ok) revert TransferFailed();

        emit SessionPaymentExecuted(
            sessionId,
            s.merchant,
            s.agent,
            supplier,
            supplierName,
            amount,
            invoiceId,
            block.timestamp
        );
    }

    function _verifySupplierERC8004(
        address supplier,
        string calldata supplierName,
        bool requireOfficial
    ) internal view returns (bool) {
        bool hanumOk = hanumRegistry.isVerified(supplierName)
            && hanumRegistry.resolve(supplierName) == supplier;

        bool officialOk = false;
        if (officialAevumERC8004 != address(0) && officialAevumERC8004.code.length > 0) {
            try IOfficialERC8004Identity(officialAevumERC8004).balanceOf(supplier) returns (uint256 bal) {
                officialOk = bal > 0;
            } catch {
                officialOk = false;
            }
        }

        if (requireOfficial) {
            return officialOk;
        }
        return hanumOk || officialOk;
    }

    function getSession(bytes32 sessionId) external view returns (Session memory) {
        return _sessions[sessionId];
    }

    function spentToday(bytes32 sessionId) external view returns (uint256) {
        return _dailySpent[sessionId][block.timestamp / 1 days];
    }

    function remainingDailyBudget(bytes32 sessionId) external view returns (uint256) {
        Session storage s = _sessions[sessionId];
        if (!s.active || s.revoked || block.timestamp > s.expiresAt) return 0;
        uint256 used = _dailySpent[sessionId][block.timestamp / 1 days];
        return used >= s.dailyLimit ? 0 : s.dailyLimit - used;
    }

    function getMerchantSessions(address merchant) external view returns (bytes32[] memory) {
        return _merchantSessions[merchant];
    }
}
