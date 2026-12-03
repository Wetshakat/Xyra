// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {
    XyraSwapHook,
    IUniversalRouterSender,
    IXyraLotteryManager
} from "../src/hooks/xyraSwapHook.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";

interface ILotteryHookSetter {
    function setSwapHook(address hook) external;
}

contract XyraHookCreate2Deployer {
    function deploy(bytes32 salt, bytes memory initCode)
        external
        returns (address deployed)
    {
        assembly {
            deployed := create2(0, add(initCode, 0x20), mload(initCode), salt)
        }
        require(deployed != address(0), "CREATE2 failed");
    }
}

contract DeployReplacementHook is Script {
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant XYRA = 0x4296D5c651E5724017e56BB9a7848437EE402934;
    address constant POOL_MANAGER = 0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408;
    address constant UNIVERSAL_ROUTER = 0x8702463e73f74d0b6765aBceb314Ef07aCb92650;
    address constant LOTTERY = 0x1C3e26F155e86a74c131aDADE688b543dFb41362;

    function run() external {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        uint24 fee = uint24(vm.envOr("POOL_FEE", uint256(3000)));
        int24 spacing = int24(vm.envOr("POOL_TICK_SPACING", int256(60)));
        uint256 threshold = 1e6; // 1 USDC

        address currency0 = USDC < XYRA ? USDC : XYRA;
        address currency1 = USDC < XYRA ? XYRA : USDC;

        vm.startBroadcast(privateKey);

        XyraHookCreate2Deployer deployer = new XyraHookCreate2Deployer();

        bytes memory initCode = abi.encodePacked(
            type(XyraSwapHook).creationCode,
            abi.encode(
                IPoolManager(POOL_MANAGER),
                IXyraLotteryManager(LOTTERY),
                IUniversalRouterSender(UNIVERSAL_ROUTER),
                USDC,
                currency0,
                currency1,
                fee,
                spacing,
                threshold
            )
        );

        bytes32 initCodeHash = keccak256(initCode);
        bytes32 salt;
        address predicted;
        bool found;

        for (uint256 i; i < 1_000_000; i++) {
            salt = bytes32(i);
            bytes32 hash = keccak256(
                abi.encodePacked(
                    bytes1(0xff),
                    address(deployer),
                    salt,
                    initCodeHash
                )
            );
            predicted = address(uint160(uint256(hash)));

            if ((uint160(predicted) & 0x3fff) == 0x40) {
                found = true;
                break;
            }
        }

        require(found, "No valid hook salt found");

        address hook = deployer.deploy(salt, initCode);
        require(hook == predicted, "Address mismatch");

        ILotteryHookSetter(LOTTERY).setSwapHook(hook);

        vm.stopBroadcast();

        console.log("NEW HOOK:", hook);
        console.log("LOTTERY:", LOTTERY);
        console.log("THRESHOLD (USDC):", threshold);
        console.log("CURRENCY0:", currency0);
        console.log("CURRENCY1:", currency1);
    }
}
