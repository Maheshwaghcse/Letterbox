"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Lenis from "lenis";
import {
  motion,
  AnimatePresence,
  MotionValue,
  frame,
  cancelFrame,
  useInView,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  FileText,
  Mail,
  CheckCircle2,
  Users,
  ShieldCheck,
  MapPin,
  Send,
  Lock,
  BookOpen,
  Building2,
  BookmarkCheck,
} from "lucide-react";
import { getFounders } from "@/lib/api";
import { StartupFounder } from "@/types";
import SpotlightCard from "@/components/SpotlightCard";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const ECOSYSTEM_ITEMS = [
  "IIT Bombay",
  "Sarvam AI",
  "Razorpay",
  "IIT Delhi",
  "Postman",
  "BITS Pilani",
  "Zerodha",
  "CRED",
  "IISc Bengaluru",
  "BrowserStack",
];

const WORKFLOW_STEPS = [
  {
    id: 1 as const,
    stepLabel: "Step 1",
    shortTitle: "Resume",
    title: "Share your resume",
  },
  {
    id: 2 as const,
    stepLabel: "Step 2",
    shortTitle: "Founders",
    title: "Find shared connections",
  },
  {
    id: 3 as const,
    stepLabel: "Step 3",
    shortTitle: "Write",
    title: "Review & send your note",
  },
];

const FAQS = [
  {
    id: "01",
    tag: "The Directory",
    q: "Where do the startup founders in Letterbox come from?",
    a: "We maintain a hand-checked directory of 100+ active Indian startups and their founders across Bengaluru, Mumbai, Delhi NCR, and Chennai—covering software, finance, consumer brands, and clean energy.",
    proofLabel: "Hand-Checked Directory",
    proofCode: "100+ Founders • 6 Industries • 4 Major Indian Cities",
  },
  {
    id: "02",
    tag: "Email Checks",
    q: "How do you make sure a founder's work email actually works?",
    a: "We check standard company email formats against each company's live mail server before you send a note, so your message doesn't bounce—and it never costs you anything extra.",
    proofLabel: "Free Delivery Check",
    proofCode: "Active company mail server confirmed • Free to use",
  },
  {
    id: "03",
    tag: "Your Control",
    q: "Will Letterbox ever send an email without asking me?",
    a: "Never. Nothing goes out on its own. You read and edit every word first, and Test Mode lets you send a copy straight to your own inbox so you can see how it looks before reaching out.",
    proofLabel: "You Approve Every Note",
    proofCode: "Test Mode sends a preview straight to your own inbox",
  },
  {
    id: "04",
    tag: "Privacy & Setup",
    q: "Do I need any paid subscriptions or extra accounts to use this?",
    a: "No. Everything runs right out of the box with no extra accounts or paid add-ons required. Your resume stays private while we highlight the real things you have in common with each founder.",
    proofLabel: "Ready Out of the Box",
    proofCode: "No extra accounts • Your resume stays private",
  },
];

const FALLBACK_FOUNDERS: StartupFounder[] = [
  {
    _id: "1",
    founderName: "Vivek Raghavan",
    role: "Co-founder",
    company: "Sarvam AI",
    city: "Bengaluru",
    sector: "AI",
    matchScore: 94,
    mxVerified: true,
    commonalities: ["IIT Delhi", "AI Infrastructure"],
    bio: "Building Indian-language software and foundational models.",
    education: ["IIT Delhi"],
  } as StartupFounder,
  {
    _id: "2",
    founderName: "Harshil Mathur",
    role: "CEO & Co-founder",
    company: "Razorpay",
    city: "Bengaluru",
    sector: "Fintech",
    matchScore: 89,
    mxVerified: true,
    commonalities: ["IIT Roorkee", "Payments Scale"],
    bio: "Helping Indian businesses accept payments and manage banking.",
    education: ["IIT Roorkee"],
  } as StartupFounder,
  {
    _id: "3",
    founderName: "Abhinav Asthana",
    role: "CEO & Co-founder",
    company: "Postman",
    city: "Bengaluru",
    sector: "DevTools",
    matchScore: 86,
    mxVerified: true,
    commonalities: ["BITS Pilani", "Developer APIs"],
    bio: "Building tools used by millions of software teams worldwide.",
    education: ["BITS Pilani"],
  } as StartupFounder,
  {
    _id: "4",
    founderName: "Nithin Kamath",
    role: "Founder & CEO",
    company: "Zerodha",
    city: "Bengaluru",
    sector: "Fintech",
    matchScore: 82,
    mxVerified: true,
    commonalities: ["Bengaluru Hub", "Bootstrapped"],
    bio: "Grew India's largest retail investing platform from Bengaluru.",
    education: ["Bangalore Institute of Technology"],
  } as StartupFounder,
];

