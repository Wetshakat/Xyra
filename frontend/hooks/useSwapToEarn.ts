import { useReadContract, useAccount } from "wagmi";
import XyraSwapHookABI from "../src/contracts/XyraSwapHook.json";
import { CONTRACTS } from "../src/config/contracts";

const HOOK = CONTRACTS.XYRA_HOOK;

/** Volume accumulated by a user in a specific round */
export function useSwapVolume(roundId: bigint | undefined, user: `0x${string}` | undefined) {
  return useReadContract({
    address: HOOK,
    abi: XyraSwapHookABI,
    functionName: "volumeByRound",
    args: roundId !== undefined && user ? [roundId, user] : undefined,
    query: { enabled: roundId !== undefined && !!user },
  });
}

/** Whether a swap entry has already been awarded to a user in a round */
export function useEntryAwarded(roundId: bigint | undefined, user: `0x${string}` | undefined) {
  return useReadContract({
    address: HOOK,
    abi: XyraSwapHookABI,
    functionName: "entryAwarded",
    args: roundId !== undefined && user ? [roundId, user] : undefined,
    query: { enabled: roundId !== undefined && !!user },
  });
}

/** Volume threshold for earning an entry */
export function useVolumeThreshold() {
  return useReadContract({
    address: HOOK,
    abi: XyraSwapHookABI,
    functionName: "volumeThreshold",
  });
}

/** Whether the lottery has awarded a swap entry to this user (from LotteryManager mapping) */
export function useSwapEntryAwarded(
  roundId: bigint | undefined,
  user: `0x${string}` | undefined
) {
  // The lotteryManager also tracks this via swapEntryAwarded(roundId, user)
  const lotteryManagerABI = [
    {
      type: "function",
      name: "swapEntryAwarded",
      inputs: [
        { name: "", type: "uint256" },
        { name: "", type: "address" },
      ],
      outputs: [{ name: "", type: "bool" }],
      stateMutability: "view",
    },
  ] as const;

  return useReadContract({
    address: CONTRACTS.LOTTERY_MANAGER,
    abi: lotteryManagerABI,
    functionName: "swapEntryAwarded",
    args: roundId !== undefined && user ? [roundId, user] : undefined,
    query: { enabled: roundId !== undefined && !!user },
  });
}
