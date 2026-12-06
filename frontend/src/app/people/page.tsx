"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Lenis from "lenis";
import {
  motion,
  AnimatePresence,
  frame,
  cancelFrame,
} from "framer-motion";
import {
  Search,
  MapPin,
  Sparkles,
  ArrowUpRight,
  Mail,
  CheckCircle2,
  Building,
  Loader2,
  X,
  SlidersHorizontal,
  Users,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { createOrGetDraft, getFounders } from "@/lib/api";
import { StartupFounder } from "@/types";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CITIES = ["All", "Bengaluru", "Mumbai", "Delhi NCR", "Chennai"];
const SECTORS = [
  "All",
  "AI",
  "DevTools",
  "Fintech",
  "SaaS",
  "Consumer",
  "EV",
];

export default function FindPeoplePage() {
  const router = useRouter();
  const [founders, setFounders] = useState<StartupFounder[]>([]);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [city, setCity] = useState("All");
  const [sector, setSector] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draftingId, setDraftingId] = useState<string | null>(null);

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

  // Debounce search input to prevent firing a request on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch founders with stale-response cancellation
  useEffect(() => {
    let isActive = true;
    setLoading(true);
    setError(null);

    getFounders({ search: debouncedSearch, city, sector })
      .then((res) => {
        if (!isActive) return;
        setFounders(res.founders);
        setProfileId(res.profileId);
      })
      .catch((err) => {
        if (!isActive) return;
        setError(
          err instanceof Error ? err.message : "Unable to load founders."
        );
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [debouncedSearch, city, sector]);

  const handleDraftEmail = async (founderId: string) => {
    if (!profileId) {
      router.push("/background");
      return;
    }
    setDraftingId(founderId);
    try {
      await createOrGetDraft({ founderId, profileId });
      router.push(`/outreach?founderId=${founderId}`);
    } catch {
      router.push("/background");
    } finally {
      setDraftingId(null);
    }
  };

  const hasActiveFilters =
    search.trim() !== "" || city !== "All" || sector !== "All";

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setCity("All");
    setSector("All");
  };

  return (
    <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] pb-14 text-zinc-900">
      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-8 sm:pt-10">
        {/* ===================================================================
            EDITORIAL HEADER & FILTER CONSOLE
           =================================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="editorial-hero-bg editorial-card relative overflow-hidden rounded-3xl p-5 text-zinc-900 sm:p-8"
        >
          <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-[#ebe6dc] pb-6 lg:flex-row lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e5e0d5] bg-white px-3.5 py-1 text-xs font-semibold text-[#1b4332] shadow-2xs">
                <Users className="h-3.5 w-3.5 text-[#c2410c]" />
                Letterbox • Step 2: Founder Ranking Directory
              </div>
              <h1 className="font-serif-display mt-3 text-4xl leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl">
                Find the right{" "}
                <span className="italic text-[#1b4332]">
                  Indian startup founders.
                </span>
              </h1>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-600 sm:text-sm">
                Ranked by shared college, past startup experience, skills, and
                Indian city overlap so every note starts on common ground.
              </p>
            </div>

            {/* Right Telemetry / Profile Callout */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-2xl border border-[#e5e0d5] bg-white px-4 py-2.5 shadow-2xs">
                <span className="block text-[11px] font-medium text-zinc-500">
                  Active Pool
                </span>
                <span className="text-sm font-bold text-[#1b4332]">
                  {loading
                    ? "Scanning..."
                    : `${founders.length} Founder${founders.length === 1 ? "" : "s"}`}
                </span>
              </div>

              {!profileId && !loading && (
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Link
                    href="/background"
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1b4332] px-4 py-3 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Add CV for Match Scores →
                  </Link>
                </motion.div>
              )}
            </div>
          </div>

          {/* Embedded Search & Interactive Hub/Sector Filter Matrix */}
          <div className="relative z-10 mt-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search founder, startup, alma mater, or stack (e.g. Sarvam, IIT, TypeScript)..."
                  className="w-full rounded-2xl border border-[#ded8cc] bg-white py-2.5 pr-10 pl-10 text-xs text-zinc-900 placeholder-zinc-400 transition outline-none focus:border-[#1b4332] focus:ring-2 focus:ring-[#1b4332]/10 sm:text-sm"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-zinc-400 transition hover:bg-[#f3efe8] hover:text-zinc-900"
                    title="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#ded8cc] bg-white px-4 py-2.5 text-xs font-semibold text-[#c2410c] transition hover:border-[#c2410c]/40 hover:bg-[#fcfbf9]"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset Filters
                </button>
              )}
            </div>

            {/* City & Sector Filter Rows */}
            <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:gap-4">
              {/* Hubs */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-zinc-600">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#c2410c]" />
                  Hubs:
                </span>
                {CITIES.map((c) => {
                  const active = city === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCity(c)}
                      className={`rounded-xl border px-3 py-1 text-xs font-semibold transition ${active
                          ? "border-[#1b4332] bg-[#1b4332] text-white shadow-2xs"
                          : "border-[#e5e0d5] bg-white text-zinc-700 hover:border-zinc-400 hover:bg-[#f7f4ee]"
                        }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>

              <span className="hidden h-4 w-px bg-[#ded8cc] lg:inline-block" />

              {/* Sectors */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-semibold text-zinc-600">
                  Sector:
                </span>
                {SECTORS.map((s) => {
                  const active = sector === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSector(s)}
                      className={`rounded-xl border px-3 py-1 text-xs font-semibold transition ${active
                          ? "border-[#c2410c] bg-[#c2410c] text-white shadow-2xs"
                          : "border-[#e5e0d5] bg-white text-zinc-700 hover:border-zinc-400 hover:bg-[#f7f4ee]"
                        }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Error Banner */}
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
            FOUNDER RESULTS GRID
           =================================================================== */}
        {loading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="editorial-card h-64 animate-pulse rounded-3xl p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-2.5">
                    <div className="h-5 w-44 rounded-lg bg-[#f3efe8]" />
                    <div className="h-3.5 w-32 rounded-lg bg-[#f7f4ee]" />
                  </div>
                  <div className="h-7 w-24 rounded-full bg-[#f3efe8]" />
                </div>
                <div className="mt-5 h-16 rounded-2xl bg-[#fcfbf9]" />
                <div className="mt-5 flex justify-between pt-2">
                  <div className="h-4 w-24 rounded bg-[#f7f4ee]" />
                  <div className="h-9 w-36 rounded-xl bg-[#f3efe8]" />
                </div>
              </div>
            ))}
          </div>
        ) : founders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="editorial-card rounded-3xl p-12 text-center"
          >
            <p className="font-serif-display text-2xl text-zinc-900">
              No Indian startups matched those filters.
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Try broadening your hub, sector, or keyword query.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
            >
              <X className="h-3.5 w-3.5" />
              Clear All Filters
            </button>
          </motion.div>
        ) : (
          <motion.div layout className="grid gap-5 md:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {founders.map((f, idx) => {
                const score = f.matchScore ?? 50;
                const rankLabel = String(idx + 1).padStart(2, "0");

                return (
                  <motion.div
                    layout
                    key={f._id}
                    initial={{ opacity: 0, y: 18, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{
                      duration: 0.42,
                      delay: Math.min(idx * 0.04, 0.32),
                      ease: LUXURY_EASE,
                    }}
                    whileHover={{ y: -3 }}
                    className="editorial-card group flex flex-col justify-between rounded-3xl p-5 transition-all hover:border-[#1b4332]/40 sm:p-6"
                  >
                    <div>
                      {/* Card Top Header: Rank Pill + Founder Name + Match Score */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg bg-[#f3efe8] px-2.5 py-0.5 text-xs font-bold text-[#1b4332]">
                              #{rankLabel}
                            </span>

                            <Link
                              href={`/people/${f._id}`}
                              className="truncate text-base font-bold text-zinc-900 transition-colors group-hover:text-[#1b4332] sm:text-lg"
                            >
                              {f.founderName}
                            </Link>

                            {f.mxVerified && (
                              <span
                                title="Checked Company Inbox"
                                className="inline-flex items-center gap-1 rounded-full border border-[#1b4332]/20 bg-[#1b4332]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1b4332]"
                              >
                                <CheckCircle2 className="h-3 w-3 text-[#1b4332]" />
                                MX
                              </span>
                            )}
                          </div>

                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-zinc-600">
                            <Building className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                            <span className="font-bold text-zinc-900">
                              {f.company}
                            </span>
                            <span>•</span>
                            <span className="truncate">{f.role}</span>
                          </p>
                        </div>

                        {/* Match Score Pill + Mini Meter */}
                        <div className="shrink-0 text-right">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${score >= 75
                                ? "bg-[#1b4332]/10 text-[#1b4332]"
                                : score >= 50
                                  ? "border border-amber-300/80 bg-amber-50 text-amber-950"
                                  : "bg-[#f3efe8] text-zinc-700"
                              }`}
                          >
                            {score}% fit
                          </span>
                          <div className="mt-1.5 ml-auto h-1 w-16 overflow-hidden rounded-full bg-zinc-200">
                            <div
                              style={{ width: `${Math.min(100, score)}%` }}
                              className={`h-full rounded-full ${score >= 75 ? "bg-[#1b4332]" : "bg-[#c2410c]"
                                }`}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Hub / Sector / Stage Metadata Strip */}
                      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#e5e0d5] bg-[#fcfbf9] px-2.5 py-0.5 font-semibold text-zinc-800">
                          <MapPin className="h-3 w-3 text-[#c2410c]" />
                          {f.city}
                        </span>
                        <span className="rounded-lg border border-[#e5e0d5] bg-[#fcfbf9] px-2.5 py-0.5 font-semibold text-zinc-800">
                          {f.sector}
                        </span>
                        <span className="rounded-lg border border-[#e5e0d5] bg-[#f7f4ee] px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
                          {f.stage}
                        </span>
                      </div>

                      {/* Startup One-Liner */}
                      <p className="mt-3.5 text-xs leading-relaxed text-zinc-700 sm:text-sm">
                        {f.companyOneLiner}
                      </p>

                      {/* Relevance Reasons Box */}
                      {f.matchReasons && f.matchReasons.length > 0 && (
                        <div className="mt-3.5 rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-3.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#c2410c]">
                            <Sparkles className="h-3.5 w-3.5 text-[#c2410c]" />
                            Why Relevant To You
                          </div>
                          <ul className="mt-1.5 space-y-1 text-xs text-zinc-800">
                            {f.matchReasons.slice(0, 2).map((reason) => (
                              <li
                                key={reason}
                                className="flex items-start gap-1.5"
                              >
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1b4332]" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Commonalities Tags */}
                      {f.commonalities && f.commonalities.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {f.commonalities.map((c) => (
                            <span
                              key={c}
                              className="rounded-lg border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Card Footer Actions */}
                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#ebe6dc] pt-4">
                      <Link
                        href={`/people/${f._id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-zinc-700 transition hover:text-[#1b4332]"
                      >
                        Inspect Dossier
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        disabled={draftingId === f._id}
                        onClick={() => handleDraftEmail(f._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#143326] disabled:opacity-60"
                      >
                        {draftingId === f._id ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Drafting...
                          </>
                        ) : (
                          <>
                            <Mail className="h-3.5 w-3.5" />
                            Personalize Email
                          </>
                        )}
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Frugal Verification Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e5e0d5] bg-white px-4 py-3 text-xs text-zinc-600 shadow-2xs">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-4 w-4 text-[#1b4332]" />
            All founder email patterns run live mail server checks at{" "}
            <strong className="text-zinc-900">zero extra cost</strong> on
            Letterbox.
          </span>
          <span className="text-[11px] font-semibold text-[#1b4332]">
            Safe Preview Mode Enabled
          </span>
        </div>
      </div>
    </div>
  );
}