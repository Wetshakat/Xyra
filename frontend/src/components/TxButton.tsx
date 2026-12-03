"use client";

import React from "react";
import { Loader2 } from "lucide-react";

interface TxButtonProps {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  className?: string;
  fullWidth?: boolean;
}

const VARIANTS = {
  primary:
    "bg-yellow-400 text-black font-semibold hover:bg-yellow-300 disabled:bg-yellow-400/20 disabled:text-white/30",
  secondary:
    "bg-white/5 border border-white/10 text-white hover:bg-white/10 disabled:opacity-40",
  danger:
    "bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 disabled:opacity-40",
  ghost:
    "text-gray-400 hover:text-white hover:bg-white/5 disabled:opacity-40",
};

export default function TxButton({
  onClick,
  disabled,
  loading,
  loadingLabel = "Processing…",
  children,
  variant = "primary",
  className = "",
  fullWidth = false,
}: TxButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm transition-all
        ${VARIANTS[variant]}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {loading ? loadingLabel : children}
    </button>
  );
}