export default function HomePage() {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [heroTab, setHeroTab] = useState<"matches" | "dns" | "tracker">(
    "matches"
  );
  const [topFounders, setTopFounders] = useState<StartupFounder[]>([]);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [hoveredHub, setHoveredHub] = useState<string>("Bengaluru");

  // Smooth scrolling
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.1,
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

  // Hero scroll motion
  const heroContainerRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroContainerRef,
    offset: ["start start", "end start"],
  });
  const smoothHeroProgress = useSpring(heroProgress, {
    stiffness: 160,
    damping: 28,
    mass: 0.4,
  });

  const heroTextY = useTransform(smoothHeroProgress, [0, 0.7], [0, 50]);
  const heroTextScale = useTransform(smoothHeroProgress, [0, 0.7], [1, 0.96]);
  const heroTextOpacity = useTransform(smoothHeroProgress, [0, 0.6], [1, 0.2]);

  const stageY = useTransform(smoothHeroProgress, [0, 0.65], [14, -20]);
  const stageScale = useTransform(smoothHeroProgress, [0, 0.6], [0.98, 1]);

  // Step-by-step walkthrough scroll
  const workflowRef = useRef<HTMLElement>(null);
  const { scrollYProgress: workflowProgress } = useScroll({
    target: workflowRef,
    offset: ["start start", "end end"],
  });
  const smoothWorkflow = useSpring(workflowProgress, {
    stiffness: 145,
    damping: 26,
    mass: 0.35,
  });

  const slice1Progress = useTransform(smoothWorkflow, [0.02, 0.28], [0, 1]);
  const slice2Progress = useTransform(smoothWorkflow, [0.37, 0.62], [0, 1]);
  const slice3Progress = useTransform(smoothWorkflow, [0.69, 0.94], [0, 1]);

  const card1Opacity = useTransform(smoothWorkflow, [0, 0.3, 0.37], [1, 1, 0]);
  const card1Y = useTransform(smoothWorkflow, [0, 0.3, 0.37], [0, 0, -20]);
  const card1Scale = useTransform(
    smoothWorkflow,
    [0, 0.3, 0.37],
    [1, 1, 0.97]
  );

  const card2Opacity = useTransform(
    smoothWorkflow,
    [0.31, 0.37, 0.63, 0.69],
    [0, 1, 1, 0]
  );
  const card2Y = useTransform(
    smoothWorkflow,
    [0.31, 0.37, 0.63, 0.69],
    [20, 0, 0, -20]
  );
  const card2Scale = useTransform(
    smoothWorkflow,
    [0.31, 0.37, 0.63, 0.69],
    [0.97, 1, 1, 0.97]
  );

  const card3Opacity = useTransform(smoothWorkflow, [0.63, 0.69, 1], [0, 1, 1]);
  const card3Y = useTransform(smoothWorkflow, [0.63, 0.69, 1], [20, 0, 0]);
  const card3Scale = useTransform(
    smoothWorkflow,
    [0.63, 0.69, 1],
    [0.97, 1, 1]
  );

  useMotionValueEvent(smoothWorkflow, "change", (latest) => {
    const next: 1 | 2 | 3 = latest < 0.34 ? 1 : latest < 0.66 ? 2 : 3;
    setActiveStep((prev) => (prev === next ? prev : next));
  });

  const handleJumpToStep = (stepId: 1 | 2 | 3) => {
    setActiveStep(stepId);
    const el = workflowRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const sectionTop = rect.top + window.scrollY;
    const scrollableDistance = Math.max(0, el.offsetHeight - window.innerHeight);
    const targetRatio = stepId === 1 ? 0.25 : stepId === 2 ? 0.58 : 0.91;

    window.scrollTo({
      top: sectionTop + scrollableDistance * targetRatio,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    getFounders()
      .then((res) => setTopFounders(res.founders.slice(0, 6)))
      .catch(() => { });
  }, []);

  const displayFounders =
    topFounders.length > 0 ? topFounders : FALLBACK_FOUNDERS;

  return (
    <div className="w-full overflow-x-clip bg-[#faf8f5] text-zinc-900">
      {/* =====================================================================
          HERO: Warm Paper Editorial Cover & Desk Preview
         ===================================================================== */}
      <section
        ref={heroContainerRef}
        className="editorial-hero-bg bg-architect-grid relative -mt-16 flex min-h-screen w-full flex-col justify-center px-4 pt-24 pb-12 sm:px-8 sm:pt-28 sm:pb-16"
      >
        <div className="mx-auto w-full max-w-7xl">
          <motion.div
            style={{
              y: heroTextY,
              scale: heroTextScale,
              opacity: heroTextOpacity,
            }}
            className="mx-auto max-w-4xl text-center will-change-transform"
          >
            {/* Editorial Eyebrow */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: LUXURY_EASE }}
              className="inline-flex items-center gap-2 rounded-full border border-[#e5e0d5] bg-white px-4 py-1.5 text-xs font-medium text-zinc-700 shadow-xs"
            >
              <span className="h-2 w-2 rounded-full bg-[#1b4332]" />
              <span>Direct introductions to Indian startup founders</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08, ease: LUXURY_EASE }}
              className="font-serif-display mx-auto mt-5 max-w-4xl text-4xl leading-[1.08] tracking-tight text-zinc-900 sm:text-7xl"
            >
              Turn your resume into a{" "}
              <span className="italic text-[#1b4332]">warm introduction</span>{" "}
              to Indian founders.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.18, ease: LUXURY_EASE }}
              className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-lg"
            >
              Letterbox reads your resume, finds founders who share your
              college, past companies, or skills, and helps you write a
              thoughtful, personal note that actually gets read.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.28, ease: LUXURY_EASE }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link
                  href="/background"
                  className="group inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-6 py-3 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326] sm:text-sm"
                >
                  Upload Your Resume
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link
                  href="/people"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#ded8cc] bg-white px-5 py-3 text-xs font-semibold text-zinc-800 transition hover:border-zinc-400 hover:bg-[#f7f4ee] sm:text-sm"
                >
                  <Users className="h-4 w-4 text-[#1b4332]" />
                  Browse 100+ Founders
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Clean Editorial Desk Preview Card */}
          <motion.div
            style={{
              y: stageY,
              scale: stageScale,
            }}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.34, ease: LUXURY_EASE }}
            className="mx-auto mt-10 max-w-5xl rounded-3xl border border-[#e5e0d5] bg-white p-4 shadow-[0_24px_60px_-20px_rgba(24,24,27,0.1)] will-change-transform sm:mt-12 sm:p-6"
          >
            {/* Desk Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee9df] pb-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                <BookOpen className="h-4 w-4 text-[#1b4332]" />
                <span>Sample Candidate Desk — Aarav Sharma (IIT Bombay)</span>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[#e5e0d5] bg-[#f7f4ee] p-1">
                {(
                  [
                    { id: "matches", label: "Best Matches" },
                    { id: "dns", label: "Verified Emails" },
                    { id: "tracker", label: "Sent Notes" },
                  ] as const
                ).map((tab) => {
                  const active = heroTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setHeroTab(tab.id)}
                      className={`relative rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${active
                          ? "text-white"
                          : "text-zinc-600 hover:text-zinc-900"
                        }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="heroPreviewTab"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-lg bg-[#1b4332]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desk Body */}
            <div className="pt-4">
              <AnimatePresence mode="wait">
                {heroTab === "matches" && (
                  <motion.div
                    key="hero-matches"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: LUXURY_EASE }}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    {displayFounders.slice(0, 4).map((f, idx) => (
                      <div
                        key={f._id}
                        onClick={() => router.push(`/people/${f._id}`)}
                        className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#ebe6dc] bg-[#fcfbf9] p-3.5 transition hover:border-[#1b4332]/50 hover:bg-[#f6f4ef]"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-zinc-900 sm:text-sm">
                              {f.founderName}
                            </span>
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1b4332]" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-zinc-500">
                            {f.role} at{" "}
                            <span className="font-semibold text-zinc-800">
                              {f.company}
                            </span>{" "}
                            • {f.city}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#1b4332]/20 bg-[#1b4332]/10 px-2.5 py-0.5 text-xs font-semibold text-[#1b4332]">
                          {f.matchScore ?? 90 - idx * 3}% fit
                        </span>
                      </div>
                    ))}
                  </motion.div>
                )}

                {heroTab === "dns" && (
                  <motion.div
                    key="hero-dns"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: LUXURY_EASE }}
                    className="space-y-2.5 rounded-2xl border border-[#ebe6dc] bg-[#fcfbf9] p-4 text-xs text-zinc-700 sm:text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebe6dc] pb-2">
                      <span className="font-semibold text-zinc-900">
                        Sarvam AI • Company Inbox Check
                      </span>
                      <span className="rounded-full bg-[#1b4332]/10 px-2.5 py-0.5 text-xs font-semibold text-[#1b4332]">
                        Active Work Email • Free
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-zinc-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1b4332]" />
                      <span>
                        Found valid founder address:{" "}
                        <strong className="text-zinc-900">
                          vivek@sarvam.ai
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-zinc-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1b4332]" />
                      <span>
                        Confirmed active Google Workspace mail server for
                        sarvam.ai
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[#c2410c]">
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span>
                        Safe Preview Mode is on — test emails go to your own
                        inbox first
                      </span>
                    </div>
                  </motion.div>
                )}

                {heroTab === "tracker" && (
                  <motion.div
                    key="hero-tracker"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: LUXURY_EASE }}
                    className="grid gap-3 sm:grid-cols-3"
                  >
                    {[
                      {
                        label: "From Your Resume",
                        value: "IIT Bombay • Razorpay",
                        badge: "Saved",
                      },
                      {
                        label: "Personal Notes",
                        value: "6 Custom Letters Ready",
                        badge: "Drafted",
                      },
                      {
                        label: "Test Preview",
                        value: "Delivered to Your Inbox",
                        badge: "Verified",
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-[#ebe6dc] bg-[#fcfbf9] p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-zinc-500">
                            {stat.label}
                          </span>
                          <span className="rounded-full bg-[#1b4332]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1b4332]">
                            {stat.badge}
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-bold text-zinc-900">
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
          SUBTLE EDITORIAL MARQUEE
         ===================================================================== */}
      <section className="w-full border-y border-[#e5e0d5] bg-[#f3efe8] py-6 text-center sm:py-7">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <p className="text-xs font-medium tracking-wide text-zinc-500">
            Founders &amp; alumni communities across India
          </p>
          <div className="marquee-mask mt-3.5 overflow-hidden py-1">
            <div className="animate-marquee flex items-center gap-10 sm:gap-14">
              {[...ECOSYSTEM_ITEMS, ...ECOSYSTEM_ITEMS].map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex shrink-0 items-center gap-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:text-[#1b4332]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c2410c]" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          STEP-BY-STEP WALKTHROUGH
         ===================================================================== */}
      <section
        ref={workflowRef}
        className="relative h-[300vh] w-full bg-[#faf8f5] px-3 sm:h-[320vh] sm:px-8"
      >
        <div className="sticky top-14 mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-6xl flex-col justify-center py-3 sm:top-16 sm:min-h-[calc(100vh-4rem)] sm:py-6">
          <div className="glassmorphic-stage relative mx-auto w-full max-w-5xl rounded-3xl p-4 sm:rounded-[2rem] sm:p-8">
            {/* Header + 3 Step Tabs */}
            <div className="flex flex-col justify-between gap-3 border-b border-[#ebe6dc] pb-4 sm:flex-row sm:items-center sm:pb-5">
              <div>
                <span className="text-xs font-semibold tracking-wide text-[#c2410c]">
                  How Letterbox Works
                </span>
                <h2 className="font-serif-display mt-0.5 text-2xl tracking-tight text-zinc-900 sm:text-3xl">
                  From your resume to a founder&apos;s inbox
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#e5e0d5] bg-[#f7f4ee] p-1 sm:flex sm:gap-2 sm:p-1.5">
                {WORKFLOW_STEPS.map((step) => {
                  const isActive = activeStep === step.id;
                  const pillProgress =
                    step.id === 1
                      ? slice1Progress
                      : step.id === 2
                        ? slice2Progress
                        : slice3Progress;

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleJumpToStep(step.id)}
                      className={`relative overflow-hidden rounded-xl px-2.5 py-1.5 text-left transition-colors sm:px-3.5 sm:py-2 ${isActive
                          ? "bg-white text-zinc-900 shadow-xs"
                          : "text-zinc-500 hover:bg-white/60 hover:text-zinc-900"
                        }`}
                    >
                      <div className="relative z-10 flex items-center gap-1.5 text-[11px] font-bold sm:text-xs">
                        <span className="text-[#1b4332]">{step.stepLabel}</span>
                        <span className="truncate sm:hidden">
                          {step.shortTitle}
                        </span>
                        <span className="hidden sm:inline">{step.title}</span>
                      </div>

                      <div className="relative z-10 mt-1.5 h-1 w-full overflow-hidden rounded-full bg-zinc-200">
                        <motion.div
                          style={{ scaleX: pillProgress, originX: 0 }}
                          className="h-full w-full rounded-full bg-[#1b4332]"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Layered Step Cards */}
            <div className="relative mt-5 grid sm:mt-6">
              <motion.div
                style={{
                  opacity: card1Opacity,
                  y: card1Y,
                  scale: card1Scale,
                }}
                className={`col-start-1 row-start-1 will-change-transform ${activeStep === 1 ? "pointer-events-auto" : "pointer-events-none"
                  }`}
              >
                <StepOneSnapshot progress={slice1Progress} />
              </motion.div>

              <motion.div
                style={{
                  opacity: card2Opacity,
                  y: card2Y,
                  scale: card2Scale,
                }}
                className={`col-start-1 row-start-1 will-change-transform ${activeStep === 2 ? "pointer-events-auto" : "pointer-events-none"
                  }`}
              >
                <StepTwoSnapshot
                  progress={slice2Progress}
                  founders={displayFounders}
                  onSelectFounder={(id) => router.push(`/people/${id}`)}
                />
              </motion.div>

              <motion.div
                style={{
                  opacity: card3Opacity,
                  y: card3Y,
                  scale: card3Scale,
                }}
                className={`col-start-1 row-start-1 will-change-transform ${activeStep === 3 ? "pointer-events-auto" : "pointer-events-none"
                  }`}
              >
                <StepThreeSnapshot
                  progress={slice3Progress}
                  leadFounder={displayFounders[0]}
                />
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          INDIA STARTUP CITIES + THREE CORE PROMISES
         ===================================================================== */}
      <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-12 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="editorial-card grid items-center gap-8 rounded-3xl px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-12"
        >
          <div className="flex flex-col items-center lg:col-span-5">
            <IndiaHubConstellation
              hoveredHub={hoveredHub}
              onHoverHub={setHoveredHub}
            />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#e5e0d5] bg-[#f7f4ee] px-3.5 py-1 text-xs font-semibold text-zinc-800">
              <MapPin className="h-3.5 w-3.5 text-[#c2410c]" />
              Selected City: {hoveredHub}
            </span>
          </div>

          <div className="lg:col-span-7">
            <span className="text-xs font-semibold tracking-wide text-[#c2410c]">
              Across India&apos;s Startup Hubs
            </span>
            <h2 className="font-serif-display mt-2 text-3xl leading-[1.14] text-zinc-900 sm:text-5xl">
              Meet founders who share your roots, college, or experience
            </h2>
            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <AnimatedCounter target={100} suffix="+" />
              <span className="text-sm font-medium text-zinc-600 sm:text-base">
                verified Indian founders across 6 growing cities
              </span>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base">
              Every founder profile includes a checked company email address and
              a clear summary of what you both have in common.
            </p>
            <Link
              href="/tracker"
              className="group mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#143326] sm:text-sm"
            >
              View Your Outreach Tracker
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3">
          <SpotlightCard className="border border-[#e5e0d5] bg-white p-6 text-zinc-900 sm:p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b4332]/10 text-[#1b4332]">
              <Mail className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-zinc-900 sm:text-lg">
              Checked Work Emails
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm">
              We confirm each company&apos;s mail server is active so your
              message lands in a real inbox without bounces or extra fees.
            </p>
          </SpotlightCard>

          <SpotlightCard className="border border-[#e5e0d5] bg-white p-6 text-zinc-900 sm:p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b4332]/10 text-[#1b4332]">
              <BookmarkCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-zinc-900 sm:text-lg">
              Grounded in Your Real Story
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm">
              Your drafts only mention facts from your actual resume—like your
              alma mater, past teams, or projects—never made-up claims.
            </p>
          </SpotlightCard>

          <SpotlightCard className="border border-[#e5e0d5] bg-white p-6 text-zinc-900 sm:p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b4332]/10 text-[#1b4332]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-zinc-900 sm:text-lg">
              Safe Preview Before Sending
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm">
              Send a test copy to your own email address first and keep track of
              every note you send in one simple place.
            </p>
          </SpotlightCard>
        </div>
      </section>

      {/* =====================================================================
          READER'S FAQ ("COMMON QUESTIONS")
         ===================================================================== */}
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-10 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Editorial Summary Card */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: LUXURY_EASE }}
            className="flex flex-col justify-between rounded-3xl border border-[#e5e0d5] bg-[#f3efe8] p-7 text-zinc-900 sm:p-10 lg:col-span-5"
          >
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#dcd5c7] bg-white px-3 py-1 text-xs font-semibold text-[#1b4332]">
                <Building2 className="h-3.5 w-3.5" />
                Common Questions
              </div>

              <h2 className="font-serif-display mt-5 text-4xl leading-[1.1] tracking-tight text-zinc-900 sm:text-5xl">
                Straightforward, transparent, and built for real people.
              </h2>

              <p className="mt-4 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                Learn how we put together our founder directory, check company
                emails, and keep you in full control of every message you send.
              </p>

              <div className="mt-6 rounded-2xl border border-[#e2dcd0] bg-white p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-500">
                    Question {FAQS[openFaq].id}
                  </span>
                  <span className="font-semibold text-[#1b4332]">
                    {FAQS[openFaq].proofLabel}
                  </span>
                </div>
                <div className="mt-2 rounded-lg bg-[#f7f4ee] px-3 py-2 text-xs font-medium text-zinc-800">
                  {FAQS[openFaq].proofCode}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2dcd0] pt-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <Lock className="h-3.5 w-3.5 text-[#1b4332]" />
                Your resume stays private
              </span>
              <Link
                href="/background"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1b4332] hover:text-[#143326]"
              >
                Upload your resume
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>

          {/* Right Column: Clean Accordion */}
          <div className="space-y-3.5 lg:col-span-7">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <motion.div
                  key={item.q}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.06,
                    ease: LUXURY_EASE,
                  }}
                  className={`overflow-hidden rounded-2xl border transition-all duration-300 ${isOpen
                      ? "border-[#1b4332] bg-white shadow-md shadow-zinc-900/5"
                      : "border-[#e5e0d5] bg-white/80 hover:border-zinc-400 hover:bg-white"
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(idx)}
                    className="flex w-full items-start justify-between gap-4 p-5 text-left sm:p-6"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${isOpen
                            ? "bg-[#1b4332] text-white"
                            : "bg-[#f3efe8] text-zinc-700"
                          }`}
                      >
                        {item.id}
                      </span>
                      <div>
                        <span className="text-[11px] font-semibold text-[#c2410c]">
                          {item.tag}
                        </span>
                        <h3 className="mt-0.5 text-sm font-bold text-zinc-900 sm:text-base">
                          {item.q}
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-transform duration-300 ${isOpen
                          ? "rotate-45 border-[#1b4332] bg-[#1b4332] text-white"
                          : "border-[#e5e0d5] bg-[#faf8f5] text-zinc-700"
                        }`}
                    >
                      +
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: LUXURY_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-[#f0ece3] px-5 pt-3.5 pb-5 sm:px-6 sm:pl-16">
                          <p className="text-xs leading-relaxed text-zinc-600 sm:text-sm">
                            {item.a}
                          </p>
                          <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#e5e0d5] bg-[#f7f4ee] px-3 py-1.5 text-xs font-medium text-zinc-800">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#1b4332]" />
                            {item.proofCode}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
   HUMAN-CENTRIC STEP WALKTHROUGH COMPONENTS
   ============================================================================ */

function useIntegerPercent(progress: MotionValue<number>) {
  const [pct, setPct] = useState(() =>
    Math.round(Math.min(1, Math.max(0, progress.get())) * 100)
  );

  useMotionValueEvent(progress, "change", (v) => {
    const next = Math.round(Math.min(1, Math.max(0, v)) * 100);
    setPct((prev) => (prev === next ? prev : next));
  });

  return pct;
}

function StepOneSnapshot({ progress }: { progress: MotionValue<number> }) {
  const pct = useIntegerPercent(progress);

  const facts = [
    {
      threshold: 20,
      label: "College / University",
      value: "IIT Bombay",
      accent: "bg-[#1b4332]/10 text-[#1b4332] border-[#1b4332]/25",
    },
    {
      threshold: 45,
      label: "Past Companies",
      value: "Razorpay, Flipkart",
      accent: "bg-amber-50 text-amber-900 border-amber-200",
    },
    {
      threshold: 70,
      label: "Key Strengths",
      value: "Product & Web Apps",
      accent: "bg-stone-100 text-stone-800 border-stone-300",
    },
    {
      threshold: 90,
      label: "Role You Want",
      value: "Early-Stage Engineer",
      accent: "bg-[#1b4332] text-white border-[#1b4332]",
    },
  ];

  return (
    <div className="grid items-center gap-5 lg:grid-cols-12 lg:gap-6">
      <div className="space-y-3 lg:col-span-6 lg:space-y-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1b4332]/10 px-3 py-1 text-xs font-semibold text-[#1b4332]">
            <FileText className="h-3.5 w-3.5" />
            Step 1 • Your Background
          </span>
          <span className="text-xs font-semibold text-zinc-500">
            {pct === 100 ? "All details saved" : `Reading resume (${pct}%)`}
          </span>
        </div>

        <h3 className="font-serif-display text-2xl text-zinc-900 sm:text-3xl">
          Share your resume
        </h3>
        <p className="hidden text-xs leading-relaxed text-zinc-600 sm:block sm:text-sm">
          Upload your PDF resume once. We pick out your college, previous
          workplaces, and main skills so you don&apos;t have to fill out long
          forms.
        </p>

        <div className="rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b4332] text-white">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-900 sm:text-sm">
                  Aarav_Sharma_Resume.pdf
                </div>
                <div className="text-[11px] text-zinc-500">
                  Private document • Stays on your account
                </div>
              </div>
            </div>

            <span className="rounded-full bg-[#1b4332]/10 px-2.5 py-0.5 text-xs font-bold text-[#1b4332]">
              {pct}%
            </span>
          </div>

          <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-zinc-200">
            <motion.div
              style={{ scaleX: progress, originX: 0 }}
              className="h-full w-full rounded-full bg-[#1b4332]"
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
            {[
              { label: "Education", at: 25 },
              { label: "Experience", at: 55 },
              { label: "Skills", at: 85 },
            ].map((sec) => {
              const done = pct >= sec.at;
              return (
                <div
                  key={sec.label}
                  className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 font-semibold transition-all ${done
                      ? "border-[#1b4332]/25 bg-[#1b4332]/10 text-[#1b4332]"
                      : "border-[#e5e0d5] bg-white text-zinc-400"
                    }`}
                >
                  <CheckCircle2
                    className={`h-3 w-3 shrink-0 ${done ? "text-[#1b4332]" : "text-zinc-300"
                      }`}
                  />
                  {sec.label}
                </div>
              );
            })}
          </div>
        </div>

        <Link
          href="/background"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#143326]"
        >
          Go to Resume Upload
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-4 sm:p-5 lg:col-span-6">
        <div className="flex items-center justify-between border-b border-[#ebe6dc] pb-2.5">
          <span className="text-xs font-bold text-zinc-700">
            Highlights Found in Your Resume
          </span>
          <span className="text-xs font-semibold text-[#1b4332]">
            {facts.filter((f) => pct >= f.threshold).length} of 4 saved
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-3">
          {facts.map((fact) => {
            const unlocked = pct >= fact.threshold;
            return (
              <div
                key={fact.label}
                className={`rounded-xl border p-3 transition-all duration-300 ${unlocked
                    ? "border-[#e2dcd0] bg-white opacity-100"
                    : "border-[#ece7dd] bg-[#f7f4ee] opacity-55"
                  }`}
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
                  <span>{fact.label}</span>
                  {unlocked && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1b4332]" />
                  )}
                </div>
                <span
                  className={`mt-2 inline-block rounded-lg border px-2.5 py-0.5 text-xs font-semibold transition-all ${unlocked
                      ? fact.accent
                      : "border-zinc-200 bg-zinc-100 text-zinc-400"
                    }`}
                >
                  {unlocked ? fact.value : "Reading..."}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StepTwoSnapshot({
  progress,
  founders,
  onSelectFounder,
}: {
  progress: MotionValue<number>;
  founders: StartupFounder[];
  onSelectFounder: (id: string) => void;
}) {
  const pct = useIntegerPercent(progress);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1b4332]/10 px-3 py-1 text-xs font-semibold text-[#1b4332]">
            <Users className="h-3.5 w-3.5" />
            Step 2 • Shared Connections
          </span>
          <h3 className="font-serif-display mt-1 text-2xl text-zinc-900 sm:text-3xl">
            Find founders you have things in common with
          </h3>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-[#e5e0d5] bg-[#fcfbf9] px-3 py-1.5">
            <div className="flex items-center justify-between gap-3 text-[11px] font-medium">
              <span className="text-zinc-500">Matching</span>
              <span className="font-bold text-[#1b4332]">{pct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-zinc-200 sm:w-32">
              <motion.div
                style={{ scaleX: progress, originX: 0 }}
                className="h-full w-full rounded-full bg-[#1b4332]"
              />
            </div>
          </div>

          <Link
            href="/people"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#143326]"
          >
            See All Founders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {founders.slice(0, 4).map((f, i) => {
          const threshold = (i + 1) * 20;
          const unlocked = pct >= threshold;
          const targetScore = f.matchScore ?? 94 - i * 4;
          const currentScore = Math.round(
            (Math.min(pct, 100) / 100) * targetScore
          );

          return (
            <div
              key={f._id}
              onClick={() => onSelectFounder(f._id)}
              className={`cursor-pointer rounded-2xl border p-3.5 transition-all duration-300 sm:p-4 ${unlocked
                  ? "border-[#e2dcd0] bg-[#fcfbf9] opacity-100 hover:-translate-y-0.5 hover:border-[#1b4332]"
                  : "border-[#ece7dd] bg-[#f7f4ee] opacity-55"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-[#f3efe8] px-2 py-0.5 text-[11px] font-bold text-zinc-700">
                  #{i + 1}
                </span>
                <span className="rounded-full bg-[#1b4332]/10 px-2 py-0.5 text-[11px] font-bold text-[#1b4332]">
                  {currentScore}% fit
                </span>
              </div>

              <div className="mt-2.5 truncate text-xs font-bold text-zinc-900 sm:text-sm">
                {f.founderName}
              </div>
              <div className="truncate text-xs text-zinc-500">
                <span className="font-semibold text-zinc-800">{f.company}</span>{" "}
                • {f.city}
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
                <div
                  style={{ width: `${currentScore}%` }}
                  className="h-full rounded-full bg-[#1b4332] transition-all duration-150"
                />
              </div>

              <div className="mt-2.5 hidden flex-wrap gap-1 border-t border-[#ebe6dc] pt-2 sm:flex">
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                  {f.commonalities?.[0] || f.sector}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepThreeSnapshot({
  progress,
  leadFounder,
}: {
  progress: MotionValue<number>;
  leadFounder?: StartupFounder;
}) {
  const pct = useIntegerPercent(progress);

  const checks = [
    {
      at: 25,
      title: "Work Email Checked",
      detail: "Confirmed active company inbox before sending",
    },
    {
      at: 60,
      title: "Personal Connection Included",
      detail: "Mentions your shared IIT Bombay background",
    },
    {
      at: 90,
      title: "Test Preview Ready",
      detail: "Send a copy to your own email first",
    },
  ];

  return (
    <div className="grid items-center gap-5 lg:grid-cols-12 lg:gap-6">
      <div className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1b4332]/10 px-3 py-1 text-xs font-semibold text-[#1b4332]">
            <Send className="h-3.5 w-3.5" />
            Step 3 • Write &amp; Review
          </span>
          <span className="text-xs font-semibold text-zinc-500">
            {pct === 100 ? "Ready to review" : `Preparing (${pct}%)`}
          </span>
        </div>

        <h3 className="font-serif-display text-2xl text-zinc-900 sm:text-3xl">
          Review and send your note
        </h3>

        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
          <motion.div
            style={{ scaleX: progress, originX: 0 }}
            className="h-full w-full rounded-full bg-[#1b4332]"
          />
        </div>

        <div className="space-y-2 pt-0.5">
          {checks.map((c) => {
            const done = pct >= c.at;
            return (
              <div
                key={c.title}
                className={`flex items-start gap-2 rounded-xl border p-2.5 transition-all ${done
                    ? "border-[#e2dcd0] bg-[#fcfbf9] opacity-100"
                    : "border-[#ece7dd] bg-[#f7f4ee] opacity-55"
                  }`}
              >
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${done ? "text-[#1b4332]" : "text-zinc-300"
                    }`}
                />
                <div>
                  <div className="text-xs font-bold text-zinc-900">
                    {c.title}
                  </div>
                  <div className="hidden text-[11px] text-zinc-500 sm:block">
                    {c.detail}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 pt-0.5">
          <Link
            href="/outreach"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b4332] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#143326]"
          >
            <Mail className="h-3.5 w-3.5" />
            Open Note Editor
          </Link>
          <Link
            href="/tracker"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ded8cc] bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-[#f7f4ee]"
          >
            Sent Notes
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e5e0d5] bg-[#fcfbf9] p-4 sm:p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebe6dc] pb-2.5">
          <span className="text-xs font-bold text-zinc-900">
            Subject:{" "}
            {leadFounder
              ? `Fellow IIT Bombay alum — ${leadFounder.company}`
              : "Fellow IIT Bombay alum — Sarvam AI"}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${pct >= 25
                ? "bg-[#1b4332]/10 text-[#1b4332]"
                : "bg-zinc-200 text-zinc-600"
              }`}
          >
            <ShieldCheck className="h-3 w-3" />
            {pct >= 25 ? "Checked Email • Safe Mode" : "Checking email..."}
          </span>
        </div>

        <div
          className={`mt-3 rounded-xl border border-[#ebe6dc] bg-white p-3.5 text-xs leading-relaxed text-zinc-700 transition-opacity duration-300 sm:p-4 ${pct >= 35 ? "opacity-100" : "opacity-60"
            }`}
        >
          Hi {leadFounder?.founderName.split(" ")[0] || "Vivek"},
          <br />
          <br />
          <span
            className={`rounded px-1.5 py-0.5 font-semibold transition-colors ${pct >= 60
                ? "bg-amber-100 text-amber-950"
                : "bg-zinc-100 text-zinc-700"
              }`}
          >
            Fellow IIT Bombay alum here
          </span>{" "}
          — I&apos;ve been following what you&apos;re building at{" "}
          {leadFounder?.company || "Sarvam AI"}. Having worked on web products
          at Razorpay, I&apos;d love to share a quick idea on how I could help
          your team.
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500">
          <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
            <FileText className="h-3.5 w-3.5 text-[#1b4332]" />
            Aarav_Sharma_Resume.pdf attached
          </span>
          <span className="font-semibold text-[#1b4332]">
            {pct >= 90 ? "Ready to preview" : `Drafting (${pct}%)`}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   COUNTER & INDIA STARTUP MAP
   ============================================================================ */

function AnimatedCounter({
  target,
  suffix = "",
}: {
  target: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const duration = 1000;
    const startTime = performance.now();

    function tick(now: number) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    }

    const id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [isInView, target]);

  return (
    <span
      ref={ref}
      className="font-serif-display text-5xl tracking-tight text-[#1b4332] sm:text-6xl"
    >
      {count}
      {suffix}
    </span>
  );
}

function IndiaHubConstellation({
  hoveredHub,
  onHoverHub,
}: {
  hoveredHub: string;
  onHoverHub: (name: string) => void;
}) {
  const hubs = [
    { name: "Delhi NCR", x: 118, y: 66 },
    { name: "Mumbai", x: 76, y: 146 },
    { name: "Pune", x: 90, y: 162 },
    { name: "Hyderabad", x: 124, y: 168 },
    { name: "Bengaluru", x: 112, y: 204 },
    { name: "Chennai", x: 136, y: 202 },
  ];

  const arcs = [
    "M 118 66 Q 74 102 76 146",
    "M 118 66 Q 152 132 112 204",
    "M 76 146 Q 82 182 112 204",
    "M 112 204 Q 124 184 124 168",
    "M 112 204 Q 124 214 136 202",
    "M 90 162 Q 112 156 124 168",
  ];

  return (
    <div className="relative flex h-60 w-60 items-center justify-center rounded-full border border-[#e5e0d5] bg-[#f7f4ee] sm:h-64 sm:w-64">
      <svg
        viewBox="0 0 240 250"
        className="h-full w-full overflow-visible"
        aria-label="Map of Indian startup cities"
      >
        <circle
          cx="116"
          cy="145"
          r="84"
          fill="none"
          stroke="#dcd5c7"
          strokeDasharray="3 4"
        />
        <circle
          cx="116"
          cy="145"
          r="52"
          fill="none"
          stroke="#dcd5c7"
          strokeDasharray="2 4"
        />

        <path
          d="M114 26 L136 44 L132 68 L166 86 L192 84 L178 110 L152 122 L144 166 L136 206 L114 232 L98 202 L82 164 L68 134 L56 116 L84 96 L96 64 L104 42 Z"
          fill="rgba(27, 67, 50, 0.08)"
          stroke="#a8a29e"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {arcs.map((d, idx) => (
          <motion.path
            key={d}
            d={d}
            fill="none"
            stroke="#c2410c"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 0.65 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              duration: 1.0,
              delay: 0.12 + idx * 0.12,
              ease: LUXURY_EASE,
            }}
          />
        ))}

        {hubs.map((hub) => {
          const isSelected = hoveredHub === hub.name;
          return (
            <g
              key={hub.name}
              onMouseEnter={() => onHoverHub(hub.name)}
              onClick={() => onHoverHub(hub.name)}
              className="cursor-pointer"
            >
              <circle
                cx={hub.x}
                cy={hub.y}
                r={isSelected ? "8" : "5"}
                fill={
                  isSelected
                    ? "rgba(194, 65, 12, 0.18)"
                    : "rgba(27, 67, 50, 0.12)"
                }
              />
              <circle
                cx={hub.x}
                cy={hub.y}
                r={isSelected ? "4.5" : "3.4"}
                fill={isSelected ? "#c2410c" : "#1b4332"}
                stroke="#ffffff"
                strokeWidth="1.3"
              />
              <text
                x={
                  hub.x + (hub.name === "Mumbai" || hub.name === "Pune" ? -6 : 6)
                }
                y={hub.y + 3}
                textAnchor={
                  hub.name === "Mumbai" || hub.name === "Pune" ? "end" : "start"
                }
                className={`text-[8.5px] font-bold transition-colors ${isSelected ? "fill-[#c2410c]" : "fill-zinc-700"
                  }`}
              >
                {hub.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}