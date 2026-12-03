import React from "react";
import { LucideIcon, Loader2 } from "lucide-react";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  loading?: boolean;
  sub?: string;
  accent?: boolean;
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  loading,
  sub,
  accent,
}: StatCardProps) {
  return (
    <div
      className={`rounded-xl border p-5 flex flex-col gap-2 ${
        accent
          ? "border-yellow-400/30 bg-yellow-400/5"
          : "border-white/8 bg-white/3"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">
          {label}
        </span>
        {Icon && (
          <Icon
            className={`w-4 h-4 ${accent ? "text-yellow-400" : "text-gray-600"}`}
          />
        )}
      </div>
      <div className="text-2xl font-semibold text-white">
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
        ) : (
          value
        )}
      </div>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  );
}
