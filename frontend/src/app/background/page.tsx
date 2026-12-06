"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Lenis from "lenis";
import {
  motion,
  AnimatePresence,
  frame,
  cancelFrame,
} from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  FileText,
  GraduationCap,
  Loader2,
  MapPin,
  Plus,
  ScanLine,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  getLatestProfile,
  parseProfileForm,
  runMatching,
  updateProfile,
} from "@/lib/api";
import { UserProfile } from "@/types";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md"];

const INDIAN_HUBS = [
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Pune",
  "Hyderabad",
  "Chennai",
];

const SAMPLE_CV_TEXT = `Aarav Sharma
aarav.sharma@example.com | Bengaluru

Education
B.Tech in Computer Science, IIT Bombay (2020 - 2024)

Experience
Software Engineering Intern, Razorpay (Payments & UPI Checkout)
Full-Stack Builder, Flipkart (Seller Dashboard)

Skills
TypeScript, Next.js, React, Node.js, Express, MongoDB, Socket.IO, Python, LLMs, AI Agents, GraphQL, Distributed Systems

Interests
AI Agents, Developer Tools, B2B SaaS, Fintech, Agentic Coding, Open Source`;

type EditableListField =
  | "education"
  | "pastCompanies"
  | "skills"
  | "interests"
  | "preferredCities";

type ExtendedProfile = UserProfile & {
  email?: string;
  targetRoles?: string[];
};

