// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../src/AgentSessionVault.sol";
import "../src/ERC8004Registry.sol";

interface VmVault {
    function prank(address) external;
    function startPrank(address) external;
    function stopPrank() external;
    function warp(uint256) external;
    function expectRevert(bytes4) external;
    function expectRevert(bytes calldata) external;
    function assume(bool) external;
}

contract MockTUSD8Vault {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        if (balanceOf[from] < amount) return false;
        if (allowance[from][msg.sender] < amount) return false;
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract MockOfficialERC8004 {
    mapping(address => uint256) public balanceOf;

    function mintIdentity(address owner) external {
        balanceOf[owner] += 1;
    }
}

/// @notice Deliberately weakened vault used as a NEGATIVE CONTROL to prove our adversarial
///         tests detect missing guardrails (per QA Gate Q0/Q1).
contract VulnerableSessionVault {
    IERC20TransferFrom public immutable tUSD8;
    address public merchant;
    address public agent;

    constructor(address _tUSD8, address _merchant, address _agent) {
        tUSD8 = IERC20TransferFrom(_tUSD8);
        merchant = _merchant;
        agent = _agent;
    }

    function executeUncheckedPayment(address supplier, uint256 amount) external {
        require(msg.sender == agent, "not agent");
        // Intentionally missing: per-tx cap, daily cap, expiry, ERC-8004 check, revoke check, nonce check
        require(tUSD8.transferFrom(merchant, supplier, amount), "transfer failed");
    }
}

contract AgentSessionVaultTest {
    VmVault constant vm = VmVault(address(uint160(uint256(keccak256("hevm cheat code")))));

    MockTUSD8Vault token;
    ERC8004Registry hanumRegistry;
    MockOfficialERC8004 officialRegistry;
    AgentSessionVault vault;

    address merchant = address(0x1001);
    address agent    = address(0x2002);
    address supplier = address(0x3003);
    address attacker = address(0x9999);

    uint256 constant ONE_USD8 = 1e6;

    function setUp() public {
        vm.warp(1_765_000_000);
        token = new MockTUSD8Vault();
        hanumRegistry = new ERC8004Registry();
        officialRegistry = new MockOfficialERC8004();
        vault = new AgentSessionVault(address(token), address(hanumRegistry), address(officialRegistry));

        // Fund merchant with 100 tUSD8 and approve vault
        token.mint(merchant, 100 * ONE_USD8);
        vm.prank(merchant);
        token.approve(address(vault), type(uint256).max);

        // Register legitimate wholesale supplier in HanumPay ERC-8004 CoP registry
        vm.prank(supplier);
        hanumRegistry.register("sembako-jaya.qday", "supplier", bytes("Wholesale cooking oil & rice"));
    }

    function _createDefaultSession() internal returns (bytes32) {
        vm.prank(merchant);
        return vault.createSession(
            agent,
            supplier,
            1 * ONE_USD8,   // maxPerTx: 1.00 tUSD8
            2 * ONE_USD8,   // dailyLimit: 2.00 tUSD8
            1 hours,        // expiresAt: +1 hour
            false
        );
    }

    /// @notice T1: Valid scoped session executes tUSD8 x402 payment to verified supplier.
    function test_T1_ValidX402PaymentSucceeds() public {
        bytes32 sid = _createDefaultSession();
        bytes32 inv = keccak256("x402-inv-001");

        vm.prank(agent);
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 500_000, inv); // 0.50 tUSD8

        require(token.balanceOf(supplier) == 500_000, "supplier did not receive 0.50 tUSD8");
        require(token.balanceOf(merchant) == 100 * ONE_USD8 - 500_000, "merchant balance mismatch");
        require(vault.spentToday(sid) == 500_000, "spentToday mismatch");
        require(vault.remainingDailyBudget(sid) == 1_500_000, "remaining budget mismatch");
        require(vault.usedInvoices(inv), "invoice not marked used");
    }

    /// @notice T2: Prompt-injected payment exceeding maxPerTx reverts deterministically.
    function test_T2_RevertWhenExceedsPerTxCap() public {
        bytes32 sid = _createDefaultSession();
        bytes32 inv = keccak256("x402-attack-pertx");

        vm.prank(agent);
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentSessionVault.ExceedsPerTxCap.selector,
                50 * ONE_USD8,
                1 * ONE_USD8
            )
        );
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 50 * ONE_USD8, inv);
        require(token.balanceOf(supplier) == 0, "unauthorized funds moved");
    }

    /// @notice T2 Fuzz: Any fuzzed amount above maxPerTx must revert with 0 tUSD8 moved.
    function testFuzz_T2_NeverExceedsPerTxCap(uint256 rawAmount) public {
        uint256 badAmount = (rawAmount % (99 * ONE_USD8)) + (1 * ONE_USD8) + 1;
        bytes32 sid = _createDefaultSession();

        vm.prank(agent);
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentSessionVault.ExceedsPerTxCap.selector,
                badAmount,
                1 * ONE_USD8
            )
        );
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", badAmount, keccak256(abi.encodePacked(badAmount)));
        require(token.balanceOf(supplier) == 0, "fuzz breach: funds moved");
    }

    /// @notice T3: Cumulative Denial-of-Wallet payments exceeding dailyLimit revert, then reset next day.
    function test_T3_RevertOnDailyLimitDenialOfWalletAndResetNextDay() public {
        vm.prank(merchant);
        bytes32 sid = vault.createSession(agent, supplier, 1 * ONE_USD8, 2 * ONE_USD8, 3 days, false);

        vm.startPrank(agent);
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 1 * ONE_USD8, keccak256("inv-1"));
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 1 * ONE_USD8, keccak256("inv-2"));

        // 3rd call breaches 2.00 tUSD8 daily cap
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentSessionVault.ExceedsDailyLimit.selector,
                2 * ONE_USD8,
                500_000,
                2 * ONE_USD8
            )
        );
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 500_000, keccak256("inv-3"));

        // Advance 1 day -> daily budget resets cleanly
        vm.warp(block.timestamp + 1 days);
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 500_000, keccak256("inv-4"));
        vm.stopPrank();

        require(token.balanceOf(supplier) == 2_500_000, "expected 2.50 tUSD8 across 2 days");
    }

    /// @notice T3 Fuzz: Two consecutive payments summing above dailyLimit always revert on second tx.
    function testFuzz_T3_CumulativeDailyBudgetNeverBreached(uint256 rawFirst, uint256 rawSecond) public {
        // dailyLimit = 1.50 tUSD8, maxPerTx = 1.00 tUSD8
        // Bound firstAmt in [0.60, 1.00] tUSD8 and secondAmt in [1.50 - firstAmt + 1, 1.00] tUSD8
        uint256 firstAmt = (rawFirst % 400_000) + 600_000;
        uint256 minSecond = 1_500_000 - firstAmt + 1;
        uint256 secondRange = ONE_USD8 - minSecond + 1;
        uint256 secondAmt = (rawSecond % secondRange) + minSecond;

        vm.prank(merchant);
        bytes32 sid = vault.createSession(agent, supplier, 1 * ONE_USD8, 1_500_000, 1 days, false);

        vm.startPrank(agent);
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", firstAmt, keccak256("f1"));

        vm.expectRevert(
            abi.encodeWithSelector(
                AgentSessionVault.ExceedsDailyLimit.selector,
                firstAmt,
                secondAmt,
                1_500_000
            )
        );
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", secondAmt, keccak256("f2"));
        vm.stopPrank();

        require(vault.spentToday(sid) == firstAmt, "daily cap invariant violated");
    }

    /// @notice T4: Expired session reverts deterministically.
    function test_T4_RevertWhenSessionExpired() public {
        bytes32 sid = _createDefaultSession();
        uint256 exp = vault.getSession(sid).expiresAt;
        vm.warp(exp + 1);

        vm.prank(agent);
        vm.expectRevert(
            abi.encodeWithSelector(AgentSessionVault.SessionExpired.selector, exp + 1, exp)
        );
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 500_000, keccak256("exp-inv"));
        require(vault.remainingDailyBudget(sid) == 0, "expired session must report 0 remaining");
    }

    /// @notice T5: Spoofed/unverified ERC-8004 supplier reverts, while official Aevum ERC-8004 holder succeeds.
    function test_T5_RevertOnSpoofedSupplierAndSupportOfficialERC8004() public {
        // Open-supplier session (allowedSupplier = address(0)) still enforces ERC-8004 verification
        vm.prank(merchant);
        bytes32 sid = vault.createSession(agent, address(0), 1 * ONE_USD8, 2 * ONE_USD8, 1 hours, false);

        // Attacker tries to spoof legitimate supplier name with attacker wallet
        vm.prank(agent);
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentSessionVault.SupplierNotVerified.selector,
                attacker,
                "sembako-jaya.qday"
            )
        );
        vault.executeX402Payment(sid, attacker, "sembako-jaya.qday", 500_000, keccak256("spoof-inv"));
        require(token.balanceOf(attacker) == 0, "spoofed attacker received funds");

        // Now test strict official Aevum ERC-8004 identity registry mode
        address officialSupplier = address(0x4004);
        officialRegistry.mintIdentity(officialSupplier);

        vm.prank(merchant);
        bytes32 officialSid = vault.createSession(agent, address(0), 1 * ONE_USD8, 2 * ONE_USD8, 1 hours, true);

        vm.prank(agent);
        vault.executeX402Payment(officialSid, officialSupplier, "official-vendor.qday", 500_000, keccak256("official-inv"));
        require(token.balanceOf(officialSupplier) == 500_000, "official ERC-8004 supplier payment failed");
    }

    /// @notice T6: Merchant instant Revoke Kill Switch immediately locks out agent.
    function test_T6_MerchantInstantRevokeKillSwitch() public {
        bytes32 sid = _createDefaultSession();

        // Unauthorized caller cannot revoke
        vm.prank(attacker);
        vm.expectRevert(AgentSessionVault.NotSessionMerchant.selector);
        vault.revokeSession(sid);

        // Merchant revokes instantly
        vm.prank(merchant);
        vault.revokeSession(sid);

        // Agent call immediately reverts SessionRevoked
        vm.prank(agent);
        vm.expectRevert(AgentSessionVault.SessionRevoked.selector);
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 500_000, keccak256("post-revoke"));
        require(token.balanceOf(supplier) == 0, "funds moved after revoke");
    }

    /// @notice T7: Duplicate x402 invoiceId replay reverts.
    function test_T7_RevertOnDuplicateX402InvoiceReplay() public {
        bytes32 sid = _createDefaultSession();
        bytes32 inv = keccak256("x402-inv-replay");

        vm.startPrank(agent);
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 500_000, inv);

        vm.expectRevert(abi.encodeWithSelector(AgentSessionVault.InvoiceAlreadyPaid.selector, inv));
        vault.executeX402Payment(sid, supplier, "sembako-jaya.qday", 500_000, inv);
        vm.stopPrank();

        require(token.balanceOf(supplier) == 500_000, "replay caused double spend");
    }

    /// @notice NEGATIVE CONTROL: Proves that without AgentSessionVault's guardrails, a prompt-injected
    ///         agent drains $50 tUSD8 to an unverified attacker address (proving our tests catch failure).
    function test_NegativeControl_VulnerableVaultAllowsPromptInjectionDrain() public {
        VulnerableSessionVault weakVault = new VulnerableSessionVault(address(token), merchant, agent);
        vm.prank(merchant);
        token.approve(address(weakVault), type(uint256).max);

        // Same $50 prompt-injection attack to unverified attacker SUCCEEDS on VulnerableSessionVault
        vm.prank(agent);
        weakVault.executeUncheckedPayment(attacker, 50 * ONE_USD8);

        require(token.balanceOf(attacker) == 50 * ONE_USD8, "negative control failed to demonstrate drain");
    }
}
