// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IHooks} from "v4-core/interfaces/IHooks.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";
import {Currency} from "v4-core/types/Currency.sol";

contract InitializeXyraPool is Script {
    address constant POOL_MANAGER =
        0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408;

    address constant USDC =
        0x036CbD53842c5426634e7929541eC2318f3dCF7e;

    address constant XYRA =
        0x4296D5c651E5724017e56BB9a7848437EE402934;

    address constant HOOK =
        0x9C71f2Fb0aA068c3531242315D873E09613B8040;

    function run() external {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");

        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(USDC),
            currency1: Currency.wrap(XYRA),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(HOOK)
        });

        uint160 sqrtPriceX96 = uint160(1_000_000) << 96;

        vm.startBroadcast(privateKey);

        int24 tick = IPoolManager(POOL_MANAGER).initialize(
            key,
            sqrtPriceX96
        );

        vm.stopBroadcast();

        console.log("XYRA POOL INITIALIZED");
        console.log("Initial tick:", tick);
        console.log("Hook:", HOOK);
    }
}
