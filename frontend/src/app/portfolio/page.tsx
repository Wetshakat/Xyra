"use client";

import { useAccount } from "wagmi";
import { formatUnits } from "viem";
import {
  useRoundId,
  useRoundActive,
  useUserTickets,
  useExpectedRefund,
  useWinner,
  usePrizeClaimed,
} from "../../../hooks/useReadLottery";
import { useUSDCBalance, useXYRABalance } from "../../../hooks/useTokenBalances";
import {
  useSwapVolume,
  useEntryAwarded,
  useVolumeThreshold,
} from "../../../hooks/useSwapToEarn";
import { DECIMALS, BASE_SEPOLIA_EXPLORER, CONTRACTS } from "../../config/contracts";
import {
  Briefcase,
  Wallet,
  Ticket,
  TrendingUp,
  Trophy,
  ExternalLink,
  CheckCircle,
  Copy,
} from "lucide-react";
import { useState } from "react";

function BalanceCard({
  icon: Icon,
  label,
  amount,
  symbol,
  iconColor = "text-yellow-400",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  amount: string;
  symbol: string;
  iconColor?: string;
}) {
  return (
    <div className="bg-zinc-900 border border-white/10 rounded-lg p-6 hover:border-white/20 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <Icon className={`w-7 h-7 ${iconColor}`} />
      </div>
      <div className="text-sm text-gray-400 mb-1">{label}</div>
      <div className="text-2xl font-bold text-white">{amount}</div>
      <div className="text-xs text-gray-500 mt-1">{symbol}</div>
    </div>
  );
}

export default function PortfolioPage() {
  const { address, isConnected } = useAccount();
  const [copied, setCopied] = useState(false);

  const { data: usdcBalance } = useUSDCBalance(address);
  const { data: xyraBalance } = useXYRABalance(address);
  const { data: roundId } = useRoundId();
  const { data: roundActive } = useRoundActive();
  const { data: userTickets } = useUserTickets(address);
  const { data: expectedRefund } = useExpectedRefund(address);
  const { data: winner } = useWinner();
  const { data: prizeClaimed } = usePrizeClaimed();
  const { data: volumeThreshold } = useVolumeThreshold();
  const { data: swapVolume } = useSwapVolume(roundId, address);
  const { data: entryAwarded } = useEntryAwarded(roundId, address);

  const isWinner =
    winner &&
    address &&
    winner.toLowerCase() === address.toLowerCase() &&
    winner !== "0x0000000000000000000000000000000000000000";

  const copyAddress = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isConnected || !address) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <Briefcase className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-white mb-4">
          Connect to View Portfolio
        </h1>
        <p className="text-gray-400">
          Please connect your wallet to view your portfolio.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Portfolio</h1>
        <p className="text-gray-400">
          View your balances, lottery participation, and swap-to-earn progress.
        </p>
      </div>

      {/* Wallet Address */}
      <div className="bg-zinc-900 border border-white/10 rounded-lg p-6 mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="text-sm text-gray-400 mb-1">Connected Wallet</div>
            <div className="font-mono text-white text-lg">{address}</div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={copyAddress}
              className="px-4 py-2 bg-zinc-800 border border-white/10 rounded-lg text-sm font-medium text-white hover:bg-zinc-700 transition-colors flex items-center gap-2"
            >
              {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied!" : "Copy"}
            </button>
            <a
              href={`${BASE_SEPOLIA_EXPLORER}/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-zinc-800 border border-white/10 rounded-lg text-sm font-medium text-white hover:bg-zinc-700 transition-colors flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              Explorer
            </a>
          </div>
        </div>
      </div>

      {/* Token Balances */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-white mb-4">Token Balances</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <BalanceCard
            icon={Wallet}
            label="USDC Balance"
            amount={
              usdcBalance
                ? parseFloat(formatUnits(usdcBalance.value, DECIMALS.USDC)).toFixed(4)
                : "—"
            }
            symbol="USDC"
            iconColor="text-blue-400"
          />
          <BalanceCard
            icon={TrendingUp}
            label="XYRA Balance"
            amount={
              xyraBalance
                ? parseFloat(formatUnits(xyraBalance.value, DECIMALS.XYRA)).toFixed(4)
                : "—"
            }
            symbol="XYRA"
            iconColor="text-yellow-400"
          />
        </div>
      </div>

      {/* Lottery Participation */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-white mb-4">
          Lottery Participation
        </h2>
        <div className="bg-zinc-900 border border-white/10 rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Ticket className="w-5 h-5 text-purple-400" />
                <span className="font-semibold text-white">
                  Round #{roundId?.toString() || "—"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    roundActive
                      ? "bg-green-500/10 text-green-400"
                      : "bg-gray-500/10 text-gray-400"
                  }`}
                >
                  {roundActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Your Tickets</span>
                  <span className="text-sm font-semibold text-white">
                    {userTickets?.length || 0}
                  </span>
                </div>
                {expectedRefund && expectedRefund > 0n && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-400">Claimable Principal</span>
                    <span className="text-sm font-semibold text-white">
                      {parseFloat(formatUnits(expectedRefund, DECIMALS.USDC)).toFixed(4)} USDC
                    </span>
                  </div>
                )}
                {isWinner && (
                  <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                    <div className="flex items-center gap-2 text-green-400">
                      <Trophy className="w-5 h-5" />
                      <span className="font-semibold">You are the winner!</span>
                    </div>
                    {prizeClaimed && (
                      <div className="text-xs text-gray-400 mt-1">Prize claimed ✓</div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Swap-to-earn progress */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <span className="font-semibold text-white">Swap-to-Earn Progress</span>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Swap Volume (this round)</span>
                  <span className="text-sm font-semibold text-white">
                    {swapVolume
                      ? `${parseFloat(formatUnits(swapVolume, DECIMALS.USDC)).toFixed(4)} USDC`
                      : "0 USDC"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Required Volume</span>
                  <span className="text-sm font-semibold text-white">
                    {volumeThreshold
                      ? `${parseFloat(formatUnits(volumeThreshold, DECIMALS.USDC)).toFixed(2)} USDC`
                      : "—"}
                  </span>
                </div>
                {entryAwarded && roundActive && (
                  <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                    <div className="flex items-center gap-2 text-purple-400">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-semibold">Entry earned via swap!</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="bg-zinc-900 border border-white/10 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Quick Links</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <a
            href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.LOTTERY_MANAGER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors group"
          >
            <span className="text-sm text-gray-300">Lottery Manager</span>
            <ExternalLink className="w-4 h-4 text-gray-500 group-hover:text-yellow-400" />
          </a>
          <a
            href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.TOKEN_VAULT}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors group"
          >
            <span className="text-sm text-gray-300">Token Vault</span>
            <ExternalLink className="w-4 h-4 text-gray-500 group-hover:text-yellow-400" />
          </a>
          <a
            href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.XYRA_HOOK}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors group"
          >
            <span className="text-sm text-gray-300">XYRA Hook</span>
            <ExternalLink className="w-4 h-4 text-gray-500 group-hover:text-yellow-400" />
          </a>
          <a
            href={`${BASE_SEPOLIA_EXPLORER}/token/${CONTRACTS.XYRA}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors group"
          >
            <span className="text-sm text-gray-300">XYRA Token</span>
            <ExternalLink className="w-4 h-4 text-gray-500 group-hover:text-yellow-400" />
          </a>
        </div>
      </div>
    </div>
  );
}
