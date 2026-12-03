"use client";

import React from "react";
import { CheckCircle2, XCircle, Loader2, ExternalLink } from "lucide-react";
import { BASE_SEPOLIA_EXPLORER } from "../config/contracts";

interface TxStatusProps {
  status: "idle" | "pending" | "success" | "error";
  hash?: string | null;
  errorMessage?: string | null;
  pendingLabel?: string;
  successLabel?: string;
}

export default function TxStatus({
  status,
  hash,
  errorMessage,
  pendingLabel = "Transaction pending…",
  successLabel = "Transaction confirmed",
}: TxStatusProps) {
  if (status === "idle") return null;

  return (
    <div
      className={`mt-3 p-3 rounded-lg flex items-start gap-2 text-sm ${
        status === "pending"
          ? "bg-blue-500/10 border border-blue-500/20 text-blue-300"
          : status === "success"
          ? "bg-green-500/10 border border-green-500/20 text-green-300"
          : "bg-red-500/10 border border-red-500/20 text-red-300"
      }`}
    >
      {status === "pending" && (
        <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
      )}
      {status === "success" && (
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-green-400" />
      )}
      {status === "error" && (
        <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
      )}
      <div className="flex-1 min-w-0">
        <p>
          {status === "pending"
            ? pendingLabel
            : status === "success"
            ? successLabel
            : errorMessage || "Transaction failed"}
        </p>
        {hash && (
          <a
            href={`${BASE_SEPOLIA_EXPLORER}/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-1 text-xs opacity-80 hover:opacity-100 underline"
          >
            View on Explorer
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
}
