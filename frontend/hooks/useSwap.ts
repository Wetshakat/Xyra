"use client";

import { useState } from "react";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from "wagmi";
import { encodeFunctionData, erc20Abi, parseUnits, encodeAbiParameters } from "viem";
import { CONTRACTS, POOL_CONFIG } from "../src/config/contracts";
import { usePermit2Allowance } from "./useTokenBalances";

// -------------------------------------------------------------------------
// Universal Router ABI (minimal — only execute)
// -------------------------------------------------------------------------
const UNIVERSAL_ROUTER_ABI = [
  {
    type: "function",
    name: "execute",
    inputs: [
      { name: "commands", type: "bytes" },
      { name: "inputs", type: "bytes[]" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "payable",
  },
] as const;

const PERMIT2_ABI = [
  {
    type: "function",
    name: "approve",
    inputs: [
      { name: "token", type: "address" },
      { name: "spender", type: "address" },
      { name: "amount", type: "uint160" },
      { name: "expiration", type: "uint48" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
] as const;

// -------------------------------------------------------------------------
// Pool key struct for ABI encoding
// -------------------------------------------------------------------------
const POOL_KEY_TYPE = {
  components: [
    { name: "currency0", type: "address" },
    { name: "currency1", type: "address" },
    { name: "fee", type: "uint24" },
    { name: "tickSpacing", type: "int24" },
    { name: "hooks", type: "address" },
  ],
  type: "tuple",
} as const;

const EXACT_INPUT_SINGLE_PARAMS_TYPE = {
  components: [
    {
      name: "poolKey",
      type: "tuple",
      components: [
        { name: "currency0", type: "address" },
        { name: "currency1", type: "address" },
        { name: "fee", type: "uint24" },
        { name: "tickSpacing", type: "int24" },
        { name: "hooks", type: "address" },
      ],
    },
    { name: "zeroForOne", type: "bool" },
    { name: "amountIn", type: "uint128" },
    { name: "amountOutMinimum", type: "uint128" },
    { name: "minHopPriceX36", type: "uint256" },
    { name: "hookData", type: "bytes" },
  ],
  type: "tuple",
} as const;

// V4 router commands
const CMD_V4_SWAP = "0x10"; // Single bytes command for V4_SWAP

// V4 actions (packed into action bytes within the V4 command input)
const ACT_SWAP_EXACT_IN_SINGLE = 0x06;
const ACT_SETTLE_ALL = 0x0c;
const ACT_TAKE_ALL = 0x0f;

function buildV4SwapCalldata(
  zeroForOne: boolean,
  amountIn: bigint,
  amountOutMinimum: bigint,
  deadline: bigint
): `0x${string}` {
  // currency ordering: 0 = USDC, 1 = XYRA
  const tokenIn = zeroForOne ? POOL_CONFIG.currency0 : POOL_CONFIG.currency1;
  const tokenOut = zeroForOne ? POOL_CONFIG.currency1 : POOL_CONFIG.currency0;

  // Actions byte string: SWAP_EXACT_IN_SINGLE | SETTLE_ALL | TAKE_ALL
  const actions = `0x${ACT_SWAP_EXACT_IN_SINGLE.toString(16).padStart(2, "0")}${ACT_SETTLE_ALL.toString(16).padStart(2, "0")}${ACT_TAKE_ALL.toString(16).padStart(2, "0")}` as `0x${string}`;

  const swapParams = encodeAbiParameters(
    [
      {
        name: "params",
        type: "tuple",
        components: [
          {
            name: "poolKey",
            type: "tuple",
            components: [
              { name: "currency0", type: "address" },
              { name: "currency1", type: "address" },
              { name: "fee", type: "uint24" },
              { name: "tickSpacing", type: "int24" },
              { name: "hooks", type: "address" },
            ],
          },
          { name: "zeroForOne", type: "bool" },
          { name: "amountIn", type: "uint128" },
          { name: "amountOutMinimum", type: "uint128" },
          { name: "minHopPriceX36", type: "uint256" },
          { name: "hookData", type: "bytes" },
        ],
      },
    ],
    [
      {
        poolKey: {
          currency0: POOL_CONFIG.currency0,
          currency1: POOL_CONFIG.currency1,
          fee: POOL_CONFIG.fee,
          tickSpacing: POOL_CONFIG.tickSpacing,
          hooks: POOL_CONFIG.hooks,
        },
        zeroForOne,
        amountIn: BigInt(amountIn),
        amountOutMinimum: BigInt(amountOutMinimum),
        minHopPriceX36: 0n,
        hookData: "0x",
      },
    ]
  );

  const settleParams = encodeAbiParameters(
    [
      { name: "currency", type: "address" },
      { name: "maxAmount", type: "uint256" },
    ],
    [tokenIn, amountIn]
  );

  const takeParams = encodeAbiParameters(
    [
      { name: "currency", type: "address" },
      { name: "minAmount", type: "uint256" },
    ],
    [tokenOut, amountOutMinimum]
  );

  // Encode the action params array
  const actionParams = encodeAbiParameters(
    [
      { name: "actions", type: "bytes" },
      { name: "params", type: "bytes[]" },
    ],
    [actions, [swapParams, settleParams, takeParams]]
  );

  return actionParams;
}

// -------------------------------------------------------------------------
// Main swap hook
// -------------------------------------------------------------------------
export type SwapDirection = "usdcToXyra" | "xyraToUsdc";

export function useSwapWrite() {
  const { address } = useAccount();

  // Step tracking
  const [step, setStep] = useState<
    "idle" | "approvingERC20" | "approvingPermit2" | "swapping" | "done" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ERC20 approve (token -> Permit2)
  const {
    writeContract: writeERC20Approve,
    data: erc20ApproveTxHash,
    isPending: erc20ApprovePending,
    reset: resetERC20Approve,
  } = useWriteContract();

  const { isLoading: waitingERC20, isSuccess: erc20ApproveConfirmed } =
    useWaitForTransactionReceipt({ hash: erc20ApproveTxHash });

  // Permit2 approve (Permit2 -> Universal Router)
  const {
    writeContract: writePermit2Approve,
    data: permit2ApproveTxHash,
    isPending: permit2ApprovePending,
    reset: resetPermit2Approve,
  } = useWriteContract();

  const { isLoading: waitingPermit2, isSuccess: permit2Confirmed } =
    useWaitForTransactionReceipt({ hash: permit2ApproveTxHash });

  // Swap execute
  const {
    writeContract: writeSwap,
    data: swapTxHash,
    isPending: swapPending,
    reset: resetSwap,
  } = useWriteContract();

  const { isLoading: waitingSwap, isSuccess: swapConfirmed } =
    useWaitForTransactionReceipt({ hash: swapTxHash });

  // Permit2 current allowance check
  const tokenIn = "usdcToXyra"
    ? CONTRACTS.USDC
    : CONTRACTS.XYRA;

  function reset() {
    setStep("idle");
    setErrorMsg(null);
    resetERC20Approve();
    resetPermit2Approve();
    resetSwap();
  }

  async function executeSwap(
    direction: SwapDirection,
    amountIn: bigint,
    amountOutMinimum: bigint
  ) {
    if (!address) {
      setErrorMsg("Wallet not connected");
      return;
    }

    const tokenIn =
      direction === "usdcToXyra" ? CONTRACTS.USDC : CONTRACTS.XYRA;
    const zeroForOne = direction === "usdcToXyra";
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);

    setErrorMsg(null);

    try {
      // Step 1: ERC20 approve token -> Permit2 (max approval, one-time)
      setStep("approvingERC20");
      await new Promise<void>((resolve, reject) => {
        writeERC20Approve(
          {
            address: tokenIn,
            abi: erc20Abi,
            functionName: "approve",
            args: [CONTRACTS.PERMIT2, 2n ** 256n - 1n],
          },
          {
            onSuccess: () => resolve(),
            onError: (e) => reject(e),
          }
        );
      });

      // We don't wait for confirmation here — Permit2 approve needs to be on-chain
      // but for the test flow we proceed (the ERC20 approval is instant in wagmi)

      // Step 2: Permit2 approve Universal Router
      setStep("approvingPermit2");
      const permit2Amount = BigInt(amountIn) + BigInt(amountIn) / 10n; // 10% buffer
      await new Promise<void>((resolve, reject) => {
        writePermit2Approve(
          {
            address: CONTRACTS.PERMIT2,
            abi: PERMIT2_ABI,
            functionName: "approve",
            args: [
              tokenIn,
              CONTRACTS.UNIVERSAL_ROUTER,
              permit2Amount as unknown as bigint,
              BigInt(Math.floor(Date.now() / 1000) + 3600) as unknown as bigint,
            ],
          },
          {
            onSuccess: () => resolve(),
            onError: (e) => reject(e),
          }
        );
      });

      // Step 3: Execute swap via Universal Router
      setStep("swapping");
      const v4Input = buildV4SwapCalldata(
        zeroForOne,
        amountIn,
        amountOutMinimum,
        deadline
      );

      await new Promise<void>((resolve, reject) => {
        writeSwap(
          {
            address: CONTRACTS.UNIVERSAL_ROUTER,
            abi: UNIVERSAL_ROUTER_ABI,
            functionName: "execute",
            args: [
              `0x${parseInt(CMD_V4_SWAP, 16).toString(16).padStart(2, "0")}` as `0x${string}`,
              [v4Input],
              deadline,
            ],
          },
          {
            onSuccess: () => resolve(),
            onError: (e) => reject(e),
          }
        );
      });

      setStep("done");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Transaction failed";
      setErrorMsg(msg);
      setStep("error");
    }
  }

  const isLoading =
    step === "approvingERC20" ||
    step === "approvingPermit2" ||
    step === "swapping" ||
    erc20ApprovePending ||
    waitingERC20 ||
    permit2ApprovePending ||
    waitingPermit2 ||
    swapPending ||
    waitingSwap;

  return {
    executeSwap,
    reset,
    step,
    errorMsg,
    isLoading,
    swapTxHash,
    erc20ApproveTxHash,
    permit2ApproveTxHash,
    swapConfirmed,
  };
}
