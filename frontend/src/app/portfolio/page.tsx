"use client";

import React from "react";
import { useAccount } from "wagmi";
import {
  Wallet,
  Ticket,
  Zap,
  Trophy,
  DollarSign,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { formatUnits } from "viem";
import Link from "next/link";
import NetworkGuard from "@/components/NetworkGuard";
import WalletRequired from "@/components/WalletRequired";
import StatCard from "@/components/StatCard";
import {
  useRoundId,
  useRoundActive,
  useWinner,
  usePrizeAmountRedeemed,
  usePrizeClaimed,
  useUserTickets,
  useExpectedRefund,
} from "../../../hooks/useReadLottery";
import { usePrincipalOf, usePrincipalClaimed } from "../../../hooks/useLotteryActions";
import { useUsdcBalance, useXyraBalance } from "../../../hooks/useTokenBalances";
import { useSwapVolume, useEntryAwarded, useVolumeThreshold } from "../../../hooks/useSwapToEarn";
import {
  CONTRACTS,
  DECIMALS,
  BASE_SEPOLIA_EXPLORER,
  SWAP_VOLUME_THRESHOLD,
} from "../../config/contracts";

export default function PortfolioPage() {
  const { address, isConnected } = useAccount();

  // Lottery state
  const { data: roundId } = useRoundId();
  const { data: roundActive } = useRoundActive();
  const { data: winner } = useWinner();
  const { data: prizeAmount } = usePrizeAmountRedeemed();
  const { data: prizeClaimed } = usePrizeClaimed();
  const { data: userTickets, refetch: refetchTickets } = useUserTickets(address);
  const { data: expectedRefund } = useExpectedRefund(address);

  // Principal
  const { data: principalOf } = usePrincipalOf(address);
  const { data: principalClaimed } = usePrincipalClaimed(address);

  // Balances
  const { data: usdcBalance, refetch: refetchUsdc } = useUsdcBalance(address);
  const { data: xyraBalance, refetch: refetchXyra } = useXyraBalance(address);

  // Swap-to-earn
  const { data: rawVolume } = useSwapVolume(roundId, address);
  const { data: rawThreshold } = useVolumeThreshold();
  const { data: entryAwarded } = useEntryAwarded(roundId, address);

  const volumeAccumulated = rawVolume ? (rawVolume as bigint) : 0n;
  const threshold = rawThreshold ? (rawThreshold as bigint) : SWAP_VOLUME_THRESHOLD;
  const thresholdUsdc = Number(formatUnits(threshold, DECIMALS.USDC));
  const volumeUsdc = Number(formatUnits(volumeAccumulated, DECIMALS.USDC));
  const progressPct = Math.min(100, (volumeUsdc / thresholdUsdc) * 100);
  const hasEarned = entryAwarded === true;

  const userPrincipal = principalOf ? (principalOf as bigint) : null;
  const isWinner =
    winner &&
    winner !== "0x0000000000000000000000000000000000000000" &&
    address &&
    winner.toLowerCase() === address.toLowerCase();

  const canClaimPrize = isWinner && !prizeClaimed && !roundActive;
  const canClaimPrincipal =
    !roundActive &&
    userPrincipal !== null &&
    userPrincipal !== undefined &&
    userPrincipal > 0n &&
    !principalClaimed;

  function refetchAll() {
    refetchTickets();
    refetchUsdc();
    refetchXyra();
  }

  return (
    <NetworkGuard>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Portfolio</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {address
                ? `${address.slice(0, 6)}…${address.slice(-4)}`
                : "Your on-chain activity summary"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {address && (
              <a
                href={`${BASE_SEPOLIA_EXPLORER}/address/${address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Explorer
              </a>
            )}
            <button
              onClick={refetchAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-white border border-white/10 rounded hover:bg-white/5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {!isConnected ? (
          <WalletRequired message="Connect your wallet to see your portfolio." />
        ) : (
          <>
            {/* Balances */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                label="USDC Balance"
                value={
                  usdcBalance
                    ? `${Number(usdcBalance.formatted).toFixed(4)}`
                    : "0"
                }
                icon={DollarSign}
                sub="USDC"
              />
              <StatCard
                label="XYRA Balance"
                value={
                  xyraBalance
                    ? `${Number(xyraBalance.formatted).toFixed(4)}`
                    : "0"
                }
                icon={Wallet}
                sub="XYRA"
              />
              <StatCard
                label="Lottery Tickets"
                value={userTickets?.length ?? 0}
                icon={Ticket}
                sub={`Round #${roundId?.toString() ?? "—"}`}
              />
              <StatCard
                label="Principal in Vault"
                value={
                  userPrincipal && userPrincipal > 0n
                    ? `${formatUnits(userPrincipal, DECIMALS.USDC)}`
                    : "0"
                }
                icon={DollarSign}
                sub="USDC"
                accent
              />
            </div>

            {/* Swap-to-earn progress */}
            <div className={`rounded-xl border p-5 ${
              hasEarned
                ? "border-green-500/30 bg-green-500/5"
                : "border-yellow-400/20 bg-yellow-400/5"
            }`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Zap className={`w-4 h-4 ${hasEarned ? "text-green-400" : "text-yellow-400"}`} />
                  <span className="text-sm font-medium text-white">
                    Swap-to-Earn Progress
                  </span>
                  <span className="text-xs text-gray-500">
                    Round #{roundId?.toString() ?? "—"}
                  </span>
                </div>
                {hasEarned ? (
                  <div className="flex items-center gap-1.5 text-xs text-green-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Entry earned
                  </div>
                ) : (
                  <span className="text-xs text-gray-500">
                    {progressPct.toFixed(0)}%
                  </span>
                )}
              </div>

              {hasEarned ? (
                <p className="text-sm text-green-300">
                  You earned a lottery entry for this round through qualifying swaps.
                </p>
              ) : (
                <>
                  <div className="h-2 bg-black/40 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-yellow-400 rounded-full transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400">
                    {volumeUsdc.toFixed(4)} / {thresholdUsdc} USDC qualifying volume
                  </p>
                  <Link
                    href="/swap"
                    className="inline-flex items-center gap-1.5 mt-2 text-xs text-yellow-400 hover:text-yellow-300"
                  >
                    <Zap className="w-3 h-3" />
                    Swap to earn an entry
                  </Link>
                </>
              )}
            </div>

            {/* Claims */}
            {(canClaimPrize || canClaimPrincipal || isWinner) && (
              <div className="rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Trophy className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm font-semibold text-white">Claimable</span>
                </div>
                <div className="space-y-2">
                  {isWinner && (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-400/10">
                      <span className="text-sm text-yellow-300">🏆 Prize Winner</span>
                      <span className="text-sm font-medium text-white">
                        {prizeAmount
                          ? `${formatUnits(prizeAmount as bigint, DECIMALS.USDC)} USDC`
                          : "—"}
                      </span>
                    </div>
                  )}
                  {canClaimPrincipal && (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <span className="text-sm text-gray-300">Principal Refund</span>
                      <span className="text-sm font-medium text-white">
                        {formatUnits(userPrincipal!, DECIMALS.USDC)} USDC
                      </span>
                    </div>
                  )}
                  <Link
                    href="/lottery"
                    className="inline-flex items-center gap-1.5 mt-1 text-xs text-yellow-400 hover:text-yellow-300"
                  >
                    Go to Lottery to claim
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}

            {/* Ticket list */}
            {userTickets && userTickets.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-white/3 p-5">
                <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-yellow-400" />
                  Your Tickets
                </h2>
                <div className="space-y-1.5">
                  {userTickets.map((t) => (
                    <div
                      key={t.ticketId.toString()}
                      className="flex items-center justify-between px-4 py-3 rounded-lg bg-black/30 border border-white/5 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-gray-400">
                          Ticket #{t.ticketId.toString()}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-white">
                          {formatUnits(t.principal, DECIMALS.USDC)} USDC
                        </p>
                        <p className="text-xs text-gray-600">
                          Ends:{" "}
                          {new Date(Number(t.roundEndTimestamp) * 1000).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state */}
            {(!userTickets || userTickets.length === 0) &&
              !canClaimPrize &&
              !canClaimPrincipal && (
                <div className="rounded-xl border border-white/8 p-8 text-center">
                  <Ticket className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">
                    No lottery participation yet.
                  </p>
                  <div className="flex items-center justify-center gap-4 mt-3">
                    <Link
                      href="/lottery"
                      className="text-xs text-yellow-400 hover:text-yellow-300"
                    >
                      Buy tickets
                    </Link>
                    <span className="text-gray-700">·</span>
                    <Link
                      href="/swap"
                      className="text-xs text-yellow-400 hover:text-yellow-300"
                    >
                      Swap to earn an entry
                    </Link>
                  </div>
                </div>
              )}
          </>
        )}
      </div>
    </NetworkGuard>
  );
}
