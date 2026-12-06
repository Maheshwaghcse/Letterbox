"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Lenis from "lenis";
import {
  motion,
  AnimatePresence,
  frame,
  cancelFrame,
} from "framer-motion";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MessageSquare,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { getOutreachList, getSocket, updateOutreach } from "@/lib/api";
import { OutreachRecord, OutreachStatus } from "@/types";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_OPTIONS: { value: OutreachStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "queued", label: "Queued" },
  { value: "sent", label: "Test Sent" },
  { value: "opened", label: "Opened" },
  { value: "replied", label: "Replied" },
  { value: "follow_up", label: "Follow-up" },
];

const FILTER_TABS: { value: "all" | OutreachStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Test Sent" },
  { value: "opened", label: "Opened" },
  { value: "replied", label: "Replied" },
  { value: "follow_up", label: "Follow-up" },
];

const STATUS_BADGES: Record<OutreachStatus, string> = {
  draft: "border-[#ded8cc] bg-[#f3efe8] text-zinc-800",
  queued: "border-amber-300 bg-amber-50 text-amber-900",
  sent: "border-[#1b4332]/25 bg-[#1b4332]/10 text-[#1b4332]",
  opened: "border-sky-300 bg-sky-50 text-sky-900",
  replied: "border-emerald-300 bg-emerald-50 text-emerald-900",
  follow_up: "border-[#c2410c]/25 bg-[#c2410c]/10 text-[#c2410c]",
};

