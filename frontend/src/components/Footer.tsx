"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Compass, ShieldCheck } from "lucide-react";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FOOTER_LINKS = [
    { href: "/background", label: "Add Background" },
    { href: "/people", label: "Founders" },
    { href: "/outreach", label: "Compose" },
    { href: "/tracker", label: "Tracker" },
];

export default function Footer() {
    const pathname = usePathname();
    const isOnBackground = pathname === "/background";

    return (
        <footer className="relative mt-14 overflow-hidden border-t border-[#e5e0d5] bg-[#f3efe8] text-zinc-900">
            <motion.div
                aria-hidden="true"
                animate={{ x: [-30, 35, -30], opacity: [0.14, 0.25, 0.14] }}
                transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute top-14 left-1/4 h-56 w-96 rounded-full bg-[#1b4332]/15 blur-3xl"
            />
            <motion.div
                aria-hidden="true"
                animate={{ x: [30, -25, 30], opacity: [0.12, 0.22, 0.12] }}
                transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute right-1/5 bottom-14 h-64 w-96 rounded-full bg-[#c2410c]/15 blur-3xl"
            />

            {/* Main CTA Banner */}
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.75, ease: LUXURY_EASE }}
                className="relative z-10 mx-auto max-w-6xl px-4 pt-20 pb-20 text-center sm:px-6 sm:pt-28 sm:pb-24"
            >
                <div className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#ded8cc] bg-white px-3.5 py-1 text-xs font-semibold text-[#1b4332] shadow-2xs">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#1b4332]" />
                    Safe Test-Send Mode • Zero Paid APIs
                </div>

                <h2 className="font-serif-display mx-auto max-w-2xl text-4xl tracking-tight text-zinc-900 sm:text-5xl">
                    {isOnBackground ? (
                        <>
                            Explore Indian startup founders{" "}
                            <span className="italic text-[#1b4332]">ranked for you.</span>
                        </>
                    ) : (
                        <>
                            Upload your resume and{" "}
                            <span className="italic text-[#1b4332]">see your map.</span>
                        </>
                    )}
                </h2>

                <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    Deterministic resume parsing, live Node.js DNS MX verification, and
                    grounded founder outreach in one workspace.
                </p>

                <div className="mt-7">
                    <motion.div
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                        className="inline-block"
                    >
                        <Link
                            href={isOnBackground ? "/people" : "/background"}
                            className="group inline-flex items-center gap-2 rounded-xl bg-[#1b4332] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#1b4332]/15 transition hover:bg-[#143326]"
                        >
                            {isOnBackground ? "Browse Ranked Founders" : "Get started"}
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    </motion.div>
                </div>
            </motion.div>

            {/* Bottom Utility Bar */}
            <div className="relative z-10 border-t border-[#e2dcd0] bg-[#faf8f5] py-4 text-zinc-600">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs sm:px-6">
                    <Link href="/" className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1b4332] text-white">
                            <Compass className="h-3.5 w-3.5" />
                        </span>
                        <span className="font-serif-display text-lg font-bold tracking-tight text-zinc-900">
                            Letterbox
                        </span>
                    </Link>

                    <div className="flex flex-wrap items-center gap-5">
                        {FOOTER_LINKS.map((link) => {
                            const active = pathname.startsWith(link.href);
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`transition-colors ${active
                                            ? "font-semibold text-[#1b4332]"
                                            : "text-zinc-600 hover:text-zinc-900"
                                        }`}
                                >
                                    {link.label}
                                </Link>
                            );
                        })}
                    </div>

                    <span className="text-xs text-zinc-500">
                        MERN • TypeScript • Next.js • Socket.IO
                    </span>
                </div>
            </div>
        </footer>
    );
}