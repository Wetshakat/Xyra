"use client";

import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import {
  useRoundActive,
  useRoundId,
  useRoundEndTimestamp,
  useUserTickets,
  useEntryCount,
  useWinner,
} from "../../../hooks/useReadLottery";
import { useUSDCBalance, useXYRABalance } from "../../../hooks/useTokenBalances";
import { formatUnits } from "viem";
import { DECIMALS, BASE_SEPOLIA_EXPLORER } from "../../config/contracts";
import {
  Trophy,
  Ticket,
  Wallet,
  Clock,
  Users,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  iconColor = "text-yellow-400",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  subtext?: string;
  iconColor?: string;
}) {
  return (
    <div className="bg-zinc-900 border border-white/10 rounded-lg p-6 hover:border-yellow-400/30 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <Icon className={`w-8 h-8 ${iconColor}`} />
      </div>
      <div className="text-sm text-gray-400 mb-1">{label}</div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      {subtext && <div className="text-xs text-gray-500">{subtext}</div>}
    </div>
  );
}

function ActionCard({
  title,
  description,
  href,
  icon: Icon,
  iconColor = "text-yellow-400",
}: {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
}) {
  return (
    <Link
      href={href}
      className="bg-zinc-900 border border-white/10 rounded-lg p-6 hover:border-yellow-400/30 hover:bg-zinc-800 transition-all group"
    >
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white mb-1">{title}</h3>
          <p className="text-sm text-gray-400">{description}</p>
        </div>
        <ArrowRight className="w-5 h-5 text-gray-500 group-hover:text-yellow-400 group-hover:translate-x-1 transition-all" />
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const router = useRouter();

  const { data: roundActive } = useRoundActive();
  const { data: roundId } = useRoundId();
  const { data: roundEndTimestamp } = useRoundEndTimestamp();
  const { data: userTickets } = useUserTickets(address);
  const { data: entryCount } = useEntryCount();
  const { data: winner } = useWinner();
  const { data: usdcBalance } = useUSDCBalance(address);
  const { data: xyraBalance } = useXYRABalance(address);

  const timeRemaining = roundEndTimestamp
    ? Number(roundEndTimestamp) - Math.floor(Date.now() / 1000)
    : 0;
  const roundEnded = timeRemaining <= 0 && roundEndTimestamp && roundEndTimestamp > 0n;

  const userEntryCount = userTickets?.length || 0;

  const formatTimeRemaining = (seconds: number) => {
    if (seconds <= 0) return "Ended";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
  };

  if (!isConnected || !address) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <div className="mb-6">
          <Wallet className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-4">
          Connect Your Wallet
        </h1>
        <p className="text-gray-400 mb-8">
          Please connect your wallet to view your dashboard and participate in
          the lottery.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-gray-400">
          Welcome to XYRA — Track your lottery participation and balances.
        </p>
      </div>

      {/* Lottery Status Banner */}
      <div className="mb-8 bg-gradient-to-r from-yellow-400/10 via-yellow-400/5 to-transparent border border-yellow-400/20 rounded-lg p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <h2 className="text-xl font-semibold text-white">
                Round #{roundId?.toString() || "—"}
              </h2>
            </div>
            <div className="flex items-center gap-6 text-sm">
              <div>
                <span className="text-gray-400">Status: </span>
                <span
                  className={`font-semibold ${
                    roundActive
                      ? "text-green-400"
                      : roundEnded
                      ? "text-orange-400"
                      : "text-gray-400"
                  }`}
                >
                  {roundActive
                    ? "Active"
                    : roundEnded
                    ? "Ended — awaiting winner"
                    : "Inactive"}
                </span>
              </div>
              {roundActive && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-400">Time left: </span>
                  <span className="font-mono text-white">
                    {formatTimeRemaining(timeRemaining)}
                  </span>
                </div>
              )}
            </div>
          </div>
          <Link
            href="/lottery"
            className="px-6 py-3 bg-yellow-400 text-black rounded-lg font-semibold hover:bg-yellow-300 transition-colors"
          >
            Go to Lottery
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Wallet}
          label="USDC Balance"
          value={
            usdcBalance
              ? parseFloat(
                  formatUnits(usdcBalance.value, DECIMALS.USDC)
                ).toFixed(2)
              : "—"
          }
          subtext="Available balance"
        />
        <StatCard
          icon={TrendingUp}
          label="XYRA Balance"
          value={
            xyraBalance
              ? parseFloat(
                  formatUnits(xyraBalance.value, DECIMALS.XYRA)
                ).toFixed(4)
              : "—"
          }
          subtext="Token balance"
        />
        <StatCard
          icon={Ticket}
          label="Your Entries"
          value={userEntryCount.toString()}
          subtext={`In round #${roundId?.toString() || "—"}`}
          iconColor="text-blue-400"
        />
        <StatCard
          icon={Users}
          label="Total Entries"
          value={entryCount?.toString() || "—"}
          subtext="All participants"
          iconColor="text-purple-400"
        />
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionCard
            icon={Ticket}
            title="Buy Lottery Tickets"
            description="Purchase tickets with USDC to enter the current round."
            href="/lottery"
          />
          <ActionCard
            icon={TrendingUp}
            title="Swap Tokens"
            description="Swap USDC and XYRA while earning lottery entries."
            href="/swap"
            iconColor="text-blue-400"
          />
        </div>
      </div>

      {/* Winner Section (if round ended) */}
      {winner && winner !== "0x0000000000000000000000000000000000000000" && (
        <div className="bg-gradient-to-r from-green-500/10 via-transparent to-transparent border border-green-500/20 rounded-lg p-6">
          <div className="flex items-start gap-4">
            <Trophy className="w-8 h-8 text-green-400 shrink-0 mt-1" />
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                Round Winner Announced!
              </h3>
              <p className="text-gray-400 mb-2">
                Winner address:{" "}
                <a
                  href={`${BASE_SEPOLIA_EXPLORER}/address/${winner}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-yellow-400 hover:underline font-mono"
                >
                  {winner}
                </a>
              </p>
              {winner.toLowerCase() === address.toLowerCase() && (
                <p className="text-green-400 font-semibold">
                  🎉 Congratulations! You won this round!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
