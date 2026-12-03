// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/lottery/lotteryManager.sol";
import "../src/vaults/tokenVault.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

// Mock USDC token
contract MockUSDC is ERC20 {
    constructor() ERC20("Mock USDC", "mUSDC") {}

    function mint(address to, uint256 amount) public {
        _mint(to, amount);
    }
}



// Mock Randomifier

contract LotteryManagerTest is Test {
    LotteryManager public lottery;
    MockUSDC public usdc;
    TokenVault public vault;
    MockRandomifier public randomifier;

    address public owner;
    address public alice = address(1);
    address public bob = address(2);

    function setUp() public {
        owner = address(this);
        usdc = new MockUSDC();
        vault = new TokenVault(usdc, "Mock Vault", "mVLT");
        
        // Deploy MockRandomifier and get its address
        address randomifierAddress = address(new MockRandomifier());
        randomifier = MockRandomifier(randomifierAddress);

        lottery = new LotteryManager(usdc, vault);
        lottery.setRandomifier(randomifierAddress);

        usdc.mint(alice, 1000e6);
        usdc.mint(bob, 1000e6);
    }

    function testDeployment() public {
        assertEq(address(lottery.USDC()), address(usdc));
        assertEq(address(lottery.VAULT()), address(vault));
        assertEq(lottery.owner(), owner);
        assertEq(lottery.roundActive(), false);
        assertEq(lottery.roundId(), 0);
    }

    function testStartRound() public {
        lottery.startRound(60);
        assertTrue(lottery.roundActive());
        assertEq(lottery.roundId(), 1);
        assertEq(lottery.roundEndTimestamp(), block.timestamp + 60);
    }

    function test_RevertWhen_StartRoundWhenActive() public {
        lottery.startRound(60);
        vm.expectRevert();
        lottery.startRound(60);
    }

    function testCloseRound() public {
        lottery.startRound(60);
        vm.warp(block.timestamp + 61);
        lottery.closeRound();
        assertFalse(lottery.roundActive());
        assertTrue(lottery.awaitingRandomness());
    }

    function test_RevertWhen_CloseRoundWhenNotActive() public {
        vm.expectRevert();
        lottery.closeRound();
    }

    function test_RevertWhen_CloseRoundBeforeEnd() public {
        lottery.startRound(60);
        vm.expectRevert();
        lottery.closeRound();
    }

    function testBuyTicket() public {
        lottery.startRound(60);

        uint256 aliceInitialBalance = usdc.balanceOf(alice);

        vm.startPrank(alice);
        usdc.approve(address(lottery), 100e6);
        lottery.buyTicket(100e6);
        vm.stopPrank();

        assertEq(lottery.sharesOf(alice), 100e6);
        assertEq(lottery.totalPrincipal(), 100e6);
        assertEq(usdc.balanceOf(alice), aliceInitialBalance - 100e6);
        assertEq(usdc.balanceOf(address(lottery)), 0);
        assertEq(vault.balanceOf(address(lottery)), 100e6);
    }

    function test_RevertWhen_BuyTicketWhenNotActive() public {
        vm.prank(alice);
        usdc.approve(address(lottery), 100e6);
        vm.expectRevert();
        lottery.buyTicket(100e6);
    }
    
    function testWinnerSelectionAndClaim() public {
        lottery.startRound(60);

        vm.startPrank(alice);
        usdc.approve(address(lottery), 100e6);
        lottery.buyTicket(100e6);
        vm.stopPrank();

        vm.startPrank(bob);
        usdc.approve(address(lottery), 200e6);
        lottery.buyTicket(200e6);
        vm.stopPrank();

        vm.warp(block.timestamp + 61);
        lottery.closeRound();

        // Simulate yield
        usdc.mint(address(vault), 50e6); 
        
        randomifier.setRandomness(1); // pick bob
        uint256 generatedRandomness = randomifier.getRandomness();

        vm.prank(address(randomifier));
        lottery.receiveRandomness(1, generatedRandomness);

        assertEq(lottery.winner(), bob);
        assertEq(lottery.prizeAmountRedeemed(), 50e6 - 2);

        uint256 bobInitialBalance = usdc.balanceOf(bob);

        vm.prank(bob);
        lottery.claimPrize();

        assertEq(usdc.balanceOf(bob), bobInitialBalance + 250e6 - 2); // prize + principal
        assertTrue(lottery.prizeClaimed());

        // Alice claims principal
        uint256 aliceInitialBalance = usdc.balanceOf(alice);
        vm.prank(alice);
        lottery.claimPrincipal();

        assertEq(usdc.balanceOf(alice), aliceInitialBalance + 100e6);
    }

    function testWinnerSelectionAndClaimsWithThreeUsers() public {
        address carol = address(3);
        usdc.mint(carol, 1000e6);

        lottery.startRound(60);

        vm.startPrank(alice);
        usdc.approve(address(lottery), 100e6);
        lottery.buyTicket(100e6);
        vm.stopPrank();

        vm.startPrank(bob);
        usdc.approve(address(lottery), 200e6);
        lottery.buyTicket(200e6);
        vm.stopPrank();

        vm.startPrank(carol);
        usdc.approve(address(lottery), 150e6);
        lottery.buyTicket(150e6);
        vm.stopPrank();

        vm.warp(block.timestamp + 61);
        lottery.closeRound();

        usdc.mint(address(vault), 50e6);
        randomifier.setRandomness(2);

        uint256 generatedRandomness = randomifier.getRandomness();
        vm.prank(address(randomifier));
        lottery.receiveRandomness(1, generatedRandomness);

        assertEq(lottery.winner(), carol);
        assertEq(lottery.prizeAmountRedeemed(), 50e6 - 3);

        uint256 carolInitialBalance = usdc.balanceOf(carol);
        vm.prank(carol);
        lottery.claimPrize();
        assertEq(usdc.balanceOf(carol), carolInitialBalance + 150e6 + 50e6 - 3);

        uint256 aliceInitialBalance = usdc.balanceOf(alice);
        vm.prank(alice);
        lottery.claimPrincipal();
        assertEq(usdc.balanceOf(alice), aliceInitialBalance + 100e6);

        uint256 bobInitialBalance = usdc.balanceOf(bob);
        vm.prank(bob);
        lottery.claimPrincipal();
        assertEq(usdc.balanceOf(bob), bobInitialBalance + 200e6);

        assertEq(lottery.outstandingPrincipalUsers(), 0);
    }

    function testRepeatedPurchasesCountUniquePrincipalUsers() public {
        lottery.startRound(60);

        vm.startPrank(alice);
        usdc.approve(address(lottery), 200e6);
        lottery.buyTicket(100e6);
        lottery.buyTicket(100e6);
        vm.stopPrank();

        vm.startPrank(bob);
        usdc.approve(address(lottery), 100e6);
        lottery.buyTicket(100e6);
        vm.stopPrank();

        assertEq(lottery.principalOf(alice), 200e6);
        assertEq(lottery.principalOf(bob), 100e6);
        assertEq(lottery.outstandingPrincipalUsers(), 2);
        assertEq(lottery.totalPrincipal(), 300e6);
    }

    function testSetRoundDuration() public {
        lottery.setRoundDuration(120);
        assertEq(lottery.roundDuration(), 120);
    }

    function test_RevertWhen_SetRoundDurationZero() public {
        vm.expectRevert();
        lottery.setRoundDuration(0);
    }
}
// MockRandomifier contract implementation
contract MockRandomifier is IRandomifier {
    uint256 public randomness;
    address public caller;

    function requestRandomness() external override returns (uint256) {
        caller = msg.sender;
        return 1;
    }

    function setRandomness(uint256 _randomness) external {
        randomness = _randomness;
    }
    
    function getRandomness() external view returns (uint256) {
        return randomness;
    }
}