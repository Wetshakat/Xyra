// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IHooks} from "v4-core/interfaces/IHooks.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";
import {Currency} from "v4-core/types/Currency.sol";
import {BalanceDelta} from "v4-core/types/BalanceDelta.sol";

interface ILiquidityHelper {
    function modifyLiquidity(
        PoolKey memory key,
        IPoolManager.ModifyLiquidityParams memory params,
        bytes memory hookData
    ) external payable returns (BalanceDelta delta);
}

contract AddXyraLiquidity is Script {
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant XYRA = 0x4296D5c651E5724017e56BB9a7848437EE402934;
    address constant HOOK = 0x9C71f2Fb0aA068c3531242315D873E09613B8040;
    address constant HELPER = 0x37429cD17Cb1454C34E7F50b09725202Fd533039;

    function run() external {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");

        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(USDC),
            currency1: Currency.wrap(XYRA),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(HOOK)
        });

        IPoolManager.ModifyLiquidityParams memory params =
            IPoolManager.ModifyLiquidityParams({
                tickLower: -887220,
                tickUpper: 887220,
                liquidityDelta: int256(5e12),
                salt: bytes32(0)
            });

        vm.startBroadcast(privateKey);

        IERC20(USDC).approve(HELPER, type(uint256).max);
        IERC20(XYRA).approve(HELPER, type(uint256).max);

        ILiquidityHelper(HELPER).modifyLiquidity(key, params, "");

        vm.stopBroadcast();

        console.log("XYRA LIQUIDITY ADDED");
        console.log("Liquidity:", uint256(5e12));
    }
}
