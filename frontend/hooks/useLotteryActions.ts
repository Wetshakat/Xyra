/**
 * Lottery write actions using wagmi's useWriteContract.
 * Works with any connected wallet (injected, Privy embedded, etc.)
 */
import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from "wagmi";
import { useAccount } from "wagmi";
import { erc20Abi, parseUnits } from "viem";
import lotteryManagerABI from "../src/contracts/LotteryManager.json";
import tokenVaultABI from "../src/contracts/TokenVault.json";
import { CONTRACTS } from "../src/config/contracts";

// ---- Approve USDC for LotteryManager ----
export function useApproveUSDC() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  function approve(amount: bigint) {
    writeContract({
      address: CONTRACTS.USDC,
      abi: erc20Abi,
      functionName: "approve",
      args: [CONTRACTS.LOTTERY_MANAGER, amount],
    });
  }

  return { approve, hash, isPending, confirming, isSuccess, error, reset };
}

// ---- Buy Ticket ----
export function useBuyTicket() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  function buyTicket(amount: bigint) {
    writeContract({
      address: CONTRACTS.LOTTERY_MANAGER,
      abi: lotteryManagerABI,
      functionName: "buyTicket",
      args: [amount],
    });
  }

  return { buyTicket, hash, isPending, confirming, isSuccess, error, reset };
}

// ---- Claim Prize ----
export function useClaimPrizeWagmi() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  function claimPrize() {
    writeContract({
      address: CONTRACTS.LOTTERY_MANAGER,
      abi: lotteryManagerABI,
      functionName: "claimPrize",
      args: [],
    });
  }

  return { claimPrize, hash, isPending, confirming, isSuccess, error, reset };
}

// ---- Claim Principal ----
export function useClaimPrincipalWagmi() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  function claimPrincipal() {
    writeContract({
      address: CONTRACTS.LOTTERY_MANAGER,
      abi: lotteryManagerABI,
      functionName: "claimPrincipal",
      args: [],
    });
  }

  return { claimPrincipal, hash, isPending, confirming, isSuccess, error, reset };
}

// ---- Perform Start (keeper) ----
export function usePerformStart() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  function performStart() {
    writeContract({
      address: CONTRACTS.LOTTERY_MANAGER,
      abi: lotteryManagerABI,
      functionName: "performStart",
      args: [],
    });
  }

  return { performStart, hash, isPending, confirming, isSuccess, error, reset };
}

// ---- Perform Close (keeper) ----
export function usePerformClose() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  function performClose() {
    writeContract({
      address: CONTRACTS.LOTTERY_MANAGER,
      abi: lotteryManagerABI,
      functionName: "performClose",
      args: [],
    });
  }

  return { performClose, hash, isPending, confirming, isSuccess, error, reset };
}

// ---- USDC allowance check ----
export function useUSDCAllowance(owner: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACTS.USDC,
    abi: erc20Abi,
    functionName: "allowance",
    args: owner ? [owner, CONTRACTS.LOTTERY_MANAGER] : undefined,
    query: { enabled: !!owner },
  });
}

// ---- Vault total assets ----
export function useVaultTotalAssets() {
  return useReadContract({
    address: CONTRACTS.TOKEN_VAULT,
    abi: tokenVaultABI,
    functionName: "totalAssets",
  });
}

// ---- Principal of user ----
export function usePrincipalOf(user: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACTS.LOTTERY_MANAGER,
    abi: lotteryManagerABI,
    functionName: "principalOf",
    args: user ? [user] : undefined,
    query: { enabled: !!user },
  });
}

// ---- Principal claimed status ----
export function usePrincipalClaimed(user: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACTS.LOTTERY_MANAGER,
    abi: lotteryManagerABI,
    functionName: "principalClaimed",
    args: user ? [user] : undefined,
    query: { enabled: !!user },
  });
}
