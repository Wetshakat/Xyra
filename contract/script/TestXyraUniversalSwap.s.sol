// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IHooks} from "v4-core/interfaces/IHooks.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";
import {Currency} from "v4-core/types/Currency.sol";

interface IPermit2Approval {
    function approve(
        address token,
        address spender,
        uint160 amount,
        uint48 expiration
    ) external;
}

interface IUniversalRouterExecute {
    function execute(
        bytes calldata commands,
        bytes[] calldata inputs,
        uint256 deadline
    ) external payable;
}

contract TestXyraUniversalSwap is Script {
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant XYRA = 0x4296D5c651E5724017e56BB9a7848437EE402934;
    address constant HOOK = 0x9C71f2Fb0aA068c3531242315D873E09613B8040;

    address constant ROUTER = 0x8702463e73f74d0b6765aBceb314Ef07aCb92650;
    address constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;

    struct ExactInputSingleParams {
        PoolKey poolKey;
        bool zeroForOne;
        uint128 amountIn;
        uint128 amountOutMinimum;
        uint256 minHopPriceX36;
        bytes hookData;
    }

    function run() external {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        uint128 amountIn = 1_100_000; // 1.1 USDC

        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(USDC),
            currency1: Currency.wrap(XYRA),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(HOOK)
        });

        vm.startBroadcast(privateKey);

        // ERC20 approval: USDC -> Permit2
        IERC20(USDC).approve(PERMIT2, type(uint256).max);

        // Permit2 approval: Universal Router -> spend 1.1 USDC
        IPermit2Approval(PERMIT2).approve(
            USDC,
            ROUTER,
            uint160(amountIn),
            uint48(block.timestamp + 3600)
        );

        bytes memory actions = abi.encodePacked(
            uint8(0x06), // SWAP_EXACT_IN_SINGLE
            uint8(0x0c), // SETTLE_ALL
            uint8(0x0f)  // TAKE_ALL
        );

        bytes[] memory params = new bytes[](3);

        params[0] = abi.encode(
            ExactInputSingleParams({
                poolKey: key,
                zeroForOne: true,
                amountIn: amountIn,
                amountOutMinimum: 0,
                minHopPriceX36: 0,
                hookData: bytes("")
            })
        );

        params[1] = abi.encode(USDC, uint256(amountIn));
        params[2] = abi.encode(XYRA, uint256(0));

        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(actions, params);

        IUniversalRouterExecute(ROUTER).execute(
            abi.encodePacked(uint8(0x10)), // V4_SWAP
            inputs,
            block.timestamp + 600
        );

        vm.stopBroadcast();

        console.log("UNIVERSAL ROUTER SWAP EXECUTED");
        console.log("USDC input:", amountIn);
    }
}
