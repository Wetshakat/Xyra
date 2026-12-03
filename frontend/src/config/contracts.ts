/**
 * Centralized contract configuration for XYRA on Base Sepolia.
 * All addresses come from environment variables — never hardcode secrets here.
 */

export const CHAIN_ID = 84532; // Base Sepolia

export const CONTRACTS = {
  USDC: (process.env.NEXT_PUBLIC_USDC_TOKEN_ADDRESS ??
    "0x036CbD53842c5426634e7929541eC2318f3dCF7e") as `0x${string}`,
  XYRA: (process.env.NEXT_PUBLIC_XYRA_TOKEN_ADDRESS ??
    "0x4296D5c651E5724017e56BB9a7848437EE402934") as `0x${string}`,
  TOKEN_VAULT: (process.env.NEXT_PUBLIC_TOKEN_VAULT_CONTRACT_ADDRESS ??
    "0x6F554511c444a3586478BfE58009489CeDBe9101") as `0x${string}`,
  STRATEGY: (process.env.NEXT_PUBLIC_STRATEGY_CONTRACT_ADDRESS ??
    "0x36D51a934F2fbE66547AdbFc33584997AB7215D0") as `0x${string}`,
  RANDOMIFIER: (process.env.NEXT_PUBLIC_RANDOMIFIER_CONTRACT_ADDRESS ??
    "0x3277311dd6790B21Bb006107314B098A8F38e5a1") as `0x${string}`,
  LOTTERY_MANAGER: (process.env.NEXT_PUBLIC_LOTTERY_MANAGER_CONTRACT_ADDRESS ??
    "0x1C3e26F155e86a74c131aDADE688b543dFb41362") as `0x${string}`,
  POOL_MANAGER: (process.env.NEXT_PUBLIC_POOL_MANAGER_ADDRESS ??
    "0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408") as `0x${string}`,
  UNIVERSAL_ROUTER: (process.env.NEXT_PUBLIC_UNIVERSAL_ROUTER_ADDRESS ??
    "0x8702463e73f74d0b6765aBceb314Ef07aCb92650") as `0x${string}`,
  PERMIT2: (process.env.NEXT_PUBLIC_PERMIT2_ADDRESS ??
    "0x000000000022D473030F116dDEE9F6B43aC78BA3") as `0x${string}`,
  XYRA_HOOK: (process.env.NEXT_PUBLIC_XYRA_HOOK_ADDRESS ??
    "0x9C71f2Fb0aA068c3531242315D873E09613B8040") as `0x${string}`,
} as const;

/** Active pool configuration for USDC/XYRA Uniswap v4 pool */
export const POOL_CONFIG = {
  currency0: CONTRACTS.USDC,  // currency0 < currency1 by address order
  currency1: CONTRACTS.XYRA,
  fee: 3000,
  tickSpacing: 60,
  hooks: CONTRACTS.XYRA_HOOK,
} as const;

/** Swap-to-earn qualifying volume threshold (in USDC with 6 decimals) */
export const SWAP_VOLUME_THRESHOLD = 1_000_000n; // 1 USDC

/** Token decimals */
export const DECIMALS = {
  USDC: 6,
  XYRA: 18, // verified from ERC20 standard; override if different
} as const;

export const BASE_SEPOLIA_EXPLORER = "https://sepolia.basescan.org";
