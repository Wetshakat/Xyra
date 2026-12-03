import { useBalance, useReadContract } from "wagmi";
import { erc20Abi } from "viem";
import { CONTRACTS, DECIMALS } from "../src/config/contracts";

/** ERC-20 allowance for a spender */
export function useAllowance(
  owner: `0x${string}` | undefined,
  token: `0x${string}`,
  spender: `0x${string}`
) {
  return useReadContract({
    address: token,
    abi: erc20Abi,
    functionName: "allowance",
    args: owner ? [owner, spender] : undefined,
    query: { enabled: !!owner },
  });
}

/** USDC balance for a wallet */
export function useUsdcBalance(address: `0x${string}` | undefined) {
  return useBalance({
    address,
    token: CONTRACTS.USDC,
    query: { enabled: !!address },
  });
}

/** XYRA balance for a wallet */
export function useXyraBalance(address: `0x${string}` | undefined) {
  return useBalance({
    address,
    token: CONTRACTS.XYRA,
    query: { enabled: !!address },
  });
}

/** USDC decimals sanity check — returns 6 unless on-chain differs */
export function useUsdcDecimals() {
  return useReadContract({
    address: CONTRACTS.USDC,
    abi: erc20Abi,
    functionName: "decimals",
  });
}

/** XYRA decimals */
export function useXyraDecimals() {
  return useReadContract({
    address: CONTRACTS.XYRA,
    abi: erc20Abi,
    functionName: "decimals",
  });
}

/** Permit2 allowance: returns {amount, expiration, nonce} */
const PERMIT2_ALLOWANCE_ABI = [
  {
    type: "function",
    name: "allowance",
    inputs: [
      { name: "owner", type: "address" },
      { name: "token", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [
      { name: "amount", type: "uint160" },
      { name: "expiration", type: "uint48" },
      { name: "nonce", type: "uint48" },
    ],
    stateMutability: "view",
  },
] as const;

export function usePermit2Allowance(
  owner: `0x${string}` | undefined,
  token: `0x${string}`,
  spender: `0x${string}`
) {
  return useReadContract({
    address: CONTRACTS.PERMIT2,
    abi: PERMIT2_ALLOWANCE_ABI,
    functionName: "allowance",
    args: owner ? [owner, token, spender] : undefined,
    query: { enabled: !!owner },
  });
}
