"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Lenis from "lenis";
import {
  motion,
  AnimatePresence,
  frame,
  cancelFrame,
} from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  createOrGetDraft,
  getFounders,
  getLatestProfile,
  getOutreachList,
  sendSafeTest,
  updateOutreach,
} from "@/lib/api";
import { OutreachRecord, StartupFounder, UserProfile } from "@/types";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const TONES = ["concise", "warm", "technical"] as const;
type OutreachTone = (typeof TONES)[number];

function OutreachContent() {
  const searchParams = useSearchParams();
  const initialFounderId = searchParams.get("founderId");

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [founders, setFounders] = useState<StartupFounder[]>([]);
  const [drafts, setDrafts] = useState<OutreachRecord[]>([]);
  const [selectedFounderId, setSelectedFounderId] = useState<string>(
    initialFounderId || ""
  );
  const [activeDraft, setActiveDraft] = useState<OutreachRecord | null>(null);

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [tone, setTone] = useState<OutreachTone>("concise");
  const [testEmail, setTestEmail] = useState("");

  const [initialLoading, setInitialLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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

  // Load profile, founders, and existing drafts
  useEffect(() => {
    let isActive = true;
    setInitialLoading(true);

    Promise.all([getLatestProfile(), getFounders(), getOutreachList()])
      .then(([pRes, fRes, oRes]) => {
        if (!isActive) return;
        setProfile(pRes.profile);
        if (pRes.profile?.email) setTestEmail(pRes.profile.email);
        setFounders(fRes.founders);
        setDrafts(oRes.outreach);

        const targetId =
          initialFounderId ||
          (oRes.outreach[0]?.founderId?._id ?? fRes.founders[0]?._id ?? "");
        if (targetId) setSelectedFounderId(targetId);
      })
      .catch((err) => {
        if (!isActive) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load outreach workspace."
        );
      })
      .finally(() => {
        if (isActive) setInitialLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [initialFounderId]);

  // Load or generate draft when selected founder changes
  useEffect(() => {
    if (!selectedFounderId || !profile) return;
    setStatusMsg(null);
    setErrorMsg(null);

    const existing = drafts.find(
      (d) => d.founderId?._id === selectedFounderId
    );
    if (existing) {
      setActiveDraft(existing);
      setSubject(existing.subject);
      setBody(existing.body);
      setTone(existing.tone);
      setPreviewUrl(existing.previewUrl || null);
      return;
    }

    let isActive = true;
    setBusy(true);

    createOrGetDraft({
      founderId: selectedFounderId,
      profileId: profile._id,
      tone,
    })
      .then((res) => {
        if (!isActive) return;
        setActiveDraft(res.outreach);
        setSubject(res.outreach.subject);
        setBody(res.outreach.body);
        setPreviewUrl(res.outreach.previewUrl || null);
        setDrafts((prev) => [
          res.outreach,
          ...prev.filter((d) => d._id !== res.outreach._id),
        ]);
      })
      .catch((err) => {
        if (!isActive) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Could not generate email draft."
        );
      })
      .finally(() => {
        if (isActive) setBusy(false);
      });

    return () => {
      isActive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFounderId, profile]);

  const syncDraftInList = (updated: OutreachRecord) => {
    setActiveDraft(updated);
    setDrafts((prev) =>
      prev.map((d) => (d._id === updated._id ? updated : d))
    );
  };

  const handleRegenerate = async (newTone: OutreachTone) => {
    if (!selectedFounderId || !profile) return;
    setTone(newTone);
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await createOrGetDraft({
        founderId: selectedFounderId,
        profileId: profile._id,
        tone: newTone,
        regenerate: true,
      });
      syncDraftInList(res.outreach);
      setSubject(res.outreach.subject);
      setBody(res.outreach.body);
      setStatusMsg(`Regenerated email in ${newTone} tone.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to regenerate draft."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!activeDraft) return;
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await updateOutreach(activeDraft._id, { subject, body });
      syncDraftInList(res.outreach);
      setStatusMsg("Draft saved.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save draft."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSafeSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDraft) return;
    if (!testEmail.trim()) {
      setErrorMsg("Enter your own email address for the safe test send.");
      return;
    }
    setSending(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await sendSafeTest(activeDraft._id, {
        testRecipientEmail: testEmail.trim(),
        subject,
        body,
      });
      syncDraftInList(res.outreach);
      setPreviewUrl(res.sendResult.previewUrl || null);
      setStatusMsg(res.sendResult.note);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Test send failed.");
    } finally {
      setSending(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-44 animate-pulse rounded-3xl border border-[#e5e0d5] bg-white p-8" />
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="h-80 animate-pulse rounded-3xl border border-[#e5e0d5] bg-[#f7f4ee] lg:col-span-4" />
            <div className="h-96 animate-pulse rounded-3xl border border-[#e5e0d5] bg-white lg:col-span-8" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] px-4 py-12 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: LUXURY_EASE }}
          className="editorial-card mx-auto max-w-3xl rounded-3xl p-10 text-center"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1b4332]/10 px-3 py-1 text-xs font-semibold text-[#1b4332]">
            Step 1 Required
          </span>
          <h2 className="font-serif-display mt-3 text-3xl text-zinc-900">
            Add your background first
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-600 sm:text-sm">
            We need your extracted CV facts to ground every cold email in real
            shared education, startups, or stack.
          </p>
          <Link
            href="/background"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
          >
            Go to Add Background
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>
      </div>
    );
  }

  const selectedFounder = founders.find((f) => f._id === selectedFounderId);
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const readSeconds = Math.max(5, Math.round((wordCount / 220) * 60));
  const matchReasons = activeDraft?.matchReasons || [];
  const commonalities = activeDraft?.commonalities || [];

  return (
    <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] pb-14 text-zinc-900">
      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-8 sm:pt-10">
        {/* ===================================================================
            LETTERBOX STUDIO HEADER & SAFE-SEND GUARDRAIL
           =================================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="editorial-hero-bg editorial-card relative overflow-hidden rounded-3xl p-5 text-zinc-900 sm:p-8"
        >
          <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-[#ebe6dc] pb-5 lg:flex-row lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e5e0d5] bg-white px-3.5 py-1 text-xs font-semibold text-[#1b4332] shadow-2xs">
                <Send className="h-3.5 w-3.5 text-[#c2410c]" />
                Letterbox • Step 3: Grounded Outreach Studio
              </div>
              <h1 className="font-serif-display mt-3 text-4xl leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl">
                Review &amp; send{" "}
                <span className="italic text-[#1b4332]">founder notes.</span>
              </h1>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-600 sm:text-sm">
                Edit your CV-grounded email, switch tones in one click, and
                dispatch a safe test email directly to your own inbox.
              </p>
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/tracker"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#ded8cc] bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-2xs transition hover:border-zinc-400 hover:bg-[#f7f4ee]"
              >
                Open Outreach Tracker
                <ArrowRight className="h-3.5 w-3.5 text-[#1b4332]" />
              </Link>
            </motion.div>
          </div>

          {/* Embedded Safe Test-Send Guardrail Strip */}
          <div className="relative z-10 mt-4 flex flex-col justify-between gap-2 rounded-2xl border border-[#1b4332]/20 bg-[#1b4332]/10 px-4 py-3 text-xs text-zinc-800 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 sm:items-center">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1b4332] sm:mt-0" />
              <span>
                <strong className="font-bold text-[#1b4332]">
                  Safe Test-Send Mode Active:
                </strong>{" "}
                Real founders are never emailed automatically. Test dispatches
                route strictly to your own inbox via Ethereal, SMTP, or
                sandbox.
              </span>
            </div>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1b4332]">
              Recipient Lock On
            </span>
          </div>
        </motion.div>

        {/* ===================================================================
            MAIN ASYMMETRIC SPLIT WORKSPACE
           =================================================================== */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Warm Paper Target & Grounding Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: LUXURY_EASE }}
            className="glassmorphic-stage space-y-5 rounded-3xl p-5 text-zinc-900 sm:p-6 lg:col-span-4"
          >
            {/* 01 // Founder Selector */}
            <div className="space-y-2.5 border-b border-[#ebe6dc] pb-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#c2410c]">
                  01 • Target Founder
                </span>
                {selectedFounder?.mxVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#1b4332]/20 bg-[#1b4332]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1b4332]">
                    <CheckCircle2 className="h-3 w-3 text-[#1b4332]" />
                    MX Verified
                  </span>
                )}
              </div>

              <select
                value={selectedFounderId}
                onChange={(e) => setSelectedFounderId(e.target.value)}
                className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3.5 py-2.5 text-xs font-semibold text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-2 focus:ring-[#1b4332]/10"
              >
                {founders.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.founderName} — {f.company} ({f.matchScore ?? 50}%)
                  </option>
                ))}
              </select>

              {selectedFounder && (
                <div className="rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-zinc-900">
                    <Building2 className="h-3.5 w-3.5 text-[#1b4332]" />
                    <span>{selectedFounder.company}</span>
                    <span className="text-zinc-400">•</span>
                    <span className="font-normal text-zinc-600">
                      {selectedFounder.city}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-zinc-500">
                    {selectedFounder.inferredEmail}
                  </p>
                </div>
              )}
            </div>

            {/* 02 // Grounded Commonalities */}
            <AnimatePresence mode="wait">
              {activeDraft && (
                <motion.div
                  key={activeDraft._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: LUXURY_EASE }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c2410c]">
                      <Sparkles className="h-3.5 w-3.5" />
                      02 • Grounded Overlap
                    </span>
                    <span className="rounded-full bg-[#1b4332] px-2.5 py-0.5 text-xs font-bold text-white">
                      {activeDraft.matchScore}% Match
                    </span>
                  </div>

                  {matchReasons.length > 0 ? (
                    <ul className="space-y-2">
                      {matchReasons.map((r, idx) => (
                        <li
                          key={r}
                          className="flex items-start gap-2.5 rounded-xl border border-[#e5e0d5] bg-[#fcfbf9] p-2.5 text-xs text-zinc-700"
                        >
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#1b4332]/10 text-[10px] font-bold text-[#1b4332]">
                            0{idx + 1}
                          </span>
                          <span className="leading-relaxed">{r}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-xl border border-[#e5e0d5] bg-[#fcfbf9] p-3 text-xs text-zinc-600">
                      Personalized around shared startup sector and builder
                      profile.
                    </p>
                  )}

                  {commonalities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {commonalities.map((c) => (
                        <span
                          key={c}
                          className="rounded-lg border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* 03 // Zero-Hallucination Footer */}
            <div className="flex items-center gap-2 border-t border-[#ebe6dc] pt-4 text-xs font-medium text-zinc-600">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
              <span>100% CV-grounded • Zero invented claims</span>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Crisp Editorial Email Composer */}
          <motion.form
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.14, ease: LUXURY_EASE }}
            onSubmit={handleSafeSend}
            className="editorial-card space-y-5 rounded-3xl p-5 sm:p-7 lg:col-span-8"
          >
            {/* Composer Toolbar: Spring Tone Pills + Copy + Regenerate */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe6dc] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-zinc-600">
                  Tone:
                </span>
                <div className="inline-flex rounded-xl border border-[#e5e0d5] bg-[#f7f4ee] p-1">
                  {TONES.map((t) => {
                    const isActive = tone === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={busy}
                        onClick={() => handleRegenerate(t)}
                        className={`relative rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors ${isActive
                            ? "text-white"
                            : "text-zinc-600 hover:text-zinc-900"
                          }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="activeTonePill"
                            transition={{
                              type: "spring",
                              stiffness: 380,
                              damping: 30,
                            }}
                            className="absolute inset-0 rounded-lg bg-[#1b4332] shadow-2xs"
                          />
                        )}
                        <span className="relative z-10">{t}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-400 hover:bg-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1b4332]" />
                      <span className="text-[#1b4332]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRegenerate(tone)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:border-[#1b4332] hover:bg-[#1b4332]/10 hover:text-[#1b4332] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#1b4332] ${busy ? "animate-spin" : ""
                      }`}
                  />
                  Regenerate
                </button>
              </div>
            </div>

            {/* Subject & Body Inputs */}
            <motion.div
              animate={{ opacity: busy ? 0.55 : 1 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3.5 py-2.5 text-sm font-semibold text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-2 focus:ring-[#1b4332]/10"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Email Body
                  </label>
                  <span className="text-xs text-zinc-500">
                    {wordCount} words • ~{readSeconds}s read
                  </span>
                </div>
                <textarea
                  rows={9}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-4 py-3 text-sm leading-relaxed text-zinc-800 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-2 focus:ring-[#1b4332]/10"
                />
              </div>
            </motion.div>

            {/* Warm Paper Safe Test-Send Dispatch Dock */}
            <div className="rounded-2xl border border-[#e5e0d5] bg-[#f7f4ee] p-4 text-zinc-900 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#1b4332]">
                  <Mail className="h-3.5 w-3.5 text-[#c2410c]" />
                  Your Email Address (Safe Test-Send Recipient)
                </label>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                  Delivers only to you
                </span>
              </div>

              <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="your-email@example.com"
                  className="flex-1 rounded-xl border border-[#ded8cc] bg-white px-3.5 py-2.5 text-xs text-zinc-900 placeholder-zinc-400 transition outline-none focus:border-[#1b4332] focus:ring-2 focus:ring-[#1b4332]/10"
                />

                <motion.button
                  type="button"
                  whileHover={{ scale: busy ? 1 : 1.015 }}
                  whileTap={{ scale: busy ? 1 : 0.98 }}
                  onClick={handleSave}
                  disabled={busy || !activeDraft}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#ded8cc] bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 transition hover:border-zinc-400 hover:bg-[#fcfbf9] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5 text-[#1b4332]" />
                  Save Draft
                </motion.button>

                <motion.button
                  type="submit"
                  whileHover={{ scale: sending || !activeDraft ? 1 : 1.015 }}
                  whileTap={{ scale: sending || !activeDraft ? 1 : 0.98 }}
                  disabled={sending || !activeDraft}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326] disabled:opacity-60"
                >
                  {sending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Sending Test...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      Send Test Email to Myself
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Animated Status / Error Alerts */}
            <AnimatePresence>
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}

              {statusMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1b4332]/25 bg-[#1b4332]/10 px-4 py-3 text-xs text-zinc-900"
                >
                  <span className="flex items-center gap-1.5 font-semibold text-[#1b4332]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1b4332]" />
                    {statusMsg}
                  </span>
                  {previewUrl && (
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1b4332] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#143326]"
                    >
                      Open Ethereal Email Preview
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.form>
        </div>
      </div>
    </div>
  );
}

export default function OutreachPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] px-4 py-8 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="h-80 animate-pulse rounded-3xl border border-[#e5e0d5] bg-white p-8" />
          </div>
        </div>
      }
    >
      <OutreachContent />
    </Suspense>
  );
}