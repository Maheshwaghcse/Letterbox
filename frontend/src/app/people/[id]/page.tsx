"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Lenis from "lenis";
import {
  motion,
  AnimatePresence,
  frame,
  cancelFrame,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Radio,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  createOrGetDraft,
  getFounderById,
  verifyFounderEmail,
} from "@/lib/api";
import { EmailVerificationResult, StartupFounder, UserProfile } from "@/types";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function FounderProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [founder, setFounder] = useState<StartupFounder | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [verification, setVerification] =
    useState<EmailVerificationResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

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

  useEffect(() => {
    if (!params?.id) return;
    let isActive = true;
    setLoading(true);

    getFounderById(params.id)
      .then((res) => {
        if (!isActive) return;
        setFounder(res.founder);
        setProfile(res.profile);
      })
      .catch(() => {
        if (isActive) setFounder(null);
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [params?.id]);

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      setTimeout(() => setCopiedEmail(null), 1800);
    } catch {
      // ignore clipboard permission failure
    }
  };

  const handleVerifyEmail = async () => {
    if (!founder) return;
    setActionError(null);
    setVerifying(true);
    try {
      const res = await verifyFounderEmail(founder._id);
      setVerification(res.verification);
      setFounder((prev) =>
        prev
          ? {
            ...prev,
            mxVerified: res.founder.mxVerified,
            mxRecords: res.founder.mxRecords,
            verificationStatus: res.founder.verificationStatus,
          }
          : prev
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "DNS MX verification failed. Please retry."
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleDraft = async () => {
    if (!founder) return;
    if (!profile) {
      router.push("/background");
      return;
    }
    setActionError(null);
    setDrafting(true);
    try {
      await createOrGetDraft({ founderId: founder._id, profileId: profile._id });
      router.push(`/outreach?founderId=${founder._id}`);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Could not create outreach draft. Please try again."
      );
    } finally {
      setDrafting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-4 w-40 animate-pulse rounded bg-[#e5e0d5]" />
          <div className="h-64 animate-pulse rounded-3xl border border-[#e5e0d5] bg-white p-8" />
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="h-80 animate-pulse rounded-3xl border border-[#e5e0d5] bg-white lg:col-span-7" />
            <div className="h-80 animate-pulse rounded-3xl border border-[#e5e0d5] bg-[#f7f4ee] lg:col-span-5" />
          </div>
        </div>
      </div>
    );
  }

  if (!founder) {
    return (
      <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] px-4 py-12 sm:px-8">
        <div className="editorial-card mx-auto max-w-3xl rounded-3xl p-10 text-center">
          <p className="font-serif-display text-2xl text-zinc-900">
            Founder dossier not found.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            This profile may have been removed or the URL is invalid.
          </p>
          <Link
            href="/people"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Ranked Founders
          </Link>
        </div>
      </div>
    );
  }

  const educationList = founder.education || [];
  const pastCompaniesList = founder.pastCompanies || [];
  const focusTags = [...(founder.skills || []), ...(founder.interests || [])];
  const candidateEmails = founder.candidateEmails || [];
  const matchScore = founder.matchScore ?? 50;

  return (
    <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] pb-14 text-zinc-900">
      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-8 sm:pt-10">
        {/* Top Navigation Breadcrumb */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: LUXURY_EASE }}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <Link
            href="/people"
            className="group inline-flex items-center gap-2 rounded-xl border border-[#ded8cc] bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 shadow-2xs transition hover:border-zinc-400 hover:bg-[#f7f4ee]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#1b4332] transition-transform group-hover:-translate-x-0.5" />
            Back to Ranked Founders
          </Link>

          <span className="text-xs font-semibold text-zinc-500">
            Letterbox Dossier • {founder.sector} • {founder.city}
          </span>
        </motion.div>

        {/* ===================================================================
            HERO: Warm Paper Editorial Executive Founder Dossier Header
           =================================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: LUXURY_EASE }}
          className="editorial-hero-bg editorial-card relative overflow-hidden rounded-3xl p-6 text-zinc-900 sm:p-9"
        >
          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="space-y-3">
              {/* Top Metadata Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${matchScore >= 75
                      ? "bg-[#1b4332] text-white"
                      : "border border-amber-300/80 bg-amber-50 text-amber-950"
                    }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {matchScore}% Match Score
                </span>

                <span className="inline-flex items-center gap-1 rounded-full border border-[#e5e0d5] bg-white px-3 py-1 text-xs font-medium text-zinc-700">
                  <MapPin className="h-3 w-3 text-[#c2410c]" />
                  {founder.city}
                </span>

                <span className="rounded-full border border-[#e5e0d5] bg-white px-3 py-1 text-xs font-medium text-zinc-700">
                  {founder.sector}
                </span>

                <span className="rounded-full border border-[#1b4332]/20 bg-[#1b4332]/10 px-3 py-1 text-xs font-semibold text-[#1b4332]">
                  {founder.stage} • {founder.funding}
                </span>
              </div>

              {/* Founder Name & Role */}
              <div>
                <h1 className="font-serif-display text-4xl leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl">
                  {founder.founderName}
                </h1>
                <p className="mt-1.5 text-sm font-medium text-zinc-600 sm:text-base">
                  {founder.role} at{" "}
                  <span className="font-bold text-[#1b4332]">
                    {founder.company}
                  </span>
                </p>
              </div>
            </div>

            {/* Action CTA Group */}
            <div className="flex flex-wrap items-center gap-2.5">
              {founder.companyWebsite && (
                <a
                  href={founder.companyWebsite}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ded8cc] bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 transition hover:border-zinc-400 hover:bg-[#f7f4ee]"
                >
                  Company Site
                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
                </a>
              )}

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={drafting}
                onClick={handleDraft}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326] disabled:opacity-60 sm:text-sm"
              >
                {drafting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Grounded Draft...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" />
                    Review &amp; Personalize Email
                  </>
                )}
              </motion.button>
            </div>
          </div>

          {/* Company Thesis & Recent Signal Strip */}
          <div className="relative z-10 mt-6 grid gap-3 border-t border-[#ebe6dc] pt-5 lg:grid-cols-12">
            <div
              className={`rounded-2xl border border-[#e5e0d5] bg-white p-4 ${founder.recentNews ? "lg:col-span-8" : "lg:col-span-12"
                }`}
            >
              <span className="text-[11px] font-semibold text-zinc-500">
                Company Thesis
              </span>
              <p className="mt-1 text-xs leading-relaxed text-zinc-800 sm:text-sm">
                {founder.companyOneLiner}
              </p>
            </div>

            {founder.recentNews && (
              <div className="rounded-2xl border border-amber-300/70 bg-amber-50/70 p-4 lg:col-span-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#c2410c]">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Recent Signal
                </span>
                <p className="mt-1 text-xs leading-relaxed text-zinc-800">
                  {founder.recentNews}
                </p>
              </div>
            )}
          </div>
        </motion.div>

        <AnimatePresence>
          {actionError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              {actionError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ===================================================================
            MAIN ASYMMETRIC TWO-COLUMN WORKSPACE
           =================================================================== */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Editorial Founder Dossier (Warm Paper Card) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: LUXURY_EASE }}
            className="editorial-card space-y-6 rounded-3xl p-6 sm:p-8 lg:col-span-7"
          >
            {/* 01 // Executive Bio */}
            <div>
              <div className="flex items-center justify-between border-b border-[#ebe6dc] pb-3">
                <span className="text-xs font-semibold text-[#c2410c]">
                  01 • Executive Background
                </span>
                <span className="rounded-full bg-[#1b4332]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1b4332]">
                  Verified Record
                </span>
              </div>
              <p className="mt-3.5 text-sm leading-relaxed text-zinc-700">
                {founder.bio}
              </p>
            </div>

            {/* 02 // Pedigree & Past Companies */}
            <div className="grid gap-4 border-t border-[#ebe6dc] pt-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-900">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#1b4332]/10 text-[#1b4332]">
                    <GraduationCap className="h-3.5 w-3.5" />
                  </span>
                  Education &amp; Pedigree
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {educationList.length > 0 ? (
                    educationList.map((e) => (
                      <span
                        key={e}
                        className="rounded-lg border border-[#e5e0d5] bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 shadow-2xs"
                      >
                        {e}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs italic text-zinc-400">
                      Not listed
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-900">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#c2410c]/10 text-[#c2410c]">
                    <Building2 className="h-3.5 w-3.5" />
                  </span>
                  Past Companies
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {pastCompaniesList.length > 0 ? (
                    pastCompaniesList.map((c) => (
                      <span
                        key={c}
                        className="rounded-lg border border-[#e5e0d5] bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 shadow-2xs"
                      >
                        {c}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs italic text-zinc-400">
                      Not listed
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 03 // Skills & Focus Areas */}
            <div className="border-t border-[#ebe6dc] pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#c2410c]">
                  02 • Technical &amp; Sector Focus
                </span>
                <span className="text-xs font-medium text-zinc-500">
                  {focusTags.length} Signals
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {focusTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-xl border border-[#e5e0d5] bg-[#f7f4ee] px-3 py-1 text-xs font-semibold text-zinc-800 transition hover:border-zinc-400 hover:bg-white"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Commonality Matrix + Paper DNS MX Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18, ease: LUXURY_EASE }}
            className="space-y-6 lg:col-span-5"
          >
            {/* Card 1: What You Have In Common */}
            <div className="editorial-card rounded-3xl p-6">
              <div className="flex items-center justify-between border-b border-[#ebe6dc] pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c2410c]">
                  <Sparkles className="h-3.5 w-3.5 text-[#c2410c]" />
                  Commonality Matrix
                </span>
                <span className="rounded-full bg-[#1b4332]/10 px-2.5 py-0.5 text-xs font-bold text-[#1b4332]">
                  {matchScore}% Overlap
                </span>
              </div>

              {founder.matchReasons && founder.matchReasons.length > 0 ? (
                <ul className="mt-4 space-y-2.5">
                  {founder.matchReasons.map((r, idx) => (
                    <li
                      key={r}
                      className="flex items-start gap-2.5 rounded-xl border border-[#e5e0d5] bg-[#fcfbf9] p-3 text-xs font-medium text-zinc-800"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#1b4332] text-[10px] font-bold text-white">
                        0{idx + 1}
                      </span>
                      <span className="leading-relaxed">{r}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-[#ded8cc] bg-[#fcfbf9] p-4">
                  <p className="text-xs leading-relaxed text-zinc-600">
                    Upload your resume in Step 1 to unlock exact shared
                    alma mater, employer, and stack commonalities.
                  </p>
                  <Link
                    href="/background"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#143326]"
                  >
                    Add Your Background
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Card 2: Warm Paper DNS MX & Email Discovery Sheet */}
            <div className="glassmorphic-stage rounded-3xl p-6 text-zinc-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebe6dc] pb-3.5">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-[#1b4332]" />
                  <span className="text-xs font-bold text-zinc-900">
                    Company Inbox &amp; Email Check
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${founder.mxVerified
                      ? "border border-[#1b4332]/20 bg-[#1b4332]/10 text-[#1b4332]"
                      : "border border-[#e5e0d5] bg-[#f7f4ee] text-zinc-600"
                    }`}
                >
                  {founder.mxVerified && (
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1b4332]" />
                  )}
                  {founder.mxVerified ? "MX Verified" : "Pattern Inferred"}
                </span>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                {/* Primary Inferred Email Row */}
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-3">
                  <div className="min-w-0 truncate">
                    <span className="block text-[11px] font-medium text-zinc-500">
                      Primary Inferred Address
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-xs font-bold text-[#1b4332] sm:text-sm">
                      {founder.inferredEmail}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyEmail(founder.inferredEmail)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#ded8cc] bg-white px-3 py-1.5 text-[11px] font-semibold text-zinc-800 transition hover:border-zinc-400 hover:bg-[#f7f4ee]"
                    title="Copy primary email"
                  >
                    {copiedEmail === founder.inferredEmail ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#1b4332]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                {/* Candidate Permutations */}
                {candidateEmails.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold text-zinc-500">
                      Alternate Formats (Click to Copy)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {candidateEmails.map((email) => (
                        <button
                          key={email}
                          type="button"
                          onClick={() => handleCopyEmail(email)}
                          className="rounded-lg border border-[#e5e0d5] bg-[#f7f4ee] px-2.5 py-1 font-mono text-[11px] text-zinc-700 transition hover:border-[#1b4332] hover:bg-white hover:text-[#1b4332]"
                          title="Click to copy"
                        >
                          {copiedEmail === email ? "✓ Copied!" : email}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Frugal Cost Callout */}
                <div className="flex items-center gap-2 rounded-xl border border-[#1b4332]/20 bg-[#1b4332]/10 px-3 py-2 text-[11px] text-zinc-800">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1b4332]" />
                  <span>
                    Free live delivery check via{" "}
                    <code className="font-semibold text-[#1b4332]">
                      dns.resolveMx
                    </code>{" "}
                    — no extra fees on Letterbox.
                  </span>
                </div>
              </div>

              {/* Live Verification Result Console */}
              <AnimatePresence>
                {verification && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: LUXURY_EASE }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3.5 rounded-2xl border border-[#e5e0d5] bg-[#f7f4ee] p-3.5 font-mono text-[11px]">
                      <div className="flex items-center gap-1.5 text-[#1b4332]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-semibold">
                          {verification.notes}
                        </span>
                      </div>
                      {verification.mxRecords.length > 0 && (
                        <div className="mt-2 border-t border-[#e5e0d5] pt-2 text-[10px] text-zinc-600">
                          MX:{" "}
                          <span className="font-semibold text-[#c2410c]">
                            {verification.mxRecords.slice(0, 2).join(" | ")}
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Live DNS Check Trigger */}
              <motion.button
                type="button"
                whileHover={{ scale: verifying ? 1 : 1.01 }}
                whileTap={{ scale: verifying ? 1 : 0.985 }}
                disabled={verifying}
                onClick={handleVerifyEmail}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-4 py-2.5 text-xs font-semibold text-zinc-900 transition hover:border-[#1b4332] hover:bg-[#f7f4ee] disabled:opacity-60"
              >
                {verifying ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1b4332]" />
                    Resolving Live DNS MX Records...
                  </>
                ) : (
                  <>
                    <Terminal className="h-3.5 w-3.5 text-[#1b4332]" />
                    Run Live DNS MX Check
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}