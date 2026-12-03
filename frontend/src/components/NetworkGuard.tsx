"use client";

import React from "react";
import { useChainId, useSwitchChain } from "wagmi";
import { useAccount } from "wagmi";
import { AlertTriangle } from "lucide-react";
import { CHAIN_ID } from "../config/contracts";
import TxButton from "./TxButton";

export default function NetworkGuard({ children }: { children: React.ReactNode }) {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain, isPending } = useSwitchChain();

  if (!isConnected || chainId === CHAIN_ID) return <>{children}</>;

  return (
    <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4 p-8 text-center">
      <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertTriangle className="w-8 h-8 text-red-400" />
      </div>
      <div>
        <h2 className="text-xl font-semibold text-white mb-1">Wrong Network</h2>
        <p className="text-gray-400 text-sm">
          XYRA runs on Base Sepolia (chain ID {CHAIN_ID}). Switch your network to continue.
        </p>
      </div>
      <TxButton
        onClick={() => switchChain({ chainId: CHAIN_ID })}
        loading={isPending}
        loadingLabel="Switching…"
      >
        Switch to Base Sepolia
      </TxButton>
    </div>
  );
}
