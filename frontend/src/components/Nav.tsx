"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { useAccount, useChainId, useSwitchChain } from "wagmi";
import {
  LayoutDashboard,
  Ticket,
  ArrowLeftRight,
  Vault,
  Briefcase,
  Menu,
  X,
  AlertTriangle,
  ChevronDown,
  LogOut,
  Copy,
  ExternalLink,
} from "lucide-react";
import Image from "next/image";
import { CHAIN_ID, BASE_SEPOLIA_EXPLORER } from "../config/contracts";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/lottery", label: "Lottery", icon: Ticket },
  { href: "/swap", label: "Swap", icon: ArrowLeftRight },
  { href: "/vault", label: "Vault", icon: Vault },
  { href: "/portfolio", label: "Portfolio", icon: Briefcase },
];

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export default function Nav() {
  const pathname = usePathname();
  const { login, logout, authenticated, ready } = usePrivy();
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const wrongNetwork = isConnected && chainId !== CHAIN_ID;

  const isLandingPage =
    pathname === "/" || pathname === "/landing-page";

  if (isLandingPage) return null;

  function copyAddress() {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <nav className="relative z-50 flex items-center justify-between px-4 md:px-8 py-3 border-b border-white/10 bg-black/80 backdrop-blur-md">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
        <div className="w-7 h-7 bg-yellow-400 rounded rotate-45" />
        <span className="text-xl font-bold tracking-tight text-white">XYRA</span>
      </Link>

      {/* Desktop nav links */}
      <div className="hidden md:flex items-center gap-1">
        {NAV_LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-1.5 px-3 py-2 rounded text-sm font-medium transition-colors
                ${active
                  ? "bg-yellow-400/10 text-yellow-400"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-2">
        {wrongNetwork && (
          <button
            onClick={() => switchChain({ chainId: CHAIN_ID })}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/40 text-red-400 rounded text-xs font-medium hover:bg-red-500/20 transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Wrong Network
          </button>
        )}

        {!authenticated || !isConnected ? (
          <button
            disabled={!ready}
            onClick={() => login()}
            className="px-4 py-2 bg-yellow-400 text-black rounded text-sm font-semibold hover:bg-yellow-300 transition-colors disabled:opacity-50"
          >
            Connect Wallet
          </button>
        ) : (
          <div className="relative">
            <button
              onClick={() => setWalletOpen((v) => !v)}
              className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded text-sm font-medium text-white hover:bg-white/10 transition-colors"
            >
              <div className="w-2 h-2 rounded-full bg-green-400" />
              {address ? shortenAddress(address) : "Connected"}
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {walletOpen && (
              <div className="absolute right-0 mt-1 w-56 bg-zinc-900 border border-white/10 rounded-lg shadow-xl py-1 z-50">
                {address && (
                  <>
                    <div className="px-4 py-2 border-b border-white/5">
                      <p className="text-xs text-gray-500 mb-0.5">Connected wallet</p>
                      <p className="text-sm text-white font-mono">{shortenAddress(address)}</p>
                    </div>
                    <button
                      onClick={copyAddress}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                      {copied ? "Copied!" : "Copy address"}
                    </button>
                    <a
                      href={`${BASE_SEPOLIA_EXPLORER}/address/${address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 transition-colors"
                      onClick={() => setWalletOpen(false)}
                    >
                      <ExternalLink className="w-4 h-4" />
                      View on Explorer
                    </a>
                  </>
                )}
                {wrongNetwork && (
                  <button
                    onClick={() => {
                      switchChain({ chainId: CHAIN_ID });
                      setWalletOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Switch to Base Sepolia
                  </button>
                )}
                <button
                  onClick={() => { logout(); setWalletOpen(false); }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 transition-colors border-t border-white/5 mt-1"
                >
                  <LogOut className="w-4 h-4" />
                  Disconnect
                </button>
              </div>
            )}
          </div>
        )}

        {/* Mobile menu toggle */}
        <button
          className="md:hidden p-2 text-gray-400 hover:text-white"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="absolute top-full left-0 right-0 bg-zinc-950 border-b border-white/10 py-2 md:hidden">
          {wrongNetwork && (
            <button
              onClick={() => { switchChain({ chainId: CHAIN_ID }); setMobileOpen(false); }}
              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-400"
            >
              <AlertTriangle className="w-4 h-4" />
              Wrong Network — Switch to Base Sepolia
            </button>
          )}
          {NAV_LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors
                  ${active ? "text-yellow-400 bg-yellow-400/5" : "text-gray-300 hover:text-white"}`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </div>
      )}

      {/* Click-outside overlay for wallet dropdown */}
      {walletOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setWalletOpen(false)}
        />
      )}
    </nav>
  );
}
