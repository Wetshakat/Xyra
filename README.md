# XYRA — Swap to Earn Lottery

**A DeFi lottery and swap-to-earn experiment powered by Uniswap v4 hooks on Base.**

XYRA explores a new way to connect decentralized trading with on-chain lottery participation. By integrating a custom Uniswap v4 `afterSwap` hook, qualifying swaps in the XYRA/USDC pool can earn users an entry into an active lottery round.

> **Project status:** Experimental testnet prototype for the Uniswap Hookathon. Deployed on Base Sepolia. Not audited or approved for production use.

---

## Table of Contents

- [Overview](#overview)
- [The Problem](#the-problem)
- [How XYRA Works](#how-xyra-works)
- [Uniswap v4 Hook Integration](#uniswap-v4-hook-integration)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Base Sepolia Deployment](#base-sepolia-deployment)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Smart Contract Development](#smart-contract-development)
- [Frontend Development](#frontend-development)
- [User Journey](#user-journey)
- [Security and Limitations](#security-and-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

XYRA combines three on-chain concepts:

1. **Decentralized lottery:** Users can participate in lottery rounds through USDC deposits and ticket purchases.
2. **Yield-oriented vault architecture:** Deposited assets are managed through a vault and a configurable strategy interface.
3. **Swap-to-earn participation:** A custom Uniswap v4 hook tracks qualifying USDC swap volume and awards lottery entries.

The central innovation is connecting a user's actual swap activity to an on-chain participation mechanism.

Instead of relying exclusively on manually purchased tickets, XYRA introduces an additional route to lottery participation through qualifying swaps.

## The Problem

DeFi trading incentives and on-chain participation programmes are often disconnected.

- Trading activity does not necessarily contribute to other on-chain experiences.
- Reward programmes frequently require separate registration or off-chain tracking.
- Lottery participation systems need transparent eligibility and accounting rules.

XYRA explores how programmable liquidity-pool hooks can connect these activities directly.

## How XYRA Works

### 1. Connect a wallet

Users connect an EVM-compatible wallet through the application.

### 2. Swap USDC and XYRA

Users trade through the XYRA/USDC Uniswap v4 pool using the Universal Router.

### 3. Earn a lottery entry

The custom hook observes eligible swaps, tracks qualifying USDC volume per wallet and round, and awards an entry when the configured threshold is reached.

### 4. Participate in a lottery round

Users can also participate through the lottery's USDC ticket-purchase mechanism while a round is active.

### 5. Round completion

The LotteryManager closes the round, requests randomness from its configured randomifier, and processes winner selection and prize accounting.

The intended economic model separates participant principal from the prize generated through yield. The current testnet strategy is a mock implementation, so this economic model has not yet been validated with a production yield source.

---

## Uniswap v4 Hook Integration

The custom `XyraSwapHook` contract is the central feature of XYRA's swap-to-earn mechanism.

**Hook callback:** `afterSwap`

The hook is configured with after-swap permission only.

### What happens during a qualifying swap?

1. The PoolManager invokes `afterSwap`.
2. The hook verifies that the callback originated from the configured PoolManager.
3. It verifies the expected XYRA/USDC pool configuration.
4. It verifies that the swap was initiated through the configured Universal Router.
5. It resolves the original user using the Universal Router's `msgSender()` context.
6. It reads the USDC-side swap delta and accumulates the user's qualifying volume for the active round.
7. When the configured threshold is reached, the hook calls `LotteryManager.addSwapEntry(user)`.

### Current participation rule

The active replacement hook is configured with a **1 USDC qualifying volume threshold**.

- Volume is tracked per user and round.
- A user can receive at most one swap-based entry per round through this hook.
- The hook only processes the configured pool and Universal Router execution path.
- Swaps outside an active lottery round do not earn entries.

The hook and LotteryManager both maintain entry-awarded state to prevent duplicate swap-based entries.

### Why Uniswap v4?

Uniswap v4 hooks allow developers to attach custom logic to pool lifecycle events.

XYRA uses this capability to make a completed swap a programmable participation event.

This is the key distinction between XYRA and a conventional lottery application: its swap-to-earn mechanism is integrated into the liquidity-pool execution lifecycle.

---

## Architecture

```text
                         USER WALLET
                              |
                              v
                       XYRA FRONTEND
                              |
                 +------------+------------+
                 |                         |
                 v                         v
           LOTTERY ACTIONS            TOKEN SWAPS
                 |                         |
                 v                         v
          LOTTERY MANAGER          UNIVERSAL ROUTER
                 |                         |
                 v                         v
             TOKEN VAULT             UNISWAP V4
                 |                         |
                 v                         v
              STRATEGY                POOL MANAGER
                                           |
                                           v
                                      XYRA HOOK
                                           |
                                           v
                                  LOTTERY MANAGER
                                  addSwapEntry(user)
```

### Smart contract responsibilities

| Component | Responsibility |
|---|---|
| `LotteryManager` | Lottery rounds, ticket purchases, entries, winner and principal accounting |
| `XyraSwapHook` | Qualifying swap detection, volume tracking and swap-based entry awards |
| `TokenVault` | ERC-4626 vault interface for deposited USDC |
| `IStrategy` | Interface for strategy deposits, withdrawals, harvesting and asset estimates |
| `MockStrategy` | Test implementation of the strategy interface |
| `MockRandomifier` | Test-only randomness implementation |

---

## Technology Stack

### Smart contracts

- Solidity
- Foundry
- Uniswap v4 Core
- Uniswap v4 hook interfaces
- OpenZeppelin Contracts
- ERC-20 and ERC-4626

### Frontend

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- wagmi
- viem
- Privy
- TanStack Query
- Lucide React

### Network

- Base Sepolia
- Uniswap v4
- Universal Router
- Permit2

---

## Base Sepolia Deployment

XYRA's current deployment targets Base Sepolia, chain ID `84532`.

### Contract addresses

| Contract | Address |
|---|---|
| USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| XYRA Token | `0x4296D5c651E5724017e56BB9a7848437EE402934` |
| TokenVault | `0x6F554511c444a3586478BfE58009489CeDBe9101` |
| Strategy | `0x36D51a934F2fbE66547AdbFc33584997AB7215D0` |
| MockRandomifier | `0x3277311dd6790B21Bb006107314B098A8F38e5a1` |
| LotteryManager | `0x1C3e26F155e86a74c131aDADE688b543dFb41362` |
| Uniswap v4 PoolManager | `0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408` |
| Universal Router | `0x8702463e73f74d0b6765aBceb314Ef07aCb92650` |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` |
| Active XYRA Hook | `0x9C71f2Fb0aA068c3531242315D873E09613B8040` |

**Pool configuration**

| Parameter | Value |
|---|---|
| Network | Base Sepolia |
| Currency 0 | USDC |
| Currency 1 | XYRA |
| Fee | 3000 |
| Tick spacing | 60 |
| Hook | Active XYRA replacement hook |
| Qualifying volume | 1 USDC |

The pool has been initialized and liquidity added on Base Sepolia.

[View contracts on BaseScan](https://sepolia.basescan.org/)

---

## Getting Started

### Prerequisites

Install the following tools:

- Node.js 22 or a compatible supported version
- pnpm
- Git
- Foundry

### Clone the repository

```bash
git clone https://github.com/Wetshakat/Xyra.git
cd Xyra
```

### Frontend installation

```bash
cd frontend
pnpm install
```

### Configure environment variables

Create a local environment file:

```bash
cp .env.example .env.local
```

If an example file is not yet provided, create `.env.local` manually using the configuration below.

### Start the frontend

```bash
pnpm dev
```

Open:

```text
http://localhost:3000
```

### Production build

```bash
pnpm build
```

### Lint

```bash
pnpm lint
```

---

## Environment Configuration

The frontend reads public network and contract configuration from environment variables.

Example `.env.example`:

```env
# Privy
NEXT_PUBLIC_PRIVY_APP_ID=

# Base Sepolia RPC
NEXT_PUBLIC_RPC_URL_BASE_SEPOLIA=https://sepolia.base.org

# Token addresses
NEXT_PUBLIC_USDC_TOKEN_ADDRESS=0x036CbD53842c5426634e7929541eC2318f3dCF7e
NEXT_PUBLIC_XYRA_TOKEN_ADDRESS=0x4296D5c651E5724017e56BB9a7848437EE402934

# XYRA contracts
NEXT_PUBLIC_TOKEN_VAULT_CONTRACT_ADDRESS=0x6F554511c444a3586478BfE58009489CeDBe9101
NEXT_PUBLIC_STRATEGY_CONTRACT_ADDRESS=0x36D51a934F2fbE66547AdbFc33584997AB7215D0
NEXT_PUBLIC_RANDOMIFIER_CONTRACT_ADDRESS=0x3277311dd6790B21Bb006107314B098A8F38e5a1
NEXT_PUBLIC_LOTTERY_MANAGER_CONTRACT_ADDRESS=0x1C3e26F155e86a74c131aDADE688b543dFb41362

# Uniswap v4
NEXT_PUBLIC_POOL_MANAGER_ADDRESS=0x05E73354cFDd6745C338b50BcFDfA3Aa6fA03408
NEXT_PUBLIC_UNIVERSAL_ROUTER_ADDRESS=0x8702463e73f74d0b6765aBceb314Ef07aCb92650
NEXT_PUBLIC_PERMIT2_ADDRESS=0x000000000022D473030F116dDEE9F6B43aC78BA3
NEXT_PUBLIC_XYRA_HOOK_ADDRESS=0x9C71f2Fb0aA068c3531242315D873E09613B8040
```

Only public identifiers and public contract addresses belong in frontend environment variables.

**Never expose private keys, wallet seed phrases, Privy App Secrets, or other server-side credentials in frontend code or committed environment files.**

For contract deployment, use a separate `contract/.env` file containing the required private deployment key and RPC configuration. Keep that file out of version control.

---

## Smart Contract Development

The smart contracts are located in `contract/`.

### Install Foundry dependencies

If the required dependencies are not already present:

```bash
cd contract
forge install
```

### Build

```bash
forge build
```

### Run tests

```bash
forge test
```

### Format Solidity files

```bash
forge fmt
```

### Deployment scripts

The repository includes scripts for:

- `DeployXyraV4.s.sol` — deploying the XYRA testnet components and hook.
- `InitializeXyraPool.s.sol` — initializing the XYRA/USDC pool.
- `AddXyraLiquidity.s.sol` — adding liquidity to the pool.
- `DeployReplacementHook.s.sol` — deploying a replacement hook.
- `TestXyraUniversalSwap.s.sol` — exercising the Universal Router swap path.

Deployment scripts require the correct RPC endpoint, funded deployment wallet and environment configuration.

**Do not execute deployment scripts against mainnet without a separate deployment review.**

---

## Frontend Development

The frontend is located in `frontend/`.

Important directories:

```text
frontend/
├── hooks/
│   ├── useApproval.ts
│   ├── useBuyTicketWrite.ts
│   ├── useClaimPrincipal.ts
│   ├── useClaimPrize.ts
│   ├── useLotteryActions.ts
│   ├── useLotteryWrite.ts
│   ├── useReadLottery.ts
│   ├── useSwap.ts
│   ├── useSwapToEarn.ts
│   ├── useTokenBalances.ts
│   └── useVault.ts
│
├── public/
│
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   ├── home-page/
│   │   ├── landing-page/
│   │   ├── lottery/
│   │   ├── portfolio/
│   │   ├── swap/
│   │   └── vault/
│   │
│   ├── config/
│   │   └── contracts.ts
│   │
│   ├── contracts/
│   ├── providers.tsx
│   ├── privyConfig.ts
│   └── wagmiConfig.ts
│
└── package.json
```

The frontend uses Privy for wallet authentication, wagmi for EVM wallet interactions, viem for Ethereum utilities and contract encoding, and TanStack Query for data management.

---

## User Journey

The intended application journey is:

1. Visit the XYRA application.
2. Connect a wallet.
3. View lottery and account information.
4. Acquire or swap XYRA through the configured pool.
5. Accumulate qualifying USDC swap volume.
6. Receive a swap-based lottery entry once the threshold is met during an active round.
7. Track lottery participation and round status.
8. Use the applicable claim flow after the round completes.

Transaction status and on-chain state should be verified rather than inferred from frontend display alone.

---

## Security and Limitations

XYRA is an experimental testnet project.

Important limitations:

- The current deployment uses `MockRandomifier`, which generates pseudo-random test values. It is not secure randomness for a real-money lottery.
- `MockStrategy` is a testing implementation, not a production yield strategy.
- The deployed contracts have not undergone an independent security audit.
- The Universal Router swap-to-entry path requires complete end-to-end validation.
- The frontend and smart contracts must be tested together against the deployed Base Sepolia configuration.
- The prototype should not be used to deposit funds with an expectation of guaranteed principal protection or yield.

Before any production deployment, the project needs security review, production randomness, strategy validation, economic testing, and careful access-control verification.

---

## Roadmap

### Phase 1 — Testnet prototype

- [x] Develop lottery contract architecture.
- [x] Implement ERC-4626 vault interface.
- [x] Implement configurable strategy interface.
- [x] Implement custom Uniswap v4 `afterSwap` hook.
- [x] Deploy XYRA components on Base Sepolia.
- [x] Initialize the XYRA/USDC pool.
- [x] Add testnet liquidity.
- [ ] Complete end-to-end Universal Router swap-to-entry verification.
- [ ] Validate the complete frontend transaction journey.

### Phase 2 — Reliability and security

- [ ] Integrate verifiable production randomness.
- [ ] Replace mock strategy with a validated yield source.
- [ ] Complete contract security review and independent audit.
- [ ] Strengthen access control and emergency recovery mechanisms.
- [ ] Add comprehensive integration and failure-path tests.

### Phase 3 — Ecosystem growth

- [ ] Improve user experience and analytics.
- [ ] Evaluate additional pool and partner integrations.
- [ ] Assess sustainable incentive and liquidity models.
- [ ] Prepare a carefully reviewed mainnet deployment.

---

## Contributing

Contributions, suggestions, and technical feedback are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make focused changes.
4. Run relevant tests and checks.
5. Submit a pull request with a clear description of the changes.

Example:

```bash
git checkout -b feat/your-feature
git add .
git commit -m "feat: describe your contribution"
git push origin feat/your-feature
```

Please do not commit `.env` files, private keys, deployment secrets, or generated build artifacts.

---

## License

Add the project's chosen open-source license before public distribution. Until a license is included, the repository should not be assumed to grant general permission to reuse or redistribute its code.

---

## Links

- **GitHub:** https://github.com/Wetshakat/Xyra
- **Network:** Base Sepolia
- **Explorer:** https://sepolia.basescan.org/
- **Uniswap:** https://uniswap.org/

**XYRA — Swap. Participate. Win.**
