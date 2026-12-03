"use client";

import React from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import {
  Ticket,
  ArrowLeftRight,
  Trophy,
  Timer,
  Users,
  DollarSign,
  TrendingUp,
  Zap,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { formatUnits } from "viem";
import NetworkGuard from "@/components/NetworkGuard";
import StatCard from "@/components/StatCard";
import {
  useRoundActive,
  useRoundId,
  useRoundEndTimestamp,
  useEntryCount,
  useWinner,
  usePrizeAmountRedeemed,
} from "../../../hooks/useReadLottery";
import { useUsdcBalance, useXyraBalance } from "../../../hooks/useTokenBalances";
import { useVaultTotalAssets, usePrincipalOf } from "../../../hooks/useLotteryActions";
import { DECIMALS } from "../../config/contracts";
import Countdown from "../components/Countdown";

export default function DashboardPage() {
  const { address, isConnected } = useAccount();

  const { data: roundActive, isLoading: loadingRound, refetch: refetchRound } = useRoundActive();
  const { data: roundId } = useRoundId();
  const { data: roundEndTimestamp } = useRoundEndTimestamp();
  const { data: entryCount } = useEntryCount();
  const { data: winner } = useWinner();
  const { data: prizeAmount } = usePrizeAmountRedeemed();
  const { data: usdcBalance } = useUsdcBalance(address);
  const { data: xyraBalance } = useXyraBalance(address);
  const { data: vaultAssets } = useVaultTotalAssets();
  const { data: principalOf } = usePrincipalOf(address);

  const roundEndSec = roundEndTimestamp ? Number(roundEndTimestamp) : 0;
  const nowSec = Math.floor(Date.now() / 1000);
  const roundEnded = roundEndSec > 0 && nowSec >= roundEndSec;

  const roundStatus = roundActive
    ? "Active"
    : roundEndSec > 0
    ? "Ended"
    : "Pending";

  function refetchAll() {
    refetchRound();
  }

  return (
    <NetworkGuard>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              XYRA — No-Loss Lottery on Base Sepolia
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

        {/* Round status banner */}
        <div className={`rounded-xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          roundActive
            ? "border-yellow-400/30 bg-yellow-400/5"
            : "border-white/10 bg-white/3"
        }`}>
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
              roundActive ? "bg-yellow-400/20" : "bg-white/5"
            }`}>
              <Ticket className={`w-6 h-6 ${roundActive ? "text-yellow-400" : "text-gray-500"}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold text-white">
                  {roundId ? `Round #${roundId.toString()}` : "No Active Round"}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  roundActive
                    ? "bg-green-500/20 text-green-400"
                    : roundStatus === "Ended"
                    ? "bg-orange-500/20 text-orange-400"
                    : "bg-gray-500/20 text-gray-400"
                }`}>
                  {roundStatus}
                </span>
              </div>
              {roundActive && roundEndTimestamp && (
                <div className="flex items-center gap-1.5 mt-1 text-sm text-gray-400">
                  <Timer className="w-3.5 h-3.5" />
                  <span>Ends in</span>
                  <Countdown targetTimestamp={Number(roundEndTimestamp)} />
                </div>
              )}
              {!roundActive && roundStatus === "Ended" && (
                <p className="text-sm text-gray-400 mt-1">
                  Round ended — waiting for randomness fulfillment
                </p>
              )}
            </div>
          </div>
          <Link
            href="/lottery"
            className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 text-black rounded text-sm font-semibold hover:bg-yellow-300 transition-colors self-start md:self-auto"
          >
            {roundActive ? "Buy Tickets" : "View Lottery"}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Total Entries"
            value={entryCount?.toString() ?? "—"}
            icon={Users}
            loading={!entryCount && loadingRound}
          />
          <StatCard
            label="Prize Pool"
            value={
              prizeAmount
                ? `${formatUnits(prizeAmount, DECIMALS.USDC)} USDC`
                : "—"
            }
            icon={Trophy}
            accent
          />
          <StatCard
            label="Vault TVL"
            value={
              vaultAssets
                ? `${Number(formatUnits(vaultAssets as bigint, DECIMALS.USDC)).toFixed(2)} USDC`
                : "—"
            }
            icon={TrendingUp}
          />
          <StatCard
            label="Your Principal"
            value={
              isConnected && principalOf
                ? `${formatUnits(principalOf as bigint, DECIMALS.USDC)} USDC`
                : isConnected ? "0 USDC" : "—"
            }
            icon={DollarSign}
          />
        </div>

        {/* Winner display */}
        {winner && winner !== "0x0000000000000000000000000000000000000000" && (
          <div className="rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-5">
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span className="font-semibold text-yellow-400">Round Winner</span>
            </div>
            <p className="text-sm font-mono text-gray-300 break-all">{winner}</p>
            {winner === address && (
              <div className="mt-3">
                <p className="text-sm text-green-400 font-medium mb-2">
                  🎉 Congratulations! You won this round.
                </p>
                <Link
                  href="/lottery"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-400 text-black rounded text-sm font-semibold hover:bg-yellow-300 transition-colors"
                >
                  Claim Prize
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* User balances */}
        {isConnected && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/8 bg-white/3 p-5">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">
                Your Balances
              </p>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <span className="text-xs font-bold text-blue-400">$</span>
                    </div>
                    <span className="text-sm text-gray-300">USDC</span>
                  </div>
                  <span className="text-sm font-medium text-white">
                    {usdcBalance
                      ? Number(usdcBalance.formatted).toFixed(4)
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-yellow-400/20 flex items-center justify-center">
                      <span className="text-xs font-bold text-yellow-400">X</span>
                    </div>
                    <span className="text-sm text-gray-300">XYRA</span>
                  </div>
                  <span className="text-sm font-medium text-white">
                    {xyraBalance
                      ? Number(xyraBalance.formatted).toFixed(4)
                      : "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick actions */}
            <div className="rounded-xl border border-white/8 bg-white/3 p-5">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">
                Quick Actions
              </p>
              <div className="space-y-2">
                <Link
                  href="/lottery"
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/8 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <Ticket className="w-4 h-4 text-yellow-400" />
                    <span className="text-sm text-gray-300">Buy Tickets</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-600 group-hover:text-gray-400 transition-colors" />
                </Link>
                <Link
                  href="/swap"
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/8 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <ArrowLeftRight className="w-4 h-4 text-yellow-400" />
                    <span className="text-sm text-gray-300">Swap Tokens</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-600 group-hover:text-gray-400 transition-colors" />
                </Link>
                <Link
                  href="/swap"
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/8 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <span className="text-sm text-gray-300">
                      Swap to Earn Entry
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-600 group-hover:text-gray-400 transition-colors" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* How it works */}
        <div className="rounded-xl border border-white/8 bg-white/3 p-6">
          <h2 className="text-base font-semibold text-white mb-4">How XYRA Works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: "1",
                title: "Buy Tickets",
                desc: "Deposit USDC to receive lottery tickets. Your principal is always redeemable.",
              },
              {
                step: "2",
                title: "Swap to Earn",
                desc: "Swap at least 1 USDC through the XYRA pool to earn a free lottery entry.",
              },
              {
                step: "3",
                title: "Win the Yield",
                desc: "One winner takes the generated yield. Everyone else claims their principal back.",
              },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center shrink-0 text-yellow-400 font-bold text-sm">
                  {step}
                </div>
                <div>
                  <p className="text-sm font-medium text-white mb-1">{title}</p>
                  <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </NetworkGuard>
  );
}
