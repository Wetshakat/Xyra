"use client";

import React from "react";
import { useAccount } from "wagmi";
import {
  TrendingUp,
  DollarSign,
  Info,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { formatUnits } from "viem";
import NetworkGuard from "@/components/NetworkGuard";
import StatCard from "@/components/StatCard";
import { useVaultTotalAssets, usePrincipalOf, usePrincipalClaimed } from "../../../hooks/useLotteryActions";
import { useHarvestingState, useWithdrawnState } from "../../../hooks/useVaultReader";
import { useRoundActive } from "../../../hooks/useReadLottery";
import { CONTRACTS, DECIMALS, BASE_SEPOLIA_EXPLORER } from "../../config/contracts";
import tokenVaultABI from "../../../src/contracts/TokenVault.json";
import { useReadContract } from "wagmi";

function useVaultStrategyInfo() {
  const strategy = useReadContract({
    address: CONTRACTS.TOKEN_VAULT,
    abi: tokenVaultABI,
    functionName: "strategy",
  });
  const strategyPaused = useReadContract({
    address: CONTRACTS.TOKEN_VAULT,
    abi: tokenVaultABI,
    functionName: "strategyPaused",
  });
  return { strategy, strategyPaused };
}

function useVaultSharesOf(user: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACTS.TOKEN_VAULT,
    abi: tokenVaultABI,
    functionName: "balanceOf",
    args: user ? [user] : undefined,
    query: { enabled: !!user },
  });
}

function useTotalSupply() {
  return useReadContract({
    address: CONTRACTS.TOKEN_VAULT,
    abi: tokenVaultABI,
    functionName: "totalSupply",
  });
}

export default function VaultPage() {
  const { address, isConnected } = useAccount();

  const { data: totalAssets, isLoading: loadingAssets, refetch: refetchAssets } = useVaultTotalAssets();
  const { data: principalOf } = usePrincipalOf(address);
  const { data: principalClaimed } = usePrincipalClaimed(address);
  const { data: isHarvesting } = useHarvestingState();
  const { data: hasWithdrawn } = useWithdrawnState();
  const { data: roundActive } = useRoundActive();
  const { strategy, strategyPaused } = useVaultStrategyInfo();
  const { data: sharesOf } = useVaultSharesOf(address);
  const { data: totalSupply } = useTotalSupply();

  const tvl = totalAssets ? (totalAssets as bigint) : null;
  const userPrincipal = principalOf ? (principalOf as bigint) : null;
  const userShares = sharesOf ? (sharesOf as bigint) : null;
  const totalSharesSupply = totalSupply ? (totalSupply as bigint) : null;

  // Estimate user's proportional vault position
  const userVaultValue =
    tvl && userShares && totalSharesSupply && totalSharesSupply > 0n
      ? (tvl * userShares) / totalSharesSupply
      : null;

  function refetchAll() {
    refetchAssets();
  }

  return (
    <NetworkGuard>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Vault</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              TokenVault — ERC-4626 yield-bearing vault backing the lottery
            </p>
          </div>
          <button
            onClick={refetchAll}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-white border border-white/10 rounded hover:bg-white/5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Total Assets (TVL)"
            value={
              tvl !== null
                ? `${Number(formatUnits(tvl, DECIMALS.USDC)).toFixed(2)} USDC`
                : "—"
            }
            icon={TrendingUp}
            loading={loadingAssets}
            accent
          />
          <StatCard
            label="Your Principal"
            value={
              isConnected && userPrincipal !== null
                ? `${formatUnits(userPrincipal, DECIMALS.USDC)} USDC`
                : "—"
            }
            icon={DollarSign}
          />
          <StatCard
            label="Harvesting"
            value={isHarvesting ? "Active" : "Idle"}
          />
          <StatCard
            label="Strategy Withdrawn"
            value={hasWithdrawn ? "Yes" : "No"}
          />
        </div>

        {/* Vault details */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-white/10 bg-white/3 p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">Vault Details</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <span className="text-gray-400">Contract</span>
                <a
                  href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.TOKEN_VAULT}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-yellow-400/80 hover:text-yellow-400 font-mono text-xs"
                >
                  {CONTRACTS.TOKEN_VAULT.slice(0, 10)}…
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <span className="text-gray-400">Standard</span>
                <span className="text-white">ERC-4626</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <span className="text-gray-400">Underlying asset</span>
                <span className="text-white">USDC</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <span className="text-gray-400">Strategy</span>
                <span className="text-white font-mono text-xs">
                  {strategy.data
                    ? `${(strategy.data as string).slice(0, 10)}…`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <span className="text-gray-400">Strategy paused</span>
                <span className={strategyPaused.data ? "text-orange-400" : "text-green-400"}>
                  {strategyPaused.data ? "Yes" : "No"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-gray-400">Round active</span>
                <span className={roundActive ? "text-green-400" : "text-gray-400"}>
                  {roundActive ? "Yes" : "No"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/3 p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">Your Position</h2>

            {!isConnected ? (
              <p className="text-sm text-gray-500">
                Connect your wallet to view your vault position.
              </p>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-white/5">
                  <span className="text-gray-400">Principal deposited</span>
                  <span className="text-white">
                    {userPrincipal !== null
                      ? `${formatUnits(userPrincipal, DECIMALS.USDC)} USDC`
                      : "0 USDC"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/5">
                  <span className="text-gray-400">Shares held</span>
                  <span className="text-white font-mono text-xs">
                    {userShares !== null ? userShares.toString() : "0"}
                  </span>
                </div>
                {userVaultValue !== null && (
                  <div className="flex items-center justify-between py-2 border-b border-white/5">
                    <span className="text-gray-400">Estimated value</span>
                    <span className="text-white">
                      {Number(formatUnits(userVaultValue, DECIMALS.USDC)).toFixed(4)} USDC
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between py-2">
                  <span className="text-gray-400">Principal claimed</span>
                  <span className={principalClaimed ? "text-green-400" : "text-gray-400"}>
                    {principalClaimed ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            )}

            {/* Deposit/withdraw note */}
            <div className="rounded-lg bg-blue-500/5 border border-blue-500/15 p-3 mt-2">
              <div className="flex items-start gap-2 text-xs text-blue-300">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  USDC is deposited into this vault when you buy lottery tickets.
                  Principal is redeemable after a round ends via the Lottery page.
                  Direct vault deposits and withdrawals are managed by the{" "}
                  LotteryManager contract.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Strategy note */}
        <div className="rounded-xl border border-white/8 bg-white/3 p-5">
          <h2 className="text-sm font-semibold text-white mb-2">About the Strategy</h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            The vault uses a MockStrategy contract that simulates yield generation. In
            production, this would be replaced by a real yield-generating strategy (e.g.,
            Aave, Compound, or similar). The strategy address is{" "}
            <code className="text-gray-300">{CONTRACTS.STRATEGY}</code>.
          </p>
          <p className="text-xs text-gray-600 mt-2">
            Note: The MockStrategy does not generate real yield. Prize amounts depend on
            the actual on-chain state of <code className="text-gray-400">totalAssets()</code>{" "}
            exceeding <code className="text-gray-400">totalPrincipal</code>.
          </p>
        </div>
      </div>
    </NetworkGuard>
  );
}
