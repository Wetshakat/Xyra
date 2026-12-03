"use client";

import React, { useState, useCallback } from "react";
import { useAccount } from "wagmi";
import {
  ArrowUpDown,
  Info,
  Zap,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Loader2,
  Settings,
} from "lucide-react";
import { formatUnits, parseUnits } from "viem";
import NetworkGuard from "@/components/NetworkGuard";
import WalletRequired from "@/components/WalletRequired";
import TxButton from "@/components/TxButton";
import TxStatus from "@/components/TxStatus";
import { useSwapWrite, SwapDirection } from "../../../hooks/useSwap";
import { useSwapVolume, useEntryAwarded, useVolumeThreshold } from "../../../hooks/useSwapToEarn";
import { useUsdcBalance, useXyraBalance } from "../../../hooks/useTokenBalances";
import { useRoundActive, useRoundId } from "../../../hooks/useReadLottery";
import { CONTRACTS, DECIMALS, SWAP_VOLUME_THRESHOLD, BASE_SEPOLIA_EXPLORER } from "../../config/contracts";

type Token = "USDC" | "XYRA";

const TOKEN_DECIMALS: Record<Token, number> = {
  USDC: DECIMALS.USDC,
  XYRA: DECIMALS.XYRA,
};

export default function SwapPage() {
  const { address, isConnected } = useAccount();

  const [tokenIn, setTokenIn] = useState<Token>("USDC");
  const [tokenOut, setTokenOut] = useState<Token>("XYRA");
  const [amountInStr, setAmountInStr] = useState("");
  const [slippage, setSlippage] = useState(50); // 0.5% = 50 bps
  const [showSlippage, setShowSlippage] = useState(false);

  const direction: SwapDirection =
    tokenIn === "USDC" ? "usdcToXyra" : "xyraToUsdc";

  // Balances
  const { data: usdcBalance, refetch: refetchUsdc } = useUsdcBalance(address);
  const { data: xyraBalance, refetch: refetchXyra } = useXyraBalance(address);

  const tokenInBalance = tokenIn === "USDC" ? usdcBalance : xyraBalance;
  const tokenInDecimals = TOKEN_DECIMALS[tokenIn];
  const tokenOutDecimals = TOKEN_DECIMALS[tokenOut];

  // Round state for swap-to-earn
  const { data: roundActive } = useRoundActive();
  const { data: roundId } = useRoundId();

  // Swap-to-earn reads
  const { data: rawVolume, refetch: refetchVolume } = useSwapVolume(roundId, address);
  const { data: rawThreshold } = useVolumeThreshold();
  const { data: entryAwarded, refetch: refetchEntry } = useEntryAwarded(roundId, address);

  const volumeAccumulated = rawVolume ? (rawVolume as bigint) : 0n;
  const threshold = rawThreshold ? (rawThreshold as bigint) : SWAP_VOLUME_THRESHOLD;
  const thresholdUsdc = Number(formatUnits(threshold, DECIMALS.USDC));
  const volumeUsdc = Number(formatUnits(volumeAccumulated, DECIMALS.USDC));
  const progressPct = Math.min(100, (volumeUsdc / thresholdUsdc) * 100);
  const hasEarned = entryAwarded === true;

  // Parse amount
  const amountInParsed = (() => {
    if (!amountInStr || isNaN(Number(amountInStr))) return 0n;
    try {
      return parseUnits(amountInStr, tokenInDecimals);
    } catch {
      return 0n;
    }
  })();

  const amountInNum = Number(amountInStr) || 0;
  const tokenInBalanceNum = tokenInBalance
    ? Number(formatUnits(tokenInBalance.value, tokenInDecimals))
    : 0;
  const canAfford = amountInNum > 0 && tokenInBalanceNum >= amountInNum;

  // Slippage: amountOutMinimum = 0 for now (no on-chain oracle available)
  // The user is informed of this limitation
  const amountOutMinimum = 0n;

  // Swap hook
  const swap = useSwapWrite();

  function flipTokens() {
    setTokenIn(tokenOut);
    setTokenOut(tokenIn);
    setAmountInStr("");
    swap.reset();
  }

  function setMax() {
    if (!tokenInBalance) return;
    setAmountInStr(formatUnits(tokenInBalance.value, tokenInDecimals));
  }

  async function handleSwap() {
    if (!amountInParsed || amountInParsed === 0n) return;
    await swap.executeSwap(direction, amountInParsed, amountOutMinimum);
  }

  // Refetch balances and earn status after confirmed swap
  React.useEffect(() => {
    if (swap.swapConfirmed) {
      const t = setTimeout(() => {
        refetchUsdc();
        refetchXyra();
        refetchVolume();
        refetchEntry();
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [swap.swapConfirmed]);

  const stepLabels: Record<string, string> = {
    idle: "",
    approvingERC20: "Approving token for Permit2…",
    approvingPermit2: "Approving Universal Router via Permit2…",
    swapping: "Executing swap…",
    done: "Swap confirmed",
    error: swap.errorMsg ?? "Transaction failed",
  };

  const stepStatus = (): "idle" | "pending" | "success" | "error" => {
    if (swap.step === "done") return "success";
    if (swap.step === "error") return "error";
    if (swap.step !== "idle") return "pending";
    return "idle";
  };

  // Will this swap contribute to earn threshold?
  const willContribute =
    roundActive &&
    !hasEarned &&
    tokenIn === "USDC" &&
    amountInNum > 0;

  const willCompleteThreshold =
    willContribute &&
    volumeUsdc + amountInNum >= thresholdUsdc;

  return (
    <NetworkGuard>
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-white">Swap</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            USDC ↔ XYRA via Uniswap v4 on Base Sepolia
          </p>
        </div>

        {/* Swap-to-Earn banner */}
        <div className={`rounded-xl border p-5 ${
          hasEarned
            ? "border-green-500/30 bg-green-500/5"
            : "border-yellow-400/20 bg-yellow-400/5"
        }`}>
          <div className="flex items-center gap-2 mb-3">
            <Zap className={`w-4 h-4 ${hasEarned ? "text-green-400" : "text-yellow-400"}`} />
            <span className="text-sm font-semibold text-white">
              Swap to Earn Lottery Entries
            </span>
            {!roundActive && (
              <span className="ml-auto text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                No active round
              </span>
            )}
          </div>

          {hasEarned ? (
            <div className="flex items-center gap-2 text-sm text-green-400">
              <CheckCircle2 className="w-4 h-4" />
              Entry earned for Round #{roundId?.toString()}
            </div>
          ) : (
            <>
              <p className="text-xs text-gray-400 mb-3">
                Swap at least{" "}
                <span className="text-white font-medium">{thresholdUsdc} USDC</span>{" "}
                worth of qualifying volume through the XYRA pool to earn a lottery entry
                for the active round.
              </p>

              {/* Progress bar */}
              {isConnected && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>
                      {volumeUsdc.toFixed(4)} / {thresholdUsdc} USDC
                    </span>
                    <span>{progressPct.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-black/40 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-400 rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {willCompleteThreshold && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-yellow-400">
              <Zap className="w-3.5 h-3.5" />
              This swap will earn you a lottery entry!
            </div>
          )}

          <div className="mt-3 flex items-start gap-1.5 text-xs text-gray-500">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              The hook only counts swaps routed through the Universal Router (
              <span className="font-mono">
                {CONTRACTS.UNIVERSAL_ROUTER.slice(0, 8)}…
              </span>
              ). Eligibility is determined on-chain by the hook contract.
            </span>
          </div>
        </div>

        {/* Swap card */}
        <div className="rounded-xl border border-white/10 bg-white/3 p-5 space-y-3">
          {/* Slippage header */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">Swap</span>
            <button
              onClick={() => setShowSlippage((v) => !v)}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              Slippage {slippage / 100}%
            </button>
          </div>

          {showSlippage && (
            <div className="p-3 rounded-lg bg-black/40 border border-white/5 text-xs text-gray-400 space-y-2">
              <p className="font-medium text-white">Slippage Tolerance</p>
              <div className="flex gap-2">
                {[10, 50, 100].map((bps) => (
                  <button
                    key={bps}
                    onClick={() => setSlippage(bps)}
                    className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors ${
                      slippage === bps
                        ? "border-yellow-400 text-yellow-400 bg-yellow-400/10"
                        : "border-white/10 text-gray-400 hover:border-white/20"
                    }`}
                  >
                    {bps / 100}%
                  </button>
                ))}
              </div>
              <div className="flex items-start gap-1.5 text-gray-500">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  No on-chain price oracle is available for this pool. Minimum output is
                  currently set to 0, meaning the swap accepts any output amount. Use
                  with caution on low-liquidity pools.
                </span>
              </div>
            </div>
          )}

          {/* Token In */}
          <div className="rounded-lg bg-black/40 border border-white/8 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-500">You pay</span>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>Balance: {tokenInBalanceNum.toFixed(4)}</span>
                <button
                  onClick={setMax}
                  className="text-yellow-400 hover:text-yellow-300 font-medium"
                >
                  MAX
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 shrink-0">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  tokenIn === "USDC" ? "bg-blue-500/20 text-blue-400" : "bg-yellow-400/20 text-yellow-400"
                }`}>
                  {tokenIn === "USDC" ? "$" : "X"}
                </div>
                <span className="text-sm font-medium text-white">{tokenIn}</span>
              </div>
              <input
                type="number"
                placeholder="0.0"
                value={amountInStr}
                onChange={(e) => setAmountInStr(e.target.value)}
                className="flex-1 bg-transparent text-right text-xl font-medium text-white placeholder-gray-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Flip button */}
          <div className="flex justify-center">
            <button
              onClick={flipTokens}
              className="p-2 rounded-full border border-white/10 bg-black/40 text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          {/* Token Out */}
          <div className="rounded-lg bg-black/40 border border-white/8 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-500">You receive (estimated)</span>
              <span className="text-xs text-gray-500">
                Balance: {(tokenOut === "USDC" ? usdcBalance : xyraBalance)
                  ? Number(formatUnits((tokenOut === "USDC" ? usdcBalance! : xyraBalance!).value, tokenOutDecimals)).toFixed(4)
                  : "—"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 shrink-0">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  tokenOut === "USDC" ? "bg-blue-500/20 text-blue-400" : "bg-yellow-400/20 text-yellow-400"
                }`}>
                  {tokenOut === "USDC" ? "$" : "X"}
                </div>
                <span className="text-sm font-medium text-white">{tokenOut}</span>
              </div>
              <div className="flex-1 text-right">
                <span className="text-xl font-medium text-gray-500">
                  ~
                </span>
                <span className="text-xs text-gray-600 ml-1">
                  (no oracle available)
                </span>
              </div>
            </div>
          </div>

          {/* Pool info */}
          <div className="text-xs text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>Pool fee</span>
              <span>0.3%</span>
            </div>
            <div className="flex justify-between">
              <span>Route</span>
              <span>Uniswap v4 • Universal Router</span>
            </div>
            <div className="flex justify-between">
              <span>Hook</span>
              <a
                href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.XYRA_HOOK}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-yellow-400/70 hover:text-yellow-400 inline-flex items-center gap-1"
              >
                XYRA Hook
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Swap button */}
          {!isConnected ? (
            <WalletRequired message="Connect your wallet to swap." />
          ) : (
            <>
              <TxButton
                onClick={handleSwap}
                loading={swap.isLoading}
                loadingLabel={stepLabels[swap.step] || "Processing…"}
                disabled={!amountInParsed || amountInParsed === 0n || !canAfford}
                fullWidth
              >
                {!canAfford && amountInNum > 0
                  ? "Insufficient balance"
                  : amountInParsed === 0n
                  ? "Enter an amount"
                  : `Swap ${tokenIn} → ${tokenOut}`}
              </TxButton>

              <TxStatus
                status={stepStatus()}
                hash={swap.swapTxHash}
                errorMessage={swap.errorMsg}
                pendingLabel={stepLabels[swap.step] || "Processing…"}
                successLabel="Swap confirmed! Balances updated."
              />

              {swap.step !== "idle" && swap.step !== "done" && swap.step !== "error" && (
                <div className="text-xs text-gray-500 text-center">
                  Step: {swap.step} — {stepLabels[swap.step]}
                </div>
              )}
            </>
          )}
        </div>

        {/* Technical note */}
        <div className="rounded-xl border border-white/8 p-4 text-xs text-gray-500 space-y-1.5">
          <p className="font-medium text-gray-400">How this swap works</p>
          <p>
            Swaps are routed through the Uniswap v4 Universal Router using the{" "}
            <code className="text-gray-300">V4_SWAP</code> command (
            <code className="text-gray-300">0x10</code>). The flow is:
            ERC-20 approve → Permit2 approve → <code className="text-gray-300">execute()</code>.
            The active XYRA hook evaluates your USDC volume and awards a lottery entry once
            you cross the {thresholdUsdc} USDC threshold.
          </p>
        </div>
      </div>
    </NetworkGuard>
  );
}
