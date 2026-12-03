"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { formatUnits, parseUnits } from "viem";
import {
  useRoundActive,
  useRoundId,
  useRoundEndTimestamp,
  useUserTickets,
  useEntryCount,
  useWinner,
  usePrizeAmountRedeemed,
  usePrizeClaimed,
  useExpectedRefund,
} from "../../../hooks/useReadLottery";
import { useUSDCBalance } from "../../../hooks/useTokenBalances";
import { useApproveUSDCGasless } from "../../../hooks/useApproval";
import { useBuyTicketWrite } from "../../../hooks/useBuyTicketWrite";
import { useClaimPrize } from "../../../hooks/useClaimPrize";
import { useClaimPrincipal } from "../../../hooks/useClaimPrincipal";
import { DECIMALS, BASE_SEPOLIA_EXPLORER, CONTRACTS } from "../../config/contracts";
import {
  Ticket,
  Clock,
  Users,
  Trophy,
  Loader,
  CheckCircle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export default function LotteryPage() {
  const { address, isConnected } = useAccount();

  const { data: roundActive, refetch: refetchRoundActive } = useRoundActive();
  const { data: roundId } = useRoundId();
  const { data: roundEndTimestamp } = useRoundEndTimestamp();
  const { data: userTickets, refetch: refetchUserTickets } = useUserTickets(address);
  const { data: entryCount } = useEntryCount();
  const { data: winner } = useWinner();
  const { data: prizeAmount } = usePrizeAmountRedeemed();
  const { data: prizeClaimed } = usePrizeClaimed();
  const { data: expectedRefund } = useExpectedRefund(address);
  const { data: usdcBalance } = useUSDCBalance(address);

  const { approve, isLoading: isApproving } = useApproveUSDCGasless();
  const { buyTicket, isLoading: isBuyingTicket } = useBuyTicketWrite();
  const { claimPrize, isLoading: isClaimingPrize } = useClaimPrize();
  const { claimPrincipal, isLoading: isClaimingPrincipal } = useClaimPrincipal();

  const [ticketAmount, setTicketAmount] = useState("1");
  const [isApproved, setIsApproved] = useState(false);

  const TICKET_PRICE_USDC = 0.0001; // 0.0001 USDC per ticket
  const ticketCount = parseFloat(ticketAmount) || 0;
  const totalCost = ticketCount * TICKET_PRICE_USDC;
  const totalCostWei = parseUnits(totalCost.toString(), DECIMALS.USDC);

  const timeRemaining = roundEndTimestamp
    ? Number(roundEndTimestamp) - Math.floor(Date.now() / 1000)
    : 0;
  const roundEnded = timeRemaining <= 0 && roundEndTimestamp && roundEndTimestamp > 0n;

  const isWinner =
    winner &&
    address &&
    winner.toLowerCase() === address.toLowerCase() &&
    winner !== "0x0000000000000000000000000000000000000000";

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (roundActive && roundEndTimestamp) {
      interval = setInterval(() => {
        refetchRoundActive();
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [roundActive, roundEndTimestamp, refetchRoundActive]);

  const formatTimeRemaining = (seconds: number) => {
    if (seconds <= 0) return "Round Ended";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
  };

  const handleApprove = async () => {
    await approve(totalCostWei);
    setIsApproved(true);
  };

  const handleBuyTicket = async () => {
    await buyTicket(totalCostWei);
    refetchUserTickets();
    refetchRoundActive();
    setTicketAmount("1");
    setIsApproved(false);
  };

  const handleClaimPrize = async () => {
    await claimPrize();
  };

  const handleClaimPrincipal = async () => {
    await claimPrincipal();
  };

  if (!isConnected || !address) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <Ticket className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-white mb-4">
          Connect to Participate
        </h1>
        <p className="text-gray-400">
          Please connect your wallet to view and participate in the lottery.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Lottery</h1>
        <p className="text-gray-400">
          No-loss lottery powered by yield. Buy tickets or earn entries through swaps.
        </p>
      </div>

      {/* Round Status */}
      <div className="bg-zinc-900 border border-white/10 rounded-lg p-6 mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Round #{roundId?.toString() || "—"}
            </h2>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${
                  roundActive
                    ? "bg-green-500/10 text-green-400 border border-green-500/20"
                    : roundEnded
                    ? "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                    : "bg-gray-500/10 text-gray-400 border border-gray-500/20"
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    roundActive
                      ? "bg-green-400"
                      : roundEnded
                      ? "bg-orange-400"
                      : "bg-gray-400"
                  }`}
                />
                {roundActive ? "Active" : roundEnded ? "Ended" : "Inactive"}
              </span>
            </div>
          </div>
          {roundActive && (
            <div className="text-right">
              <div className="text-sm text-gray-400 mb-1">Time Remaining</div>
              <div className="text-2xl font-mono font-bold text-yellow-400">
                {formatTimeRemaining(timeRemaining)}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <Users className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <div className="text-sm text-gray-400">Total Entries</div>
              <div className="text-xl font-bold text-white">
                {entryCount?.toString() || "0"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-500/10 rounded-lg">
              <Ticket className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <div className="text-sm text-gray-400">Your Entries</div>
              <div className="text-xl font-bold text-white">
                {userTickets?.length || 0}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-500/10 rounded-lg">
              <Trophy className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <div className="text-sm text-gray-400">Prize Pool</div>
              <div className="text-xl font-bold text-white">
                {prizeAmount
                  ? `${parseFloat(formatUnits(prizeAmount, DECIMALS.USDC)).toFixed(2)} USDC`
                  : "TBD"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Winner Announcement */}
      {winner && winner !== "0x0000000000000000000000000000000000000000" && (
        <div
          className={`border rounded-lg p-6 mb-8 ${
            isWinner
              ? "bg-green-500/10 border-green-500/30"
              : "bg-blue-500/10 border-blue-500/30"
          }`}
        >
          <div className="flex items-start gap-4">
            <Trophy
              className={`w-8 h-8 shrink-0 ${
                isWinner ? "text-green-400" : "text-blue-400"
              }`}
            />
            <div className="flex-1">
              <h3 className="text-xl font-bold text-white mb-2">
                {isWinner ? "🎉 Congratulations! You Won!" : "Winner Announced"}
              </h3>
              <p className="text-gray-300 mb-3">
                Winner:{" "}
                <a
                  href={`${BASE_SEPOLIA_EXPLORER}/address/${winner}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-yellow-400 hover:underline font-mono inline-flex items-center gap-1"
                >
                  {shortenAddress(winner)}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
              {isWinner && !prizeClaimed && (
                <button
                  onClick={handleClaimPrize}
                  disabled={isClaimingPrize}
                  className="px-6 py-3 bg-green-500 text-white rounded-lg font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isClaimingPrize ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      Claiming...
                    </>
                  ) : (
                    <>
                      <Trophy className="w-4 h-4" />
                      Claim Prize
                    </>
                  )}
                </button>
              )}
              {isWinner && prizeClaimed && (
                <div className="flex items-center gap-2 text-green-400">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold">Prize Claimed!</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Principal Claim (non-winners can claim their deposits back) */}
      {!roundActive &&
        roundEnded &&
        !isWinner &&
        userTickets &&
        userTickets.length > 0 &&
        expectedRefund &&
        expectedRefund > 0n && (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-6 mb-8">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-8 h-8 text-blue-400 shrink-0" />
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">
                  Claim Your Principal
                </h3>
                <p className="text-gray-300 mb-3">
                  You can claim back your deposited principal: {" "}
                  <span className="font-semibold text-white">
                    {parseFloat(formatUnits(expectedRefund, DECIMALS.USDC)).toFixed(4)} USDC
                  </span>
                </p>
                <button
                  onClick={handleClaimPrincipal}
                  disabled={isClaimingPrincipal}
                  className="px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isClaimingPrincipal ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      Claiming...
                    </>
                  ) : (
                    "Claim Principal"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Buy Tickets */}
      {roundActive && (
        <div className="bg-zinc-900 border border-white/10 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-white mb-6">Buy Tickets</h2>
          
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm text-gray-400">Number of Tickets</label>
              <div className="text-sm text-gray-400">
                Price: {TICKET_PRICE_USDC} USDC per ticket
              </div>
            </div>
            <input
              type="number"
              min="1"
              step="1"
              value={ticketAmount}
              onChange={(e) => setTicketAmount(e.target.value)}
              className="w-full px-4 py-3 bg-black border border-white/10 rounded-lg text-white focus:outline-none focus:border-yellow-400 transition-colors"
              placeholder="Enter number of tickets"
            />
            <div className="mt-2 flex items-center justify-between text-sm">
              <div className="text-gray-400">Total Cost</div>
              <div className="text-xl font-bold text-white">
                {totalCost.toFixed(4)} USDC
              </div>
            </div>
            <div className="mt-1 text-xs text-gray-500">
              Your USDC balance:{" "}
              {usdcBalance
                ? parseFloat(formatUnits(usdcBalance.value, DECIMALS.USDC)).toFixed(4)
                : "—"}{" "}
              USDC
            </div>
          </div>

          <div className="flex gap-4">
            {!isApproved ? (
              <button
                onClick={handleApprove}
                disabled={
                  isApproving ||
                  ticketCount <= 0 ||
                  !usdcBalance ||
                  usdcBalance.value < totalCostWei
                }
                className="flex-1 px-6 py-3 bg-yellow-400 text-black rounded-lg font-semibold hover:bg-yellow-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isApproving ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Approving...
                  </>
                ) : (
                  "Approve USDC"
                )}
              </button>
            ) : (
              <button
                onClick={handleBuyTicket}
                disabled={isBuyingTicket || ticketCount <= 0}
                className="flex-1 px-6 py-3 bg-yellow-400 text-black rounded-lg font-semibold hover:bg-yellow-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isBuyingTicket ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Buying...
                  </>
                ) : (
                  <>
                    <Ticket className="w-4 h-4" />
                    Buy Tickets
                  </>
                )}
              </button>
            )}
          </div>

          {ticketCount > 0 && usdcBalance && usdcBalance.value < totalCostWei && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Insufficient USDC balance
            </div>
          )}
        </div>
      )}

      {!roundActive && !roundEnded && (
        <div className="bg-zinc-900 border border-white/10 rounded-lg p-12 text-center">
          <Clock className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">
            No Active Round
          </h3>
          <p className="text-gray-400">
            The lottery round hasn't started yet. Check back soon!
          </p>
        </div>
      )}
    </div>
  );
}
