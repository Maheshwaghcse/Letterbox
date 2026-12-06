"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { forgotPassword, resetPassword } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [devResetCode, setDevResetCode] = useState<string | null>(null);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await forgotPassword({ email });
      setInfoMessage(res.message);
      setPreviewUrl(res.previewUrl || null);
      setDevResetCode(res.devResetCode || null);
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send reset code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({ email, code, newPassword });
      setInfoMessage(res.message);
      setStep("done");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reset password."
      );
    } finally {
      setLoading(false);
    }
  };

  const currentStepIndex = step === "request" ? 1 : step === "reset" ? 2 : 3;

  return (
    <div className="bg-architect-grid min-h-screen bg-[#faf8f5] text-zinc-900">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-12">
        {/* Left Editorial Brand Panel */}
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-[#e5e0d5] bg-[#f3efe8] p-12 text-zinc-900 lg:col-span-5 lg:flex">
          <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#1b4332]/10 blur-3xl" />
          <div className="pointer-events-none absolute right-0 bottom-0 h-72 w-72 rounded-full bg-[#c2410c]/10 blur-3xl" />

          <div className="relative z-10 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b4332] text-white shadow-md shadow-[#1b4332]/15">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-serif-display text-xl font-bold tracking-tight text-zinc-900">
              Letterbox
            </span>
          </div>

          <div className="relative z-10 my-auto space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ded8cc] bg-white px-3.5 py-1 text-xs font-semibold text-[#c2410c]">
              Account Recovery
            </span>
            <h2 className="font-serif-display text-4xl leading-[1.12] tracking-tight text-zinc-900">
              Fast, code-verified{" "}
              <span className="italic text-[#1b4332]">password recovery.</span>
            </h2>
            <p className="text-sm leading-relaxed text-zinc-600">
              We&apos;ll send a 6-digit verification code to your registered
              address so you can regain access to your saved outreach workspace
              in seconds.
            </p>

            {/* 3-Step Visual Progress */}
            <div className="space-y-2.5 pt-2 text-xs">
              {[
                { num: 1, label: "Verify registered email" },
                { num: 2, label: "Enter 6-digit security code" },
                { num: 3, label: "Set new account password" },
              ].map((item) => {
                const active = currentStepIndex === item.num;
                const completed = currentStepIndex > item.num;
                return (
                  <div
                    key={item.num}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition ${active
                        ? "border-[#1b4332] bg-white text-zinc-900 shadow-2xs"
                        : completed
                          ? "border-[#1b4332]/25 bg-[#1b4332]/10 text-[#1b4332]"
                          : "border-[#e5e0d5] bg-white/60 text-zinc-500"
                      }`}
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${active
                          ? "bg-[#1b4332] text-white"
                          : completed
                            ? "bg-[#1b4332]/15 text-[#1b4332]"
                            : "bg-[#f3efe8] text-zinc-600"
                        }`}
                    >
                      {completed ? "✓" : item.num}
                    </span>
                    <span className="font-semibold">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 border-t border-[#e2dcd0] pt-5 text-xs font-medium text-zinc-600">
            <ShieldCheck className="h-4 w-4 text-[#1b4332]" />
            <span>One-time time-bound verification codes</span>
          </div>
        </aside>

        {/* Right Form Workspace */}
        <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 transition hover:text-zinc-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#c2410c]">
                  Account Recovery
                </p>
                <span className="rounded-full border border-[#e5e0d5] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                  Step {currentStepIndex} of 3
                </span>
              </div>
              <h1 className="font-serif-display mt-1.5 text-4xl tracking-tight text-zinc-900">
                Reset your password
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                Enter your account email to receive a 6-digit verification code.
              </p>
            </div>

            <div className="editorial-card mt-6 rounded-3xl p-6 sm:p-8">
              {step === "request" && (
                <form onSubmit={handleRequestCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700">
                      Registered Email Address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-3.5 pl-10 text-sm text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326] disabled:opacity-60"
                  >
                    {loading ? "Generating reset code..." : "Send Reset Code"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}

              {step === "reset" && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  {infoMessage && (
                    <div className="rounded-xl border border-[#1b4332]/20 bg-[#f7f4ee] px-3.5 py-3 text-xs text-zinc-800">
                      <p className="font-medium">{infoMessage}</p>
                      {devResetCode && (
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e5e0d5] bg-white px-3 py-1.5 text-xs text-zinc-800">
                          <span>
                            Test Code:{" "}
                            <strong className="font-mono text-[#1b4332]">
                              {devResetCode}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setCode(devResetCode)}
                            className="text-[11px] font-semibold text-[#1b4332] hover:underline"
                          >
                            Use code
                          </button>
                        </div>
                      )}
                      {previewUrl && (
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-semibold text-[#1b4332] underline"
                        >
                          View Ethereal Email{" "}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700">
                      6-Digit Verification Code
                    </label>
                    <div className="relative mt-1.5">
                      <KeyRound className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="123456"
                        className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-3.5 pl-10 font-mono text-sm tracking-widest text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700">
                        New Password
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                        <input
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-3.5 pl-10 text-sm text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700">
                        Confirm Password
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-3.5 pl-10 text-sm text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                        />
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                      {error}
                    </div>
                  )}

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setStep("request");
                        setError(null);
                      }}
                      className="rounded-xl border border-[#ded8cc] bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-[#f7f4ee]"
                    >
                      Resend
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1b4332] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326] disabled:opacity-60"
                    >
                      {loading ? "Updating password..." : "Update Password"}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}

              {step === "done" && (
                <div className="py-4 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1b4332]/10 text-[#1b4332]">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-zinc-900">
                    Password updated
                  </h2>
                  <p className="mt-1 text-xs text-zinc-600">{infoMessage}</p>
                  <Link
                    href="/login"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
                  >
                    Sign In Now <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Guest Bypass Card */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#e5e0d5] bg-white px-5 py-4 text-center shadow-2xs sm:flex-row sm:text-left">
              <div className="flex items-start gap-2.5 text-xs text-zinc-700">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#c2410c]" />
                <span>
                  <strong className="font-semibold text-zinc-900">
                    Guest access always open:
                  </strong>{" "}
                  You can use all Letterbox tools without logging in.
                </span>
              </div>
              <Link
                href="/background"
                className="shrink-0 rounded-xl bg-[#1b4332] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#143326]"
              >
                Continue as Guest →
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}