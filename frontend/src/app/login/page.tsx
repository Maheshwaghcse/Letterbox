"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { loginUser } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { user, setSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await loginUser({ email, password });
      setSession(res.token, res.user);
      router.push("/background");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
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
              Founder Outreach Workspace
            </span>
            <h2 className="font-serif-display text-4xl leading-[1.12] tracking-tight text-zinc-900">
              Direct access to India&apos;s{" "}
              <span className="italic text-[#1b4332]">
                highest-velocity builders.
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-zinc-600">
              Sync your parsed CV profile, ranked founder matches across
              Bengaluru, Mumbai, and Pune, and personalized outreach drafts in
              one workspace.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-2xs">
                <p className="font-serif-display text-2xl font-bold text-[#1b4332]">
                  100%
                </p>
                <p className="mt-1 text-xs text-zinc-600">
                  Guest access open anytime
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-2xs">
                <p className="font-serif-display text-2xl font-bold text-[#c2410c]">
                  Sync
                </p>
                <p className="mt-1 text-xs text-zinc-600">
                  Saved CVs &amp; outreach tracker
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 border-t border-[#e2dcd0] pt-5 text-xs font-medium text-zinc-600">
            <ShieldCheck className="h-4 w-4 text-[#1b4332]" />
            <span>Encrypted session storage • No mandatory sign-up</span>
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
                Optional Account Sign In
              </p>
              <h1 className="font-serif-display mt-1.5 text-4xl tracking-tight text-zinc-900">
                Welcome back
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                Sign in to sync your saved resume profiles and outreach tracker
                — or continue directly as a guest anytime.
              </p>
            </div>

            {user && (
              <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#1b4332]/25 bg-[#1b4332]/10 px-4 py-3 text-xs text-zinc-900">
                <span className="flex items-center gap-2 font-medium">
                  <UserCheck className="h-4 w-4 shrink-0 text-[#1b4332]" />
                  <span>
                    Signed in as <strong>{user.name}</strong> ({user.email})
                  </span>
                </span>
                <Link
                  href="/background"
                  className="shrink-0 font-semibold text-[#1b4332] underline"
                >
                  Go to App →
                </Link>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="editorial-card mt-6 space-y-4 rounded-3xl p-6 sm:p-8"
            >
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

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-[#1b4332] hover:text-[#143326] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#ded8cc] bg-[#fcfbf9] py-2.5 pr-10 pl-10 text-sm text-zinc-900 transition outline-none focus:border-[#1b4332] focus:bg-white focus:ring-4 focus:ring-[#1b4332]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-3 right-3.5 text-zinc-400 hover:text-zinc-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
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
                {loading ? "Signing in..." : "Sign In"}
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="pt-1 text-center text-xs text-zinc-500">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-[#1b4332] hover:underline"
                >
                  Create one
                </Link>
              </p>
            </form>

            {/* Guest Bypass Card */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#e5e0d5] bg-white px-5 py-4 text-center shadow-2xs sm:flex-row sm:text-left">
              <div className="flex items-start gap-2.5 text-xs text-zinc-700">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#c2410c]" />
                <span>
                  <strong className="font-semibold text-zinc-900">
                    No login required:
                  </strong>{" "}
                  Access CV parsing, founder ranking, email drafting, and
                  tracking as a guest.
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