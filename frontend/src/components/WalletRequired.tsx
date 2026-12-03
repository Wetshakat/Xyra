"use client";

import React from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useAccount } from "wagmi";
import { Wallet } from "lucide-react";
import TxButton from "./TxButton";

interface WalletRequiredProps {
  children: React.ReactNode;
  message?: string;
}

export default function WalletRequired({ children, message }: WalletRequiredProps) {
  const { authenticated, login, ready } = usePrivy();
  const { isConnected } = useAccount();

  if (authenticated && isConnected) return <>{children}</>;

  return (
    <div className="flex flex-col items-center justify-center min-h-[30vh] gap-4 p-8 text-center">
      <div className="w-16 h-16 rounded-full bg-yellow-400/10 flex items-center justify-center">
        <Wallet className="w-8 h-8 text-yellow-400" />
      </div>
      <div>
        <h2 className="text-xl font-semibold text-white mb-1">Connect Wallet</h2>
        <p className="text-gray-400 text-sm max-w-xs">
          {message ?? "Connect your wallet to access this feature."}
        </p>
      </div>
      <TxButton onClick={login} disabled={!ready}>
        Connect Wallet
      </TxButton>
    </div>
  );
}
