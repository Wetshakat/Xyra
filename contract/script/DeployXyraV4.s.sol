// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {TokenVault} from "../src/vaults/tokenVault.sol";
import {MockStrategy} from "../src/vaults/mockStrategy.sol";
import {IStrategy} from "../src/strategy/IStrategy.sol";
import {LotteryManager} from "../src/lottery/lotteryManager.sol";
import {MockRandomifier} from "../src/randomnifier/mockRand.sol";
import {
    XyraSwapHook,
    IUniversalRouterSender,
    IXyraLotteryManager
} from "../src/hooks/xyraSwapHook.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";

contract XyraDemoToken is ERC20 {
    constructor(address recipient) ERC20("XYRA Demo Token", "XYRA") {
        _mint(recipient, 1_000_000_000 ether);
    }
}

contract XyraCreate2Deployer {
    function deploy(bytes32 salt, bytes memory initCode)
        external
        returns (address deployed)
    {
        assembly {
            deployed := create2(
                0,
                add(initCode, 0x20),
                mload(initCode),
                salt
            )
        }
        require(deployed != address(0), "CREATE2 deployment failed");
    }
}

contract DeployXyraV4 is Script {
    address constant BASE_SEPOLIA_USDC =
        0x036CbD53842c5426634e7929541eC2318f3dCF7e;

    address constant POOL_MANAGER =
        0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408;

    address constant UNIVERSAL_ROUTER =
        0x8702463e73f74d0b6765aBceb314Ef07aCb92650;

    function run() external {
        require(block.chainid == 84532, "Use Base Sepolia");

        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(privateKey);

        uint24 fee = uint24(vm.envOr("POOL_FEE", uint256(3000)));
        int24 tickSpacing = int24(vm.envOr("POOL_TICK_SPACING", int256(60)));
        uint256 threshold = vm.envOr(
            "VOLUME_THRESHOLD",
            uint256(100 * 1e6)
        );

        vm.startBroadcast(privateKey);

        // 1. Deploy vault and demo strategy.
        TokenVault vault = new TokenVault(
            IERC20(BASE_SEPOLIA_USDC),
            "XYRA Yield Vault",
            "XYRA-V"
        );

        MockStrategy strategy = new MockStrategy(
            IERC20(BASE_SEPOLIA_USDC),
            address(vault)
        );

        vault.setStrategy(IStrategy(address(strategy)));

        // 2. Deploy lottery and its MVP randomifier.
        MockRandomifier randomifier = new MockRandomifier();

        LotteryManager lottery = new LotteryManager(
            IERC20(BASE_SEPOLIA_USDC),
            vault
        );

        lottery.setRandomifier(address(randomifier));

        // 3. Deploy a demo token to pair with USDC.
        XyraDemoToken demoToken = new XyraDemoToken(deployer);

        address currency0;
        address currency1;

        if (BASE_SEPOLIA_USDC < address(demoToken)) {
            currency0 = BASE_SEPOLIA_USDC;
            currency1 = address(demoToken);
        } else {
            currency0 = address(demoToken);
            currency1 = BASE_SEPOLIA_USDC;
        }

        // 4. Prepare hook creation code.
        XyraCreate2Deployer create2Deployer =
            new XyraCreate2Deployer();

        bytes memory initCode = abi.encodePacked(
            type(XyraSwapHook).creationCode,
            abi.encode(
                IPoolManager(POOL_MANAGER),
                IXyraLotteryManager(address(lottery)),
                IUniversalRouterSender(UNIVERSAL_ROUTER),
                BASE_SEPOLIA_USDC,
                currency0,
                currency1,
                fee,
                tickSpacing,
                threshold
            )
        );

        // 5. Mine a CREATE2 salt for AFTER_SWAP-only permissions.
        bytes32 initCodeHash = keccak256(initCode);
        bytes32 salt;
        address predicted;
        bool found;

        for (uint256 i = 0; i < 1_000_000; i++) {
            salt = bytes32(i);

            bytes32 hash = keccak256(
                abi.encodePacked(
                    bytes1(0xff),
                    address(create2Deployer),
                    salt,
                    initCodeHash
                )
            );

            predicted = address(uint160(uint256(hash)));

            // Uniswap v4 hook permission mask: 14 lowest bits.
            // AFTER_SWAP_FLAG = 0x40.
            if ((uint160(predicted) & 0x3fff) == 0x40) {
                found = true;
                break;
            }
        }

        require(found, "No valid hook salt found");

        // 6. Deploy hook and authorize it in the lottery.
        address hookAddress = create2Deployer.deploy(salt, initCode);
        require(hookAddress == predicted, "Hook address mismatch");

        lottery.setSwapHook(hookAddress);

        vm.stopBroadcast();

        console.log("===== XYRA BASE SEPOLIA DEPLOYMENT =====");
        console.log("Deployer:       ", deployer);
        console.log("USDC:           ", BASE_SEPOLIA_USDC);
        console.log("Demo token:     ", address(demoToken));
        console.log("Vault:          ", address(vault));
        console.log("Strategy:       ", address(strategy));
        console.log("Randomifier:    ", address(randomifier));
        console.log("Lottery:        ", address(lottery));
        console.log("PoolManager:    ", POOL_MANAGER);
        console.log("UniversalRouter:", UNIVERSAL_ROUTER);
        console.log("Swap hook:      ", hookAddress);
        console.log("Volume threshold:", threshold);
        console.log("CREATE2 salt:");
        console.logBytes32(salt);
        console.log("========================================");
    }
}
