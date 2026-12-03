"use client";

import { useAccount, useBalance } from "wagmi";
import { formatUnits } from "viem";
import {
  useHarvestingState,
  useWithdrawnState,
} from "../../../hooks/useVaultReader";
import { CONTRACTS, DECIMALS, BASE_SEPOLIA_EXPLORER } from "../../config/contracts";
import { Vault, TrendingUp, Shield, ExternalLink, Info, AlertTriangle } from "lucide-react";

function InfoRow({
  label,
  value,
  subtext,
}: {
  label: string;
  value: string;
  subtext?: string;
}) {
  return (
    <div className="flex items-start justify-between py-4 border-b border-white/5 last:border-0">
      <div>
        <div className="text-sm text-gray-400">{label}</div>
        {subtext && <div className="text-xs text-gray-600 mt-0.5">{subtext}</div>}
      </div>
      <div className="text-sm font-semibold text-white text-right">{value}</div>
    </div>
  );
}

export default function VaultPage() {
  const { address, isConnected } = useAccount();

  const { data: isHarvesting } = useHarvestingState();
  const { data: hasWithdrawn } = useWithdrawnState();

  // Vault USDC balance
  const { data: vaultBalance } = useBalance({
    address: CONTRACTS.TOKEN_VAULT,
    token: CONTRACTS.USDC,
  });

  if (!isConnected || !address) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <Vault className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-white mb-4">
          Connect to View Vault
        </h1>
        <p className="text-gray-400">
          Please connect your wallet to view vault information.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Vault</h1>
        <p className="text-gray-400">
          USDC is deposited into the vault during each lottery round to generate yield.
        </p>
      </div>

      {/* How the vault works */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-6 mb-8">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-white font-semibold mb-2">How the Vault Works</h3>
            <ul className="text-sm text-gray-300 space-y-1">
              <li>• When you buy lottery tickets, your USDC is deposited into the vault.</li>
              <li>• The vault forwards funds to a yield strategy during the round.</li>
              <li>• Only the yield generated goes to the lottery winner.</li>
              <li>• Your principal is always preserved and claimable after the round ends.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Vault Status */}
      <div className="bg-zinc-900 border border-white/10 rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold text-white mb-4">Vault Status</h2>
        <div className="space-y-1">
          <InfoRow
            label="Vault Balance"
            value={
              vaultBalance
                ? `${parseFloat(formatUnits(vaultBalance.value, DECIMALS.USDC)).toFixed(4)} USDC`
                : "Loading..."
            }
            subtext="Current USDC in vault"
          />
          <InfoRow
            label="Strategy State"
            value={isHarvesting ? "Harvesting Yield" : hasWithdrawn ? "Funds Withdrawn" : "Idle"}
          />
        </div>
      </div>

      {/* Vault Contract Reference */}
      <div className="bg-zinc-900 border border-white/10 rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold text-white mb-4">Contract Details</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">TokenVault</span>
            <a
              href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.TOKEN_VAULT}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-yellow-400 hover:underline font-mono text-xs inline-flex items-center gap-1"
            >
              {CONTRACTS.TOKEN_VAULT.slice(0, 14)}...
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Strategy</span>
            <a
              href={`${BASE_SEPOLIA_EXPLORER}/address/${CONTRACTS.STRATEGY}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-yellow-400 hover:underline font-mono text-xs inline-flex items-center gap-1"
            >
              {CONTRACTS.STRATEGY.slice(0, 14)}...
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Key features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-white/10 rounded-lg p-5 flex flex-col items-center text-center">
          <Shield className="w-8 h-8 text-yellow-400 mb-3" />
          <h3 className="font-semibold text-white mb-1">Principal Protected</h3>
          <p className="text-sm text-gray-400">Your deposit is always claimable.</p>
        </div>
        <div className="bg-zinc-900 border border-white/10 rounded-lg p-5 flex flex-col items-center text-center">
          <TrendingUp className="w-8 h-8 text-blue-400 mb-3" />
          <h3 className="font-semibold text-white mb-1">Yield-Powered Prizes</h3>
          <p className="text-sm text-gray-400">Only yield goes to the winner.</p>
        </div>
        <div className="bg-zinc-900 border border-white/10 rounded-lg p-5 flex flex-col items-center text-center">
          <Vault className="w-8 h-8 text-purple-400 mb-3" />
          <h3 className="font-semibold text-white mb-1">ERC-4626 Standard</h3>
          <p className="text-sm text-gray-400">Compatible with standard vault interfaces.</p>
        </div>
      </div>
    </div>
  );
}
