import { useReadContract, useAccount, useBalance } from "wagmi";
import { erc20Abi } from "viem";
import { CONTRACTS, DECIMALS } from "../src/config/contracts";

/** Read USDC balance */
export function useUSDCBalance(address?: `0x${string}`) {
  return useBalance({
    address,
    token: CONTRACTS.USDC,
  });
}

/** Read XYRA balance */
export function useXYRABalance(address?: `0x${string}`) {
  return useBalance({
    address,
    token: CONTRACTS.XYRA,
  });
}

/** Read Permit2 allowance for a token */
export function usePermit2Allowance(
  token: `0x${string}`,
  owner: `0x${string}` | undefined,
  spender: `0x${string}`
) {
  const PERMIT2_ABI = [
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

  return useReadContract({
    address: CONTRACTS.PERMIT2,
    abi: PERMIT2_ABI,
    functionName: "allowance",
    args: owner ? [owner, token, spender] : undefined,
    query: { enabled: !!owner },
  });
}

/** Read ERC20 allowance */
export function useERC20Allowance(
  token: `0x${string}`,
  owner: `0x${string}` | undefined,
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