export default function TrackerPage() {
  const [items, setItems] = useState<OutreachRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | OutreachStatus>(
    "all"
  );
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Frame-locked Lenis smooth scroll
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.1,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
    });

    function update(data: { timestamp: number }) {
      lenis.raf(data.timestamp);
    }

    frame.update(update, true);

    return () => {
      cancelFrame(update);
      lenis.destroy();
    };
  }, []);

  const loadItems = useCallback((silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    getOutreachList()
      .then((res) => setItems(res.outreach))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load outreach activity."
        )
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    loadItems();
    const socket = getSocket();
    const onStatus = () => loadItems(true);
    socket.on("outreach:status", onStatus);
    return () => {
      socket.off("outreach:status", onStatus);
    };
  }, [loadItems]);

  // Optimistic stage update with rollback on failure
  const handleStatusChange = async (id: string, status: OutreachStatus) => {
    const previous = items;
    setError(null);
    setUpdatingId(id);
    setItems((prev) =>
      prev.map((item) => (item._id === id ? { ...item, status } : item))
    );

    try {
      const res = await updateOutreach(id, { status });
      setItems((prev) =>
        prev.map((item) => (item._id === id ? res.outreach : item))
      );
    } catch (err) {
      setItems(previous);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update outreach status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = {
    total: items.length,
    sent: items.filter((i) => i.status === "sent").length,
    opened: items.filter((i) => i.status === "opened").length,
    replied: items.filter((i) => i.status === "replied").length,
  };

  const activeOutreachCount = counts.sent + counts.opened + counts.replied;
  const replyRate =
    activeOutreachCount > 0
      ? Math.round((counts.replied / activeOutreachCount) * 100)
      : 0;

  const filteredItems = items.filter((item) => {
    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;
    const query = search.trim().toLowerCase();
    if (!query) return matchesStatus;

    const founderName = item.founderId?.founderName?.toLowerCase() || "";
    const company = item.founderId?.company?.toLowerCase() || "";
    const city = item.founderId?.city?.toLowerCase() || "";
    const subject = item.subject?.toLowerCase() || "";

    return (
      matchesStatus &&
      (founderName.includes(query) ||
        company.includes(query) ||
        city.includes(query) ||
        subject.includes(query))
    );
  });

  return (
    <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] pb-14 text-zinc-900">
      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-8 sm:pt-10">
        {/* ===================================================================
            LETTERBOX TELEMETRY HEADER & KPI MATRIX
           =================================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="editorial-hero-bg editorial-card relative overflow-hidden rounded-3xl p-5 text-zinc-900 sm:p-8"
        >
          <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-[#ebe6dc] pb-6 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e0d5] bg-white px-3.5 py-1 text-xs font-semibold text-[#1b4332] shadow-2xs">
                  <Activity className="h-3.5 w-3.5 text-[#c2410c]" />
                  Letterbox • Step 4: Real-Time Outreach Ledger
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1b4332]/20 bg-[#1b4332]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1b4332]">
                  <Radio className="h-3 w-3 animate-pulse text-[#1b4332]" />
                  Live Updates Active
                </span>
              </div>

              <h1 className="font-serif-display mt-3 text-4xl leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl">
                Track founder{" "}
                <span className="italic text-[#1b4332]">outreach.</span>
              </h1>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-600 sm:text-sm">
                Monitor every Safe Test-Send email in real time, inspect
                Ethereal delivery previews, and update founder reply stages.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => loadItems(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#ded8cc] bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-800 shadow-2xs transition hover:border-zinc-400 hover:bg-[#f7f4ee] disabled:opacity-60"
                title="Sync latest outreach events"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#1b4332] ${refreshing ? "animate-spin" : ""
                    }`}
                />
                Sync
              </button>

              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link
                  href="/people"
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
                >
                  Find More Founders
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </motion.div>
            </div>
          </div>

          {/* Embedded 4-Column Telemetry KPI Grid */}
          <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <PaperStatCard
              index="01"
              icon={<Mail className="h-4 w-4 text-zinc-500" />}
              label="Total Drafted"
              value={counts.total}
              sub="Grounded emails"
            />
            <PaperStatCard
              index="02"
              icon={<CheckCircle2 className="h-4 w-4 text-[#1b4332]" />}
              label="Test Sent"
              value={counts.sent}
              sub="Safe inbox dispatches"
            />
            <PaperStatCard
              index="03"
              icon={<Clock className="h-4 w-4 text-[#c2410c]" />}
              label="Opened"
              value={counts.opened}
              sub="Founder views logged"
            />
            <PaperStatCard
              index="04"
              icon={<MessageSquare className="h-4 w-4 text-[#1b4332]" />}
              label="Replied"
              value={counts.replied}
              sub={`${replyRate}% response rate`}
            />
          </div>
        </motion.div>

        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-center gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ===================================================================
            EDITORIAL LEDGER WORKSPACE (FILTER BAR + TABLE / MOBILE CARDS)
           =================================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.1, ease: LUXURY_EASE }}
          className="editorial-card overflow-hidden rounded-3xl"
        >
          {/* Filter & Search Toolbar */}
          <div className="flex flex-col justify-between gap-3 border-b border-[#ebe6dc] bg-white p-4 sm:p-5 lg:flex-row lg:items-center">
            {/* Spring Stage Tabs */}
            <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#e5e0d5] bg-[#f7f4ee] p-1">
              {FILTER_TABS.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setStatusFilter(tab.value)}
                    className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${active
                        ? "text-white"
                        : "text-zinc-600 hover:text-zinc-900"
                      }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="trackerStatusPill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-xl bg-[#1b4332] shadow-2xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter founder, startup, subject..."
                className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2 pr-8 pl-8.5 text-xs text-zinc-900 placeholder-zinc-400 transition outline-none focus:border-[#1b4332] focus:bg-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-zinc-400 hover:bg-[#f3efe8] hover:text-zinc-800"
                  title="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Content States */}
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-16 animate-pulse rounded-2xl bg-[#f7f4ee]"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1b4332]/10 px-3 py-1 text-xs font-semibold text-[#1b4332]">
                Pipeline Empty
              </span>
              <h2 className="font-serif-display mt-3 text-2xl text-zinc-900 sm:text-3xl">
                No outreach activity logged yet
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-600 sm:text-sm">
                Pick a matched Indian startup founder from Step 2 and generate
                a CV-grounded email to start tracking.
              </p>
              <Link
                href="/people"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
              >
                Browse Indian Startups
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-bold text-zinc-900">
                No outreach records match the current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSearch("");
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#143326]"
              >
                <X className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE VIEW */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#e5e0d5] bg-[#f3efe8] text-xs font-bold text-zinc-700">
                    <tr>
                      <th className="px-5 py-3.5">Founder &amp; Startup</th>
                      <th className="px-5 py-3.5">Subject &amp; Overlap</th>
                      <th className="px-5 py-3.5">Pipeline Stage</th>
                      <th className="px-5 py-3.5">Latest Activity</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebe6dc] bg-white">
                    {filteredItems.map((item, idx) => {
                      const founder = item.founderId;
                      const lastEvent = item.events[item.events.length - 1];
                      return (
                        <motion.tr
                          key={item._id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.35,
                            delay: Math.min(idx * 0.03, 0.25),
                            ease: LUXURY_EASE,
                          }}
                          className="group transition-colors hover:bg-[#fcfbf9]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              {founder?._id ? (
                                <Link
                                  href={`/people/${founder._id}`}
                                  className="text-sm font-bold text-zinc-900 transition group-hover:text-[#1b4332]"
                                >
                                  {founder.founderName || "Founder"}
                                </Link>
                              ) : (
                                <span className="text-sm font-bold text-zinc-900">
                                  Founder
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-500">
                              <Building2 className="h-3 w-3 text-zinc-400" />
                              <span className="font-semibold text-zinc-700">
                                {founder?.company}
                              </span>
                              <span>•</span>
                              <span>{founder?.city}</span>
                            </div>
                          </td>

                          <td className="max-w-xs px-5 py-4">
                            <div className="truncate font-semibold text-zinc-900">
                              {item.subject}
                            </div>
                            <div className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#e5e0d5] bg-[#fcfbf9] px-2 py-0.5 text-[11px] font-semibold text-zinc-700">
                              <Sparkles className="h-2.5 w-2.5 text-[#c2410c]" />
                              {item.matchScore}% Match
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <select
                              value={item.status}
                              disabled={updatingId === item._id}
                              onChange={(e) =>
                                handleStatusChange(
                                  item._id,
                                  e.target.value as OutreachStatus
                                )
                              }
                              className={`cursor-pointer rounded-xl border px-3 py-1.5 text-[11px] font-bold transition outline-none disabled:opacity-60 ${STATUS_BADGES[item.status]
                                }`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="px-5 py-4 text-[11px] text-zinc-600">
                            <div className="font-medium text-zinc-800">
                              {lastEvent?.note || "Draft created"}
                            </div>
                            {item.previewUrl && (
                              <a
                                href={item.previewUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#1b4332] px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:bg-[#143326]"
                              >
                                Ethereal Preview
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </td>

                          <td className="px-5 py-4 text-right">
                            {founder?._id && (
                              <Link
                                href={`/outreach?founderId=${founder._id}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ded8cc] bg-white px-3 py-1.5 text-[11px] font-semibold text-zinc-800 shadow-2xs transition hover:border-[#1b4332] hover:bg-[#1b4332] hover:text-white"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Edit / Resend
                              </Link>
                            )}
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE STACKED CARDS VIEW */}
              <div className="divide-y divide-[#ebe6dc] bg-white md:hidden">
                {filteredItems.map((item) => {
                  const founder = item.founderId;
                  const lastEvent = item.events[item.events.length - 1];
                  return (
                    <div key={item._id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-zinc-900">
                            {founder?.founderName || "Founder"}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {founder?.company} • {founder?.city}
                          </div>
                        </div>
                        <span className="rounded-lg bg-[#1b4332]/10 px-2.5 py-0.5 text-xs font-bold text-[#1b4332]">
                          {item.matchScore}% Match
                        </span>
                      </div>

                      <div className="rounded-xl border border-[#e5e0d5] bg-[#fcfbf9] p-3 text-xs">
                        <div className="font-semibold text-zinc-900">
                          {item.subject}
                        </div>
                        <div className="mt-1 text-[11px] text-zinc-600">
                          {lastEvent?.note || "Draft created"}
                        </div>
                        {item.previewUrl && (
                          <a
                            href={item.previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1b4332] underline"
                          >
                            Ethereal Preview
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={item.status}
                          disabled={updatingId === item._id}
                          onChange={(e) =>
                            handleStatusChange(
                              item._id,
                              e.target.value as OutreachStatus
                            )
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold outline-none ${STATUS_BADGES[item.status]
                            }`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        {founder?._id && (
                          <Link
                            href={`/outreach?founderId=${founder._id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-3.5 py-1.5 text-xs font-semibold text-white"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Edit / Resend
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}

function PaperStatCard({
  index,
  icon,
  label,
  value,
  sub,
}: {
  index: string;
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-2xs">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#c2410c]">
          {index} • {label}
        </span>
        {icon}
      </div>
      <div className="font-serif-display mt-2 text-3xl text-zinc-900 sm:text-4xl">
        {value}
      </div>
      <div className="mt-1 text-xs text-zinc-500">{sub}</div>
    </div>
  );
}