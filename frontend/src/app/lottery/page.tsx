"use client";

import React, { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import {
  Ticket,
  Trophy,
  Timer,
  Users,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Info,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { formatUnits, parseUnits } from "viem";
import NetworkGuard from "@/components/NetworkGuard";
import WalletRequired from "@/components/WalletRequired";
import TxButton from "@/components/TxButton";
import TxStatus from "@/components/TxStatus";
import StatCard from "@/components/StatCard";
import {
  useRoundActive,
  useRoundId,
  useRoundEndTimestamp,
  useEntryCount,
  useWinner,
  usePrizeAmountRedeemed,
  useExpectedRefund,
  usePrizeClaimed,
  useOwner,
  useUserTickets,
} from "../../../hooks/useReadLottery";
import {
  useApproveUSDC,
  useBuyTicket,
  useClaimPrizeWagmi,
  useClaimPrincipalWagmi,
  useUSDCAllowance,
  usePrincipalOf,
  usePrincipalClaimed,
  usePerformStart,
  usePerformClose,
} from "../../../hooks/useLotteryActions";
import { useUsdcBalance } from "../../../hooks/useTokenBalances";
import { CONTRACTS, DECIMALS, BASE_SEPOLIA_EXPLORER } from "../../config/contracts";
import Countdown from "../components/Countdown";

const TICKET_PRICE_USDC = "1"; // 1 USDC per ticket

export default function LotteryPage() {
  const { address, isConnected } = useAccount();

  // ---- Contract reads ----
  const { data: roundActive, refetch: refetchRoundActive } = useRoundActive();
  const { data: roundId } = useRoundId();
  const { data: roundEndTimestamp, refetch: refetchEnd } = useRoundEndTimestamp();
  const { data: entryCount, refetch: refetchEntries } = useEntryCount();
  const { data: winner } = useWinner();
  const { data: prizeAmount } = usePrizeAmountRedeemed();
  const { data: expectedRefund } = useExpectedRefund(address);
  const { data: prizeClaimed } = usePrizeClaimed();
  const { data: owner } = useOwner();
  const { data: userTickets, refetch: refetchTickets } = useUserTickets(address);
  const { data: usdcBalance, refetch: refetchBalance } = useUsdcBalance(address);
  const { data: allowance, refetch: refetchAllowance } = useUSDCAllowance(address);
  const { data: principalOf, refetch: refetchPrincipal } = usePrincipalOf(address);
  const { data: principalClaimed } = usePrincipalClaimed(address);

  // ---- Buy ticket state ----
  const [ticketCount, setTicketCount] = useState(1);
  const ticketAmount = parseUnits(
    (ticketCount * Number(TICKET_PRICE_USDC)).toString(),
    DECIMALS.USDC
  );

  const hasEnoughAllowance =
    allowance !== undefined && allowance !== null
      ? (allowance as bigint) >= ticketAmount
      : false;

  // ---- Write hooks ----
  const approve = useApproveUSDC();
  const buyTicket = useBuyTicket();
  const claimPrize = useClaimPrizeWagmi();
  const claimPrincipal = useClaimPrincipalWagmi();
  const performStart = usePerformStart();
  const performClose = usePerformClose();

  const isOwner = address && owner && address.toLowerCase() === (owner as string).toLowerCase();

  // Determine round status
  const nowSec = Math.floor(Date.now() / 1000);
  const endSec = roundEndTimestamp ? Number(roundEndTimestamp) : 0;
  const roundEnded = endSec > 0 && nowSec >= endSec;
  const hasWinner =
    winner && winner !== "0x0000000000000000000000000000000000000000";
  const isWinner = hasWinner && address && winner.toLowerCase() === address.toLowerCase();
  const roundStatus = roundActive
    ? "active"
    : hasWinner
    ? "complete"
    : endSec > 0
    ? "ended"
    : "pending";

  const userPrincipal = principalOf as bigint | undefined;
  const canClaimPrincipal =
    !roundActive &&
    endSec > 0 &&
    userPrincipal &&
    userPrincipal > 0n &&
    !principalClaimed;

  const canClaimPrize = isWinner && !prizeClaimed && !roundActive;

  // Ticket count input
  const usdcBalanceNum = usdcBalance
    ? Number(formatUnits(usdcBalance.value, DECIMALS.USDC))
    : 0;
  const maxTickets = Math.floor(usdcBalanceNum / Number(TICKET_PRICE_USDC));
  const totalCost = ticketCount * Number(TICKET_PRICE_USDC);
  const canAfford = usdcBalanceNum >= totalCost;

  function refetchAll() {
    refetchRoundActive();
    refetchEnd();
    refetchEntries();
    refetchTickets();
    refetchBalance();
    refetchAllowance();
    refetchPrincipal();
  }

  // Auto-refetch after successful transactions
  useEffect(() => {
    if (
      approve.isSuccess ||
      buyTicket.isSuccess ||
      claimPrize.isSuccess ||
      claimPrincipal.isSuccess
    ) {
      const t = setTimeout(refetchAll, 1500);
      return () => clearTimeout(t);
    }
  }, [approve.isSuccess, buyTicket.isSuccess, claimPrize.isSuccess, claimPrincipal.isSuccess]);

  async function handleBuyTickets() {
    if (!hasEnoughAllowance) {
      approve.approve(ticketAmount);
    } else {
      buyTicket.buyTicket(ticketAmount);
    }
  }

  // After approval succeeds, auto-proceed to buy
  useEffect(() => {
    if (approve.isSuccess && !buyTicket.isPending && !buyTicket.isSuccess) {
      refetchAllowance();
    }
  }, [approve.isSuccess]);

  return (
    <NetworkGuard>
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Lottery</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              No-loss lottery powered by on-chain yield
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

        {/* Round Overview */}
        <div className={`rounded-xl border p-6 ${
          roundActive
            ? "border-yellow-400/30 bg-yellow-400/5"
            : "border-white/10 bg-white/3"
        }`}>
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg font-semibold text-white">
                  {roundId ? `Round #${roundId.toString()}` : "No Round"}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  roundActive
                    ? "bg-green-500/20 text-green-400"
                    : roundStatus === "complete"
                    ? "bg-yellow-500/20 text-yellow-400"
                    : roundStatus === "ended"
                    ? "bg-orange-500/20 text-orange-400"
                    : "bg-gray-500/20 text-gray-400"
                }`}>
                  {roundActive ? "Active" : roundStatus === "complete" ? "Complete" : roundStatus === "ended" ? "Ended" : "Pending"}
                </span>
              </div>

              {roundActive && endSec > 0 && (
                <div className="flex items-center gap-1.5 text-sm text-gray-400 mt-1">
                  <Timer className="w-3.5 h-3.5" />
                  <span>Ends in</span>
                  <Countdown targetTimestamp={endSec} />
                </div>
              )}

              {!roundActive && endSec > 0 && (
                <p className="text-sm text-gray-400 mt-1">
                  Round ended{hasWinner ? " — winner selected" : " — awaiting randomness"}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-right">
              <div>
                <p className="text-xs text-gray-500">Total Entries</p>
                <p className="text-xl font-semibold text-white">
                  {entryCount?.toString() ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Prize Pool</p>
                <p className="text-xl font-semibold text-yellow-400">
                  {prizeAmount
                    ? `${formatUnits(prizeAmount as bigint, DECIMALS.USDC)} USDC`
                    : "TBD"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Buy Tickets */}
          <div className="rounded-xl border border-white/10 bg-white/3 p-6 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Ticket className="w-4 h-4 text-yellow-400" />
              Buy Tickets
            </h2>

            {!isConnected ? (
              <WalletRequired message="Connect your wallet to buy lottery tickets." />
            ) : !roundActive ? (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-orange-500/10 border border-orange-500/20 text-sm text-orange-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>No active round. Check back when a round is started.</span>
              </div>
            ) : (
              <>
                <div className="p-3 rounded-lg bg-white/5 text-sm text-gray-400 flex items-center justify-between">
                  <span>Your USDC balance</span>
                  <span className="text-white font-medium">
                    {usdcBalanceNum.toFixed(4)} USDC
                  </span>
                </div>

                {/* Ticket count selector */}
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">
                    Number of tickets
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setTicketCount((n) => Math.max(1, n - 1))}
                      className="w-10 h-10 rounded border border-white/10 text-gray-300 hover:bg-white/5 transition-colors text-lg"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={maxTickets || 1}
                      value={ticketCount}
                      onChange={(e) =>
                        setTicketCount(Math.max(1, Math.min(maxTickets || 1, Number(e.target.value))))
                      }
                      className="flex-1 h-10 text-center bg-black/40 border border-white/10 rounded text-white text-sm focus:outline-none focus:border-yellow-400/50"
                    />
                    <button
                      onClick={() => setTicketCount((n) => Math.min(maxTickets || 1, n + 1))}
                      className="w-10 h-10 rounded border border-white/10 text-gray-300 hover:bg-white/5 transition-colors text-lg"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-xs text-gray-600 mt-1.5">
                    {TICKET_PRICE_USDC} USDC per ticket
                  </p>
                </div>

                {/* Cost summary */}
                <div className="rounded-lg bg-white/5 border border-white/5 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">
                      {ticketCount} ticket{ticketCount > 1 ? "s" : ""} ×{" "}
                      {TICKET_PRICE_USDC} USDC
                    </span>
                    <span className="text-white font-medium">{totalCost} USDC</span>
                  </div>
                  {!hasEnoughAllowance && (
                    <div className="flex items-center gap-1.5 text-xs text-orange-400">
                      <Info className="w-3.5 h-3.5" />
                      Approval required before purchase
                    </div>
                  )}
                </div>

                {!canAfford && (
                  <div className="flex items-center gap-2 text-xs text-red-400">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Insufficient USDC balance
                  </div>
                )}

                {/* Approve then Buy */}
                {!hasEnoughAllowance ? (
                  <>
                    <TxButton
                      onClick={() => approve.approve(ticketAmount)}
                      loading={approve.isPending || approve.confirming}
                      loadingLabel="Approving USDC…"
                      disabled={!canAfford}
                      fullWidth
                    >
                      Approve USDC
                    </TxButton>
                    <TxStatus
                      status={approve.isPending ? "pending" : approve.isSuccess ? "success" : approve.error ? "error" : "idle"}
                      hash={approve.hash}
                      errorMessage={approve.error?.message}
                      successLabel="USDC approved — click Buy Tickets"
                    />
                  </>
                ) : (
                  <>
                    <TxButton
                      onClick={() => buyTicket.buyTicket(ticketAmount)}
                      loading={buyTicket.isPending || buyTicket.confirming}
                      loadingLabel="Purchasing…"
                      disabled={!canAfford}
                      fullWidth
                    >
                      Buy {ticketCount} Ticket{ticketCount > 1 ? "s" : ""}
                    </TxButton>
                    <TxStatus
                      status={buyTicket.isPending ? "pending" : buyTicket.isSuccess ? "success" : buyTicket.error ? "error" : "idle"}
                      hash={buyTicket.hash}
                      errorMessage={buyTicket.error?.message}
                      successLabel={`${ticketCount} ticket${ticketCount > 1 ? "s" : ""} purchased!`}
                    />
                  </>
                )}
              </>
            )}
          </div>

          {/* Your Participation */}
          <div className="rounded-xl border border-white/10 bg-white/3 p-6 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-yellow-400" />
              Your Participation
            </h2>

            {!isConnected ? (
              <p className="text-sm text-gray-500">Connect wallet to view your participation.</p>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 text-sm">
                    <span className="text-gray-400">Your tickets (this round)</span>
                    <span className="text-white font-medium">
                      {userTickets?.length ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 text-sm">
                    <span className="text-gray-400">Your principal</span>
                    <span className="text-white font-medium">
                      {userPrincipal
                        ? `${formatUnits(userPrincipal, DECIMALS.USDC)} USDC`
                        : "0 USDC"}
                    </span>
                  </div>
                  {expectedRefund && (expectedRefund as bigint) > 0n && (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 text-sm">
                      <span className="text-gray-400">Expected refund</span>
                      <span className="text-white font-medium">
                        {formatUnits(expectedRefund as bigint, DECIMALS.USDC)} USDC
                      </span>
                    </div>
                  )}
                </div>

                {/* Ticket list */}
                {userTickets && userTickets.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                      Your Tickets
                    </p>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      {userTickets.map((t) => (
                        <div
                          key={t.ticketId.toString()}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/30 border border-white/5 text-xs"
                        >
                          <span className="text-gray-400">
                            Ticket #{t.ticketId.toString()}
                          </span>
                          <span className="text-white">
                            {formatUnits(t.principal, DECIMALS.USDC)} USDC
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Winner & Claims */}
        {(hasWinner || canClaimPrincipal) && (
          <div className="rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-6 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-400" />
              Round Results
            </h2>

            {hasWinner && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Winner</p>
                <p className="text-sm font-mono text-gray-200 break-all">
                  {winner}
                  {isWinner && (
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-green-500/20 text-green-400 text-xs">
                      You!
                    </span>
                  )}
                </p>
              </div>
            )}

            {prizeAmount && (prizeAmount as bigint) > 0n && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-black/20 text-sm">
                <span className="text-gray-400">Prize amount</span>
                <span className="text-yellow-400 font-semibold">
                  {formatUnits(prizeAmount as bigint, DECIMALS.USDC)} USDC
                </span>
              </div>
            )}

            {canClaimPrize && (
              <div className="space-y-2">
                <TxButton
                  onClick={claimPrize.claimPrize}
                  loading={claimPrize.isPending || claimPrize.confirming}
                  loadingLabel="Claiming prize…"
                  fullWidth
                >
                  Claim Prize
                </TxButton>
                <TxStatus
                  status={claimPrize.isPending ? "pending" : claimPrize.isSuccess ? "success" : claimPrize.error ? "error" : "idle"}
                  hash={claimPrize.hash}
                  errorMessage={claimPrize.error?.message}
                  successLabel="Prize claimed!"
                />
              </div>
            )}

            {prizeClaimed && isWinner && (
              <div className="flex items-center gap-2 text-sm text-green-400">
                <CheckCircle2 className="w-4 h-4" />
                Prize already claimed
              </div>
            )}

            {canClaimPrincipal && !isWinner && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-sm text-gray-400 mb-2">
                  <Info className="w-3.5 h-3.5" />
                  You can reclaim your principal of{" "}
                  <span className="text-white">
                    {formatUnits(userPrincipal!, DECIMALS.USDC)} USDC
                  </span>
                </div>
                <TxButton
                  onClick={claimPrincipal.claimPrincipal}
                  loading={claimPrincipal.isPending || claimPrincipal.confirming}
                  loadingLabel="Reclaiming…"
                  variant="secondary"
                  fullWidth
                >
                  Reclaim Principal
                </TxButton>
                <TxStatus
                  status={claimPrincipal.isPending ? "pending" : claimPrincipal.isSuccess ? "success" : claimPrincipal.error ? "error" : "idle"}
                  hash={claimPrincipal.hash}
                  errorMessage={claimPrincipal.error?.message}
                  successLabel="Principal reclaimed!"
                />
              </div>
            )}
          </div>
        )}

        {/* Admin panel (owner only) */}
        {isOwner && (
          <div className="rounded-xl border border-white/10 bg-white/3 p-6 space-y-4">
            <h2 className="text-base font-semibold text-gray-400 flex items-center gap-2">
              Admin Actions (owner only)
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <TxButton
                  onClick={performStart.performStart}
                  loading={performStart.isPending || performStart.confirming}
                  loadingLabel="Starting…"
                  disabled={!!roundActive}
                  variant="secondary"
                  fullWidth
                >
                  Start Round
                </TxButton>
                <TxStatus
                  status={performStart.isPending ? "pending" : performStart.isSuccess ? "success" : performStart.error ? "error" : "idle"}
                  hash={performStart.hash}
                  errorMessage={performStart.error?.message}
                />
              </div>
              <div>
                <TxButton
                  onClick={performClose.performClose}
                  loading={performClose.isPending || performClose.confirming}
                  loadingLabel="Closing…"
                  disabled={!roundActive || !roundEnded}
                  variant="secondary"
                  fullWidth
                >
                  Close Round
                </TxButton>
                <TxStatus
                  status={performClose.isPending ? "pending" : performClose.isSuccess ? "success" : performClose.error ? "error" : "idle"}
                  hash={performClose.hash}
                  errorMessage={performClose.error?.message}
                />
              </div>
            </div>
            <p className="text-xs text-gray-600">
              These functions are available to anyone who meets the keeper preconditions.
            </p>
          </div>
        )}
      </div>
    </NetworkGuard>
  );
}
