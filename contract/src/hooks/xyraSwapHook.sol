// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IHooks} from "v4-core/interfaces/IHooks.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {Hooks} from "v4-core/libraries/Hooks.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";
import {Currency} from "v4-core/types/Currency.sol";
import {BalanceDelta, BalanceDeltaLibrary} from "v4-core/types/BalanceDelta.sol";
import {BeforeSwapDelta} from "v4-core/types/BeforeSwapDelta.sol";

interface IXyraLotteryManager {
    function addSwapEntry(address user) external;
    function roundActive() external view returns (bool);
    function roundId() external view returns (uint256);
    function roundEndTimestamp() external view returns (uint256);
}

interface IUniversalRouterSender {
    function msgSender() external view returns (address);
}

contract XyraSwapHook is IHooks {
    using BalanceDeltaLibrary for BalanceDelta;

    error OnlyPoolManager();
    error InvalidConfiguration();
    error InvalidPool();
    error InvalidRouter();
    error InvalidUser();

    IPoolManager public immutable poolManager;
    IXyraLotteryManager public immutable lotteryManager;
    IUniversalRouterSender public immutable universalRouter;

    address public immutable usdc;
    address public immutable currency0;
    address public immutable currency1;
    uint24 public immutable poolFee;
    int24 public immutable poolTickSpacing;
    uint256 public immutable volumeThreshold;

    mapping(uint256 => mapping(address => uint256)) public volumeByRound;
    mapping(uint256 => mapping(address => bool)) public entryAwarded;

    event SwapVolumeRecorded(
        uint256 indexed roundId,
        address indexed user,
        uint256 usdcVolume,
        uint256 cumulativeVolume
    );

    event SwapEntryEarned(uint256 indexed roundId, address indexed user);

    constructor(
        IPoolManager _poolManager,
        IXyraLotteryManager _lotteryManager,
        IUniversalRouterSender _universalRouter,
        address _usdc,
        address _currency0,
        address _currency1,
        uint24 _poolFee,
        int24 _poolTickSpacing,
        uint256 _volumeThreshold
    ) {
        if (
            address(_poolManager) == address(0) ||
            address(_lotteryManager) == address(0) ||
            address(_universalRouter) == address(0) ||
            _usdc == address(0) ||
            _currency0 == address(0) ||
            _currency1 == address(0) ||
            _currency0 >= _currency1 ||
            (_usdc != _currency0 && _usdc != _currency1) ||
            _volumeThreshold == 0 ||
            _poolTickSpacing <= 0
        ) revert InvalidConfiguration();

        poolManager = _poolManager;
        lotteryManager = _lotteryManager;
        universalRouter = _universalRouter;
        usdc = _usdc;
        currency0 = _currency0;
        currency1 = _currency1;
        poolFee = _poolFee;
        poolTickSpacing = _poolTickSpacing;
        volumeThreshold = _volumeThreshold;

        Hooks.Permissions memory permissions = Hooks.Permissions({
            beforeInitialize: false,
            afterInitialize: false,
            beforeAddLiquidity: false,
            afterAddLiquidity: false,
            beforeRemoveLiquidity: false,
            afterRemoveLiquidity: false,
            beforeSwap: false,
            afterSwap: true,
            beforeDonate: false,
            afterDonate: false,
            beforeSwapReturnDelta: false,
            afterSwapReturnDelta: false,
            afterAddLiquidityReturnDelta: false,
            afterRemoveLiquidityReturnDelta: false
        });

        Hooks.validateHookPermissions(IHooks(address(this)), permissions);
    }

    function afterSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        BalanceDelta delta,
        bytes calldata
    ) external override returns (bytes4, int128) {
        if (msg.sender != address(poolManager)) revert OnlyPoolManager();

        if (
            Currency.unwrap(key.currency0) != currency0 ||
            Currency.unwrap(key.currency1) != currency1 ||
            key.fee != poolFee ||
            key.tickSpacing != poolTickSpacing ||
            address(key.hooks) != address(this)
        ) revert InvalidPool();

        // The PoolManager sees the router as the swap caller.
        if (sender != address(universalRouter)) revert InvalidRouter();

        // Resolve the original user from the router's active execution context.
        address user;
        try universalRouter.msgSender() returns (address resolvedUser) {
            user = resolvedUser;
        } catch {
            revert InvalidUser();
        }

        if (user == address(0) || user == address(this)) revert InvalidUser();

        if (
            !lotteryManager.roundActive() ||
            block.timestamp >= lotteryManager.roundEndTimestamp()
        ) {
            return (IHooks.afterSwap.selector, 0);
        }

        int256 usdcDelta = usdc == currency0
            ? int256(delta.amount0())
            : int256(delta.amount1());

        uint256 usdcVolume = uint256(
            usdcDelta < 0 ? -usdcDelta : usdcDelta
        );

        if (usdcVolume == 0) {
            return (IHooks.afterSwap.selector, 0);
        }

        uint256 currentRound = lotteryManager.roundId();

        if (!entryAwarded[currentRound][user]) {
            uint256 cumulative = volumeByRound[currentRound][user] + usdcVolume;
            volumeByRound[currentRound][user] = cumulative;

            emit SwapVolumeRecorded(
                currentRound,
                user,
                usdcVolume,
                cumulative
            );

            if (cumulative >= volumeThreshold) {
                // Set before the external call; a revert rolls this back too.
                entryAwarded[currentRound][user] = true;
                lotteryManager.addSwapEntry(user);

                emit SwapEntryEarned(currentRound, user);
            }
        }

        return (IHooks.afterSwap.selector, 0);
    }

    // These callbacks are disabled by this hook's permission configuration.

    function beforeInitialize(address, PoolKey calldata, uint160)
        external pure override returns (bytes4)
    {
        return IHooks.beforeInitialize.selector;
    }

    function afterInitialize(address, PoolKey calldata, uint160, int24)
        external pure override returns (bytes4)
    {
        return IHooks.afterInitialize.selector;
    }

    function beforeAddLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        bytes calldata
    ) external pure override returns (bytes4) {
        return IHooks.beforeAddLiquidity.selector;
    }

    function afterAddLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        BalanceDelta,
        BalanceDelta,
        bytes calldata
    ) external pure override returns (bytes4, BalanceDelta) {
        return (IHooks.afterAddLiquidity.selector, BalanceDelta.wrap(0));
    }

    function beforeRemoveLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        bytes calldata
    ) external pure override returns (bytes4) {
        return IHooks.beforeRemoveLiquidity.selector;
    }

    function afterRemoveLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        BalanceDelta,
        BalanceDelta,
        bytes calldata
    ) external pure override returns (bytes4, BalanceDelta) {
        return (IHooks.afterRemoveLiquidity.selector, BalanceDelta.wrap(0));
    }

    function beforeSwap(
        address,
        PoolKey calldata,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) external pure override returns (bytes4, BeforeSwapDelta, uint24) {
        return (
            IHooks.beforeSwap.selector,
            BeforeSwapDelta.wrap(0),
            0
        );
    }

    function beforeDonate(
        address,
        PoolKey calldata,
        uint256,
        uint256,
        bytes calldata
    ) external pure override returns (bytes4) {
        return IHooks.beforeDonate.selector;
    }

    function afterDonate(
        address,
        PoolKey calldata,
        uint256,
        uint256,
        bytes calldata
    ) external pure override returns (bytes4) {
        return IHooks.afterDonate.selector;
    }
}
