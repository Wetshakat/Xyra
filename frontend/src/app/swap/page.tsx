"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { formatUnits, parseUnits } from "viem";
import { useUSDCBalance, useXYRABalance, useERC20Allowance } from "../../../hooks/useTokenBalances";
import { useSwapWrite } from "../../../hooks/useSwap";
import {
  useSwapVolume,
  useEntryAwarded,
  useVolumeThreshold,
} from "../../../hooks/useSwapToEarn";
import { useRoundId, useRoundActive } from "../../../hooks/useReadLottery";
import { CONTRACTS, DECIMALS, BASE_SEPOLIA_EXPLORER, SWAP_VOLUME_THRESHOLD } from "../../config/contracts";
import {
  ArrowDownUp,
  Loader,
  CheckCircle,
  AlertCircle,
  Trophy,
  TrendingUp,
  ExternalLink,
  Info,
} from "lucide-react";

type SwapDirection = "usdcToXyra" | "xyraToUsdc";

export default function SwapPage() {
  const { address, isConnected } = useAccount();

  const [direction, setDirection] = useState<SwapDirection>("usdcToXyra");
  const [inputAmount, setInputAmount] = useState("");
  const [slippage, setSlippage] = useState("0.5"); // 0.5%

  const { data: usdcBalance } = useUSDCBalance(address);
  const { data: xyraBalance } = useXYRABalance(address);
  const { data: roundId } = useRoundId();
  const { data: roundActive } = useRoundActive();
  const { data: volumeThreshold } = useVolumeThreshold();
  const { data: swapVolume } = useSwapVolume(roundId, address);
  const { data: entryAwarded } = useEntryAwarded(roundId, address);

  const { executeSwap, reset, step, errorMsg, isLoading, swapTxHash, swapConfirmed } =
    useSwapWrite();

  const tokenIn = direction === "usdcToXyra" ? CONTRACTS.USDC : CONTRACTS.XYRA;
  const tokenOut = direction === "usdcToXyra" ? CONTRACTS.XYRA : CONTRACTS.USDC;
  const decimalsIn = direction === "usdcToXyra" ? DECIMALS.USDC : DECIMALS.XYRA;
  const decimalsOut = direction === "usdcToXyra" ? DECIMALS.XYRA : DECIMALS.USDC;
  const symbolIn = direction === "usdcToXyra" ? "USDC" : "XYRA";
  const symbolOut = direction === "usdcToXyra" ? "XYRA" : "USDC";

  const balanceIn =
    direction === "usdcToXyra"
      ? usdcBalance?.value || 0n
      : xyraBalance?.value || 0n;

  const inputAmountWei =
    inputAmount && !isNaN(parseFloat(inputAmount))
      ? parseUnits(inputAmount, decimalsIn)
      : 0n;

  // Simple 1:1 estimate for demonstration (in production, fetch from pool)
  // In reality, you'd query the PoolManager or use a quoter
  const estimatedOutput = inputAmountWei; // Placeholder
  const slippageMultiplier = 1 - parseFloat(slippage) / 100;
  const minOutput = BigInt(
    Math.floor(Number(estimatedOutput) * slippageMultiplier)
  );

  const threshold = volumeThreshold || SWAP_VOLUME_THRESHOLD;
  const currentVolume = swapVolume || 0n;
  const progressPercent = Number((currentVolume * 100n) / threshold);
  const qualifyingVolumeUSDC = formatUnits(threshold, DECIMALS.USDC);
  const currentVolumeUSDC = formatUnits(currentVolume, DECIMALS.USDC);

  const handleSwap = async () => {
    if (!address || inputAmountWei === 0n) return;
    await executeSwap(direction, inputAmountWei, minOutput);
  };

  const handleFlipDirection = () => {
    setDirection((prev) =>
      prev === "usdcToXyra" ? "xyraToUsdc" : "usdcToXyra"
    );
    setInputAmount("");
  };

  useEffect(() => {
    if (swapConfirmed) {
      setInputAmount("");
      // Optionally refetch balances and volume here
    }
  }, [swapConfirmed]);

  if (!isConnected || !address) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <TrendingUp className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-white mb-4">
          Connect to Swap
        </h1>
        <p className="text-gray-400">
          Please connect your wallet to access the swap interface.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Swap</h1>
        <p className="text-gray-400">
          Swap USDC and XYRA through Uniswap v4 — Earn lottery entries by swapping!
        </p>
      </div>

      {/* Swap-to-Earn Banner */}
      {roundActive && (
        <div className="mb-8 bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-transparent border border-purple-500/20 rounded-lg p-6">
          <div className="flex items-start gap-4">
            <Trophy className="w-8 h-8 text-purple-400 shrink-0" />
            <div className="flex-1">
              <h2 className="text-xl font-bold text-white mb-2">
                Swap to Earn Lottery Entries
              </h2>
              <p className="text-gray-300 mb-4">
                Swap at least <span className="font-semibold text-white">{qualifyingVolumeUSDC} USDC</span> worth
                of volume through the XYRA pool to earn a lottery entry for the
                active round.
              </p>

              <div className="mb-3">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-400">Your Progress</span>
                  <span className="font-semibold text-white">
                    {currentVolumeUSDC} / {qualifyingVolumeUSDC} USDC
                  </span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-purple-400 transition-all duration-500"
                    style={{ width: `${Math.min(progressPercent, 100)}%` }}
                  />
                </div>
              </div>

              {entryAwarded ? (
                <div className="flex items-center gap-2 text-green-400">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold">Entry Earned!</span>
                </div>
              ) : progressPercent >= 100 ? (
                <div className="flex items-center gap-2 text-yellow-400">
                  <Info className="w-5 h-5" />
                  <span className="font-semibold">Threshold reached — entry pending confirmation</span>
                </div>
              ) : (
                <div className="text-sm text-gray-400">
                  Swap {parseFloat(qualifyingVolumeUSDC) - parseFloat(currentVolumeUSDC)} more USDC to qualify
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Swap Interface */}
      <div className="bg-zinc-900 border border-white/10 rounded-lg p-6 mb-6">
        <div className="mb-6">
          {/* Token Input */}
          <div className="bg-black border border-white/10 rounded-lg p-4 mb-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">You Pay</span>
              <span className="text-sm text-gray-400">
                Balance:{" "}
                {formatUnits(balanceIn, decimalsIn).slice(0, 8)} {symbolIn}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                value={inputAmount}
                onChange={(e) => setInputAmount(e.target.value)}
                placeholder="0.0"
                className="flex-1 bg-transparent text-2xl text-white outline-none"
              />
              <div className="px-4 py-2 bg-zinc-800 rounded-lg font-semibold text-white">
                {symbolIn}
              </div>
            </div>
            <button
              onClick={() =>
                setInputAmount(formatUnits(balanceIn, decimalsIn))
              }
              className="mt-2 text-xs text-yellow-400 hover:underline"
            >
              Max
            </button>
          </div>

          {/* Swap Direction Button */}
          <div className="flex justify-center -my-3 relative z-10">
            <button
              onClick={handleFlipDirection}
              className="p-2 bg-zinc-800 border border-white/10 rounded-lg hover:bg-zinc-700 transition-colors"
            >
              <ArrowDownUp className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Token Output */}
          <div className="bg-black border border-white/10 rounded-lg p-4 mt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">You Receive (est.)</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 text-2xl text-gray-400">
                {inputAmount && !isNaN(parseFloat(inputAmount))
                  ? formatUnits(estimatedOutput, decimalsOut).slice(0, 8)
                  : "0.0"}
              </div>
              <div className="px-4 py-2 bg-zinc-800 rounded-lg font-semibold text-white">
                {symbolOut}
              </div>
            </div>
            <div className="mt-2 text-xs text-gray-500">
              Minimum received (after {slippage}% slippage):{" "}
              {formatUnits(minOutput, decimalsOut).slice(0, 8)} {symbolOut}
            </div>
          </div>
        </div>

        {/* Slippage Settings */}
        <div className="mb-6 p-4 bg-black border border-white/10 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">Slippage Tolerance</span>
            <span className="text-sm font-semibold text-white">{slippage}%</span>
          </div>
          <div className="flex gap-2">
            {["0.1", "0.5", "1.0"].map((s) => (
              <button
                key={s}
                onClick={() => setSlippage(s)}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  slippage === s
                    ? "bg-yellow-400 text-black"
                    : "bg-zinc-800 text-gray-400 hover:bg-zinc-700"
                }`}
              >
                {s}%
              </button>
            ))}
            <input
              type="number"
              value={slippage}
              onChange={(e) => setSlippage(e.target.value)}
              className="flex-1 px-3 py-1 bg-zinc-800 text-white rounded text-sm outline-none"
              step="0.1"
              min="0.1"
              max="50"
            />
          </div>
        </div>

        {/* Swap Button */}
        <button
          onClick={handleSwap}
          disabled={
            isLoading ||
            !inputAmount ||
            parseFloat(inputAmount) <= 0 ||
            inputAmountWei > balanceIn
          }
          className="w-full px-6 py-4 bg-yellow-400 text-black rounded-lg font-semibold text-lg hover:bg-yellow-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              {step === "approvingERC20"
                ? "Approving Token..."
                : step === "approvingPermit2"
                ? "Approving Permit2..."
                : "Swapping..."}
            </>
          ) : inputAmountWei > balanceIn ? (
            "Insufficient Balance"
          ) : !inputAmount || parseFloat(inputAmount) <= 0 ? (
            "Enter Amount"
          ) : (
            `Swap ${symbolIn} for ${symbolOut}`
          )}
        </button>

        {errorMsg && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {swapTxHash && (
          <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>Swap transaction submitted!</span>
            <a
              href={`${BASE_SEPOLIA_EXPLORER}/tx/${swapTxHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto text-yellow-400 hover:underline inline-flex items-center gap-1"
            >
              View <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      {/* Pool Info */}
      <div className="bg-zinc-900 border border-white/10 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Pool Information</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Pool</span>
            <span className="text-white font-mono">USDC/XYRA</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Fee Tier</span>
            <span className="text-white">0.3%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Hook</span>
            <a
              href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.XYRA_HOOK}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-yellow-400 hover:underline font-mono text-xs inline-flex items-center gap-1"
            >
              {CONTRACTS.XYRA_HOOK.slice(0, 10)}...
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