export default function AddBackgroundPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rawText, setRawText] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [targetRole, setTargetRole] = useState("Founding Engineer");
  const [preferredCities, setPreferredCities] = useState("Bengaluru, Mumbai");

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  // Load existing profile and hydrate form fields
  useEffect(() => {
    getLatestProfile()
      .then((res) => {
        if (!res.profile) return;
        const existing = res.profile as ExtendedProfile;
        setProfile(existing);
        if (existing.name) setName(existing.name);
        if (existing.email) setEmail(existing.email);
        if (existing.targetRoles?.length) {
          setTargetRole(existing.targetRoles.join(", "));
        }
        if (existing.preferredCities?.length) {
          setPreferredCities(existing.preferredCities.join(", "));
        }
      })
      .catch(() => { });
  }, []);

  const validateAndSetFile = (file: File | null) => {
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );
    if (!hasValidExt) {
      setError("Please upload a PDF, TXT, or Markdown (.md) resume.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Resume exceeds the 5MB limit. Please upload a smaller file.");
      return;
    }
    setError(null);
    setCvFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0] || null;
    validateAndSetFile(droppedFile);
  };

  const toggleHubChip = (hub: string) => {
    const current = preferredCities
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const exists = current.some((c) => c.toLowerCase() === hub.toLowerCase());
    const next = exists
      ? current.filter((c) => c.toLowerCase() !== hub.toLowerCase())
      : [...current, hub];
    setPreferredCities(next.join(", "));
  };

  const handleLoadSample = () => {
    setError(null);
    setName("Aarav Sharma");
    setEmail("aarav.sharma@example.com");
    setRawText(SAMPLE_CV_TEXT);
    setTargetRole("Founding Engineer");
    setPreferredCities("Bengaluru, Mumbai");
    setCvFile(null);
  };

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!cvFile && !rawText.trim() && !name.trim()) {
      setError(
        "Upload a CV file or paste your background / load the sample CV."
      );
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      if (cvFile) formData.append("cv", cvFile);
      if (name.trim()) formData.append("name", name.trim());
      if (email.trim()) formData.append("email", email.trim());
      if (rawText.trim()) formData.append("rawText", rawText.trim());
      if (targetRole.trim()) formData.append("targetRoles", targetRole.trim());
      if (preferredCities.trim()) {
        formData.append("preferredCities", preferredCities.trim());
      }

      const res = await parseProfileForm(formData);
      setProfile(res.profile);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to extract background"
      );
    } finally {
      setLoading(false);
    }
  };

  // Optimistic list updates with rollback on error
  const updateListField = async (
    field: EditableListField,
    nextItems: string[]
  ) => {
    if (!profile) return;
    const previousProfile = profile;
    setProfile({ ...profile, [field]: nextItems });

    try {
      const res = await updateProfile(profile._id, { [field]: nextItems });
      setProfile(res.profile);
    } catch {
      setProfile(previousProfile);
      setError("Could not save tag update. Please try again.");
    }
  };

  const removeFact = (field: EditableListField, value: string) => {
    if (!profile) return;
    updateListField(
      field,
      profile[field].filter((item) => item !== value)
    );
  };

  const addFact = (field: EditableListField, value: string) => {
    if (!profile) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    if (profile[field].some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      return;
    }
    updateListField(field, [...profile[field], trimmed]);
  };

  const handleFindPeople = async () => {
    if (!profile) return;
    setError(null);
    setMatching(true);
    try {
      await runMatching(profile._id);
      router.push("/people");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rank founders");
    } finally {
      setMatching(false);
    }
  };

  // Real signal completeness derived strictly from extracted profile fields
  const populatedSections = profile
    ? [
      profile.education.length > 0,
      profile.pastCompanies.length > 0,
      profile.skills.length > 0,
      profile.interests.length > 0,
      profile.preferredCities.length > 0,
    ].filter(Boolean).length
    : 0;
  const readinessPct = populatedSections * 20;

  return (
    <div className="bg-architect-grid min-h-screen w-full bg-[#faf8f5] pb-14 text-zinc-900">
      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-8 sm:pt-10">
        {/* Editorial Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: LUXURY_EASE }}
          className="flex flex-col justify-between gap-4 border-b border-[#e5e0d5] pb-6 lg:flex-row lg:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e5e0d5] bg-white px-3.5 py-1 text-xs font-semibold text-[#1b4332] shadow-2xs">
              <Cpu className="h-3.5 w-3.5 text-[#c2410c]" />
              Letterbox • Step 1: Your Resume Dossier
            </div>
            <h1 className="font-serif-display mt-3 text-4xl leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl">
              Build your{" "}
              <span className="italic text-[#1b4332]">founder-matching</span>{" "}
              dossier.
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-600 sm:text-sm">
              Drop a PDF/TXT resume or paste your background. We pick out only
              your real education, past companies, and skills so every note
              stays grounded and personal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 rounded-xl border border-[#ded8cc] bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-2xs transition hover:border-zinc-400 hover:bg-[#f7f4ee]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#c2410c]" />
              Load Sample Builder CV
            </motion.button>
          </div>
        </motion.div>

        {/* Main Asymmetric Studio Grid: Warm Paper Input + Editorial Dossier Sheet */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Precision Input Studio */}
          <motion.form
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: LUXURY_EASE }}
            onSubmit={handleExtract}
            className="editorial-card space-y-5 rounded-3xl p-5 sm:p-7 lg:col-span-6"
          >
            <div className="flex items-center justify-between border-b border-[#ebe6dc] pb-3.5">
              <div>
                <span className="text-xs font-semibold text-[#c2410c]">
                  Part 1 • Resume Source
                </span>
                <h2 className="mt-0.5 text-base font-bold text-zinc-900">
                  Upload CV or paste raw background
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1b4332]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1b4332]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Private &amp; Local
              </span>
            </div>

            {/* Precision Specimen Dropzone with Registration Corners */}
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-all duration-200 ${isDragging
                  ? "scale-[1.01] border-[#1b4332] bg-[#1b4332]/5"
                  : cvFile
                    ? "border-[#1b4332]/60 bg-[#1b4332]/5"
                    : "border-[#ded8cc] bg-[#fcfbf9] hover:border-[#1b4332]/50 hover:bg-[#f7f4ee]"
                }`}
            >
              {/* Corner Registration Marks */}
              <span className="pointer-events-none absolute top-2.5 left-2.5 h-2.5 w-2.5 border-t-2 border-l-2 border-zinc-400/60" />
              <span className="pointer-events-none absolute top-2.5 right-2.5 h-2.5 w-2.5 border-t-2 border-r-2 border-zinc-400/60" />
              <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b-2 border-l-2 border-zinc-400/60" />
              <span className="pointer-events-none absolute right-2.5 bottom-2.5 h-2.5 w-2.5 border-r-2 border-b-2 border-zinc-400/60" />

              {/* Animated Scan Line */}
              {(loading || isDragging) && (
                <motion.div
                  aria-hidden="true"
                  animate={{ y: [-44, 44, -44] }}
                  transition={{
                    duration: 1.7,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="pointer-events-none absolute inset-x-4 h-[2px] bg-gradient-to-r from-transparent via-[#1b4332] to-transparent shadow-[0_0_10px_rgba(27,67,50,0.5)]"
                />
              )}

              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${cvFile
                    ? "bg-[#1b4332] text-white"
                    : "bg-[#f3efe8] text-[#1b4332] group-hover:bg-[#1b4332] group-hover:text-white"
                  }`}
              >
                <FileText className="h-5 w-5" />
              </div>

              <div className="mt-3 text-xs font-bold text-zinc-900 sm:text-sm">
                {cvFile ? (
                  <span className="inline-flex flex-wrap items-center justify-center gap-2">
                    <span className="text-[#1b4332]">{cvFile.name}</span>
                    <span className="rounded bg-[#1b4332]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1b4332]">
                      {Math.max(1, Math.round(cvFile.size / 1024))} KB
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setCvFile(null);
                      }}
                      className="rounded-full bg-zinc-200/80 p-1 text-zinc-700 hover:bg-red-100 hover:text-red-700"
                      title="Remove selected file"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ) : (
                  "Drop PDF, TXT, or Markdown resume here"
                )}
              </div>
              <span className="mt-1 text-[11px] text-zinc-500">
                Click to browse • Max 5MB • Stays private on your account
              </span>
              <input
                type="file"
                accept=".pdf,.txt,.md"
                className="hidden"
                onChange={(e) =>
                  validateAndSetFile(e.target.files?.[0] || null)
                }
              />
            </label>

            {/* Paste Raw Resume Text */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-700">
                  Or Paste Resume Text
                </label>
                <span className="text-[11px] text-zinc-400">
                  {rawText.length} chars
                </span>
              </div>
              <textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste your Education, Experience, Skills, and Interests..."
                className="mt-1.5 w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-2 focus:ring-[#1b4332]/10"
              />
            </div>

            {/* Candidate Identity & Targeting Parameters */}
            <div className="space-y-3.5 border-t border-[#ebe6dc] pt-4">
              <span className="block text-xs font-semibold text-[#c2410c]">
                Part 2 • Candidate &amp; City Preferences
              </span>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Auto-detected from CV"
                    className="mt-1 w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-2 text-xs text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Your Email (Safe Test-Send)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-2 text-xs text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Target Role
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="Founding Engineer"
                    className="mt-1 w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-2 text-xs text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Preferred Startup Hubs
                  </label>
                  <input
                    type="text"
                    value={preferredCities}
                    onChange={(e) => setPreferredCities(e.target.value)}
                    placeholder="Bengaluru, Mumbai"
                    className="mt-1 w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-2 text-xs text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white"
                  />
                </div>
              </div>

              {/* Interactive Hub Quick-Toggle Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="mr-1 text-[11px] font-semibold text-zinc-500">
                  Quick Hubs:
                </span>
                {INDIAN_HUBS.map((hub) => {
                  const selected = preferredCities
                    .toLowerCase()
                    .includes(hub.toLowerCase());
                  return (
                    <button
                      key={hub}
                      type="button"
                      onClick={() => toggleHubChip(hub)}
                      className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold transition ${selected
                          ? "border-[#1b4332] bg-[#1b4332] text-white"
                          : "border-[#e5e0d5] bg-[#f7f4ee] text-zinc-700 hover:border-zinc-400 hover:bg-white"
                        }`}
                    >
                      {selected ? `✓ ${hub}` : `+ ${hub}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.985 }}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-5 py-3 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326] disabled:opacity-60 sm:text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scanning &amp; Structuring Dossier...
                </>
              ) : (
                <>
                  Extract &amp; Verify Background
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </motion.button>
          </motion.form>

          {/* RIGHT COLUMN: Warm Paper Candidate Dossier Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: LUXURY_EASE }}
            className="glassmorphic-stage flex flex-col justify-between rounded-3xl p-5 text-zinc-900 sm:p-7 lg:col-span-6"
          >
            <AnimatePresence mode="wait">
              {profile ? (
                <motion.div
                  key={profile._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4, ease: LUXURY_EASE }}
                  className="space-y-4"
                >
                  {/* Dossier Header + Live Readiness Bar */}
                  <div className="border-b border-[#ebe6dc] pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1b4332]/10 px-3 py-1 text-xs font-semibold text-[#1b4332]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified Candidate Dossier
                      </span>
                      {profile.fileName && (
                        <span className="rounded-lg border border-[#e5e0d5] bg-[#f7f4ee] px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                          {profile.fileName}
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif-display mt-2.5 text-3xl text-zinc-900">
                      {profile.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-600">
                      {profile.headline}
                    </p>

                    {/* Signal Readiness Meter */}
                    <div className="mt-3.5 rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-600">
                          Matching Signal Coverage
                        </span>
                        <span className="font-bold text-[#1b4332]">
                          {readinessPct}% ({populatedSections}/5 Sections)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${readinessPct}%` }}
                          transition={{ duration: 0.6, ease: LUXURY_EASE }}
                          className="h-full rounded-full bg-[#1b4332]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5 Structured Editable Fact Groups */}
                  <div className="space-y-3">
                    <EditorialFactGroup
                      index="01"
                      icon={
                        <GraduationCap className="h-3.5 w-3.5 text-[#1b4332]" />
                      }
                      label="Education & Pedigree"
                      pillClass="border-[#1b4332]/20 bg-[#1b4332]/10 text-[#1b4332]"
                      items={profile.education}
                      placeholder="Add college..."
                      onAdd={(v) => addFact("education", v)}
                      onRemove={(v) => removeFact("education", v)}
                    />

                    <EditorialFactGroup
                      index="02"
                      icon={<Briefcase className="h-3.5 w-3.5 text-[#c2410c]" />}
                      label="Past Companies"
                      pillClass="border-amber-300/80 bg-amber-50 text-amber-950"
                      items={profile.pastCompanies}
                      placeholder="Add company..."
                      onAdd={(v) => addFact("pastCompanies", v)}
                      onRemove={(v) => removeFact("pastCompanies", v)}
                    />

                    <EditorialFactGroup
                      index="03"
                      icon={<Code2 className="h-3.5 w-3.5 text-[#1b4332]" />}
                      label="Technical Stack"
                      pillClass="border-[#ded8cc] bg-[#f7f4ee] text-zinc-800"
                      items={profile.skills}
                      placeholder="Add skill..."
                      onAdd={(v) => addFact("skills", v)}
                      onRemove={(v) => removeFact("skills", v)}
                    />

                    <EditorialFactGroup
                      index="04"
                      icon={<Compass className="h-3.5 w-3.5 text-[#c2410c]" />}
                      label="Domain Interests"
                      pillClass="border-[#ded8cc] bg-white text-zinc-800"
                      items={profile.interests}
                      placeholder="Add interest..."
                      onAdd={(v) => addFact("interests", v)}
                      onRemove={(v) => removeFact("interests", v)}
                    />

                    <EditorialFactGroup
                      index="05"
                      icon={<MapPin className="h-3.5 w-3.5 text-[#c2410c]" />}
                      label="Preferred Startup Hubs"
                      pillClass="border-[#e5e0d5] bg-[#f3efe8] text-zinc-800"
                      items={profile.preferredCities}
                      placeholder="Add city..."
                      onAdd={(v) => addFact("preferredCities", v)}
                      onRemove={(v) => removeFact("preferredCities", v)}
                    />
                  </div>
                </motion.div>
              ) : (
                /* Interactive Blueprint State Before Extraction */
                <motion.div
                  key="empty-blueprint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-5 py-2"
                >
                  <div className="flex items-center justify-between border-b border-[#ebe6dc] pb-4">
                    <div className="flex items-center gap-2">
                      <ScanLine className="h-4 w-4 text-[#1b4332]" />
                      <span className="text-xs font-bold text-zinc-800">
                        Dossier Output Blueprint
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e0d5] bg-[#f7f4ee] px-3 py-0.5 text-[11px] font-semibold text-zinc-600">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#c2410c]" />
                      Awaiting Resume
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-600">
                    Once you extract your resume, this dossier locks in your
                    verifiable commonalities to rank 24+ Indian startup founders
                    and ground every note in real facts.
                  </p>

                  {/* Wireframe Preview of the 5 Dossier Slots */}
                  <div className="space-y-2.5">
                    {[
                      {
                        num: "01",
                        title: "Education & Alma Mater",
                        hint: "e.g., IIT Bombay, BITS Pilani, IIIT-H",
                      },
                      {
                        num: "02",
                        title: "Past Startup & Tech Employers",
                        hint: "e.g., Razorpay, Flipkart, Postman",
                      },
                      {
                        num: "03",
                        title: "Core Engineering & AI Stack",
                        hint: "e.g., TypeScript, Next.js, Node.js, LLMs",
                      },
                      {
                        num: "04",
                        title: "Sector & Builder Interests",
                        hint: "e.g., DevTools, Fintech, AI Agents",
                      },
                      {
                        num: "05",
                        title: "Target Indian Startup Hubs",
                        hint: "e.g., Bengaluru, Mumbai, Delhi NCR",
                      },
                    ].map((slot) => (
                      <div
                        key={slot.num}
                        className="flex items-center justify-between rounded-2xl border border-dashed border-[#ded8cc] bg-[#fcfbf9] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-[#c2410c]">
                            {slot.num}
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-zinc-800">
                              {slot.title}
                            </div>
                            <div className="text-[11px] text-zinc-500">
                              {slot.hint}
                            </div>
                          </div>
                        </div>
                        <span className="rounded-md bg-[#f3efe8] px-2 py-0.5 text-[10px] font-semibold text-zinc-500">
                          Pending
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-[#e5e0d5] bg-[#f7f4ee] p-4">
                    <div className="text-xs font-bold text-zinc-900">
                      Want to try the resume reader right away?
                    </div>
                    <p className="mt-1 text-xs text-zinc-600">
                      Load a sample IIT Bombay + Razorpay builder resume into
                      the form on the left with one click.
                    </p>
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#143326]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Fill Sample CV Now
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Primary Next-Step CTA Footer */}
            <div className="mt-6 border-t border-[#ebe6dc] pt-4">
              <motion.button
                type="button"
                disabled={!profile || matching}
                whileHover={{ scale: !profile || matching ? 1 : 1.01 }}
                whileTap={{ scale: !profile || matching ? 1 : 0.985 }}
                onClick={handleFindPeople}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-5 py-3 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none sm:text-sm"
              >
                {matching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Ranking Indian Startup Founders...
                  </>
                ) : (
                  <>
                    Find &amp; Rank the Right Founders
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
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

function EditorialFactGroup({
  index,
  icon,
  label,
  pillClass,
  items,
  placeholder,
  onAdd,
  onRemove,
}: {
  index: string;
  icon: React.ReactNode;
  label: string;
  pillClass: string;
  items: string[];
  placeholder: string;
  onAdd: (val: string) => void;
  onRemove: (val: string) => void;
}) {
  const [draft, setDraft] = useState("");

  const handleAdd = () => {
    if (!draft.trim()) return;
    onAdd(draft);
    setDraft("");
  };

  return (
    <div className="rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#c2410c]">{index}</span>
          {icon}
          <span className="text-xs font-bold text-zinc-900">{label}</span>
        </div>

        <div className="flex items-center gap-1">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder={placeholder}
            className="w-28 rounded-lg border border-[#ded8cc] bg-white px-2.5 py-1 text-xs text-zinc-900 placeholder-zinc-400 transition outline-none focus:border-[#1b4332]"
          />
          <button
            type="button"
            onClick={handleAdd}
            className="rounded-lg border border-[#ded8cc] bg-[#f7f4ee] p-1 text-zinc-700 transition hover:border-[#1b4332] hover:bg-[#1b4332] hover:text-white"
            title={`Add to ${label}`}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <motion.div layout className="mt-2.5 flex flex-wrap gap-1.5">
        <AnimatePresence mode="popLayout">
          {items.length > 0 ? (
            items.map((item) => (
              <motion.span
                layout
                key={item}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 28,
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${pillClass}`}
              >
                {item}
                <button
                  type="button"
                  onClick={() => onRemove(item)}
                  className="opacity-65 transition hover:text-red-700 hover:opacity-100"
                  title={`Remove ${item}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.span>
            ))
          ) : (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs italic text-zinc-400"
            >
              None detected — add manually above
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}