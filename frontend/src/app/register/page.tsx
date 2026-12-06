"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { registerUser } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function RegisterPage() {
  const router = useRouter();
  const { setSession } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [password]);

  const strengthLabel = ["Too short", "Fair", "Good", "Strong", "Very strong"][
    passwordStrength
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await registerUser({ name, email, password });
      setSession(res.token, res.user);
      router.push("/background");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create account."
      );
    } finally {
      setLoading(false);
    }
  };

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
              Personal Profile Sync
            </span>
            <h2 className="font-serif-display text-4xl leading-[1.12] tracking-tight text-zinc-900">
              Save your resume facts and{" "}
              <span className="italic text-[#1b4332]">
                cold-outreach pipeline.
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-zinc-600">
              Create an optional account to persist your extracted CV skills,
              shortlisted startup founders, and email follow-ups across devices.
            </p>

            <ul className="space-y-3 pt-2 text-xs text-zinc-700">
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1b4332]/12 text-[#1b4332]">
                  <Check className="h-3 w-3" />
                </span>
                Multi-session CV &amp; project fact persistence
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1b4332]/12 text-[#1b4332]">
                  <Check className="h-3 w-3" />
                </span>
                Tailored founder outreach drafts &amp; status tracking
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1b4332]/12 text-[#1b4332]">
                  <Check className="h-3 w-3" />
                </span>
                Instant guest mode fallback whenever needed
              </li>
            </ul>
          </div>

          <div className="relative z-10 flex items-center gap-2 border-t border-[#e2dcd0] pt-5 text-xs font-medium text-zinc-600">
            <ShieldCheck className="h-4 w-4 text-[#1b4332]" />
            <span>Your resume data stays private to your account</span>
          </div>
        </aside>

        {/* Right Form Workspace */}
        <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1b4332] text-white">
                <Compass className="h-4 w-4" />
              </div>
              <span className="font-serif-display text-lg font-bold tracking-tight text-zinc-900">
                Letterbox
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#c2410c]">
                Optional Account Registration
              </p>
              <h1 className="font-serif-display mt-1.5 text-4xl tracking-tight text-zinc-900">
                Create your account
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                Keep your extracted resume facts and startup outreach drafts
                tied to your personal account — or explore freely without
                registering.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="editorial-card mt-6 space-y-4 rounded-3xl p-6 sm:p-8"
            >
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-3.5 pl-10 text-sm text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Email Address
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

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-9 pl-10 text-sm text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-3 right-3 text-zinc-400 hover:text-zinc-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700">
                    Confirm Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-3.5 pl-10 text-sm text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                    />
                  </div>
                </div>
              </div>

              {/* Password Strength Indicator */}
              {password.length > 0 && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 rounded-full transition-colors ${passwordStrength >= level
                            ? passwordStrength >= 3
                              ? "bg-[#1b4332]"
                              : passwordStrength === 2
                                ? "bg-amber-500"
                                : "bg-red-400"
                            : "bg-[#e5e0d5]"
                          }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Strength: {strengthLabel}</span>
                    {confirmPassword.length > 0 && (
                      <span
                        className={
                          password === confirmPassword
                            ? "font-semibold text-[#1b4332]"
                            : "font-medium text-red-600"
                        }
                      >
                        {password === confirmPassword
                          ? "Passwords match"
                          : "Does not match"}
                      </span>
                    )}
                  </div>
                </div>
              )}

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
                {loading ? "Creating account..." : "Create Account"}
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="pt-1 text-center text-xs text-zinc-500">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#1b4332] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </form>

            {/* Guest Bypass Card */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#e5e0d5] bg-white px-5 py-4 text-center shadow-2xs sm:flex-row sm:text-left">
              <div className="flex items-start gap-2.5 text-xs text-zinc-700">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#c2410c]" />
                <span>
                  <strong className="font-semibold text-zinc-900">
                    Skip registration:
                  </strong>{" "}
                  Every tool works immediately without an account.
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