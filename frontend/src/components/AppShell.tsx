"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  Menu,
  Radio,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { getSocket } from "@/lib/api";
import CustomCursor from "@/components/CustomCursor";
import Footer from "@/components/Footer";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/background", label: "Add Background" },
  { href: "/people", label: "People" },
  { href: "/outreach", label: "Review & Send" },
  { href: "/tracker", label: "Track Outreach" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [connected, setConnected] = useState(false);
  const [liveToast, setLiveToast] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const showToast = (msg: string) => {
      setLiveToast(msg);
      setTimeout(
        () => setLiveToast((prev) => (prev === msg ? null : prev)),
        4000
      );
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("cv:parsed", (data: { name: string; skillsCount: number }) => {
      showToast(`Extracted ${data.skillsCount} skills for ${data.name}`);
    });
    socket.on(
      "matching:complete",
      (data: {
        total: number;
        topMatch?: { company: string; score: number };
      }) => {
        showToast(
          `Ranked ${data.total} Indian startups${data.topMatch
            ? ` • Top: ${data.topMatch.company} (${data.topMatch.score}%)`
            : ""
          }`
        );
      }
    );
    socket.on(
      "outreach:status",
      (data: { status: string; company?: string }) => {
        showToast(
          `Outreach ${data.status}${data.company ? ` (${data.company})` : ""}`
        );
      }
    );

    if (socket.connected) setConnected(true);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("cv:parsed");
      socket.off("matching:complete");
      socket.off("outreach:status");
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f5] text-zinc-900">
      <CustomCursor />

      {/* Floating Warm Paper Editorial Header */}
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-[#e5e0d5] bg-white/90 px-4 py-2.5 shadow-2xs backdrop-blur-xl">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1b4332] text-white shadow-xs">
              <Compass className="h-4 w-4" />
            </span>
            <span className="font-serif-display text-xl font-bold tracking-tight text-zinc-900">
              Letterbox
            </span>
          </Link>

          {/* Desktop Navigation with Spring Active Pill */}
          <div className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${isActive
                      ? "text-white"
                      : "text-zinc-600 hover:text-zinc-900"
                    }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="appShellActivePill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-xl bg-[#1b4332] shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right Status Badges + Mobile Menu Button */}
          <div className="flex items-center gap-2">
            <span
              className="hidden items-center gap-1 rounded-full border border-[#1b4332]/20 bg-[#1b4332]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1b4332] lg:inline-flex"
              title="Safe Test Mode: never emails real founders"
            >
              <ShieldCheck className="h-3 w-3" />
              Test-Send Only
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${connected
                  ? "border-amber-300/80 bg-amber-50 text-amber-950"
                  : "border-[#e5e0d5] bg-[#f7f4ee] text-zinc-500"
                }`}
            >
              <Radio
                className={`h-3 w-3 ${connected ? "animate-pulse text-[#c2410c]" : "text-zinc-400"
                  }`}
              />
              {connected ? "Live Socket" : "Offline"}
            </span>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="inline-flex rounded-xl border border-[#ded8cc] bg-[#fcfbf9] p-1.5 text-zinc-700 hover:bg-[#f3efe8] md:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile Dropdown Navigation */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mx-auto mt-2 max-w-7xl rounded-2xl border border-[#e5e0d5] bg-white/95 p-3 shadow-lg backdrop-blur-xl md:hidden"
            >
              <div className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${isActive
                          ? "bg-[#1b4332] text-white"
                          : "text-zinc-700 hover:bg-[#f7f4ee]"
                        }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Animated Live Socket.IO Toast */}
      <AnimatePresence>
        {liveToast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-2xl border border-[#ded8cc] bg-white/95 px-4 py-3 text-xs font-semibold text-zinc-900 shadow-xl backdrop-blur-xl"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1b4332] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#1b4332]" />
            </span>
            <Sparkles className="h-3.5 w-3.5 text-[#c2410c]" />
            <span>{liveToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="w-full flex-1">{children}</main>

      <Footer />
    </div>
  );
}