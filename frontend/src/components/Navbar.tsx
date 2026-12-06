"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    Compass,
    LogIn,
    LogOut,
    Menu,
    ShieldCheck,
    User as UserIcon,
    X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_LINKS = [
    { href: "/", label: "Home" },
    { href: "/background", label: "Background" },
    { href: "/people", label: "Founders" },
    { href: "/outreach", label: "Compose" },
    { href: "/tracker", label: "Tracker" },
];

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [pendingHref, setPendingHref] = useState<string | null>(null);
    const { user, logout } = useAuth();

    // Clear pending state once navigation completes
    useEffect(() => {
        setPendingHref(null);
    }, [pathname]);

    // Prefetch main routes on mount so transitions start immediately
    useEffect(() => {
        NAV_LINKS.forEach((item) => {
            router.prefetch(item.href);
        });
        router.prefetch("/login");
        router.prefetch("/register");
    }, [router]);

    const activeHref = pendingHref ?? pathname;

    const isRouteActive = (href: string) =>
        href === "/" ? activeHref === "/" : activeHref.startsWith(href);

    const handleNavClick = (href: string) => {
        setMobileOpen(false);
        if (href !== pathname) {
            setPendingHref(href);
        }
    };

    return (
        <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
            <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-[#e5e0d5] bg-white/95 px-4 py-2.5 text-zinc-900 shadow-2xs backdrop-blur-md">
                {/* Brand Identity */}
                <Link
                    href="/"
                    onClick={() => handleNavClick("/")}
                    className="group flex items-center gap-2.5"
                >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1b4332] text-white shadow-xs transition-transform duration-100 group-active:scale-95">
                        <Compass className="h-4 w-4" />
                    </span>
                    <span className="font-serif-display text-xl font-bold tracking-tight text-zinc-900">
                        Letterbox
                    </span>
                </Link>

                {/* Desktop Navigation — Instant Active Feedback */}
                <div className="hidden items-center gap-1 md:flex">
                    {NAV_LINKS.map((link) => {
                        const isActive = isRouteActive(link.href);

                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                prefetch={true}
                                onClick={() => handleNavClick(link.href)}
                                className={`relative rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors duration-75 active:scale-[0.97] ${isActive
                                        ? "bg-[#1b4332] text-white shadow-2xs"
                                        : "text-zinc-600 hover:bg-[#f7f4ee] hover:text-zinc-900"
                                    }`}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </div>

                {/* Right Actions & Mobile Trigger */}
                <div className="flex items-center gap-2">
                    <span
                        className="hidden items-center gap-1 rounded-full border border-[#1b4332]/20 bg-[#1b4332]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1b4332] lg:inline-flex"
                        title="Safe Test-Send Mode: routes dispatches only to your own inbox"
                    >
                        <ShieldCheck className="h-3 w-3 text-[#1b4332]" />
                        Safe Mode
                    </span>

                    {user ? (
                        <div className="hidden items-center gap-1.5 sm:flex">
                            <span
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e0d5] bg-[#fcfbf9] px-2.5 py-1.5 text-xs font-semibold text-zinc-800"
                                title={user.email}
                            >
                                <UserIcon className="h-3.5 w-3.5 text-[#c2410c]" />
                                <span className="max-w-[96px] truncate">
                                    {user.name.split(" ")[0]}
                                </span>
                            </span>
                            <button
                                type="button"
                                onClick={logout}
                                title="Sign out (continue as guest anytime)"
                                className="inline-flex items-center gap-1 rounded-xl border border-[#ded8cc] bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition duration-75 active:scale-95 hover:border-zinc-400 hover:bg-[#f7f4ee] hover:text-zinc-900"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                <span className="hidden lg:inline">Sign Out</span>
                            </button>
                        </div>
                    ) : (
                        <Link
                            href="/login"
                            prefetch={true}
                            onClick={() => handleNavClick("/login")}
                            className="hidden items-center gap-1.5 rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-1.5 text-xs font-semibold text-zinc-800 transition duration-75 active:scale-95 hover:border-zinc-400 hover:bg-[#f7f4ee] sm:inline-flex"
                        >
                            <LogIn className="h-3.5 w-3.5 text-[#1b4332]" />
                            Sign In
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-label="Toggle Menu"
                        aria-expanded={mobileOpen}
                        className="inline-flex rounded-xl border border-[#ded8cc] bg-[#fcfbf9] p-1.5 text-zinc-700 transition duration-75 active:scale-95 hover:bg-[#f3efe8] hover:text-zinc-900 md:hidden"
                    >
                        {mobileOpen ? (
                            <X className="h-4 w-4" />
                        ) : (
                            <Menu className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </nav>

            {/* Mobile Dropdown Drawer — Instant Toggle */}
            {mobileOpen && (
                <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-[#e5e0d5] bg-white p-3 text-zinc-900 shadow-xl md:hidden">
                    <div className="flex flex-col gap-1">
                        {NAV_LINKS.map((link) => {
                            const isActive = isRouteActive(link.href);

                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    prefetch={true}
                                    onClick={() => handleNavClick(link.href)}
                                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition duration-75 active:scale-[0.99] ${isActive
                                            ? "bg-[#1b4332] text-white"
                                            : "text-zinc-700 hover:bg-[#f7f4ee] hover:text-zinc-900"
                                        }`}
                                >
                                    <span>{link.label}</span>
                                    {isActive && (
                                        <span className="text-[10px] font-bold uppercase tracking-wider">
                                            {pendingHref === link.href ? "Opening..." : "Active"}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}

                        <div className="mt-2 border-t border-[#ebe6dc] pt-2">
                            {user ? (
                                <div className="flex items-center justify-between rounded-xl border border-[#e5e0d5] bg-[#fcfbf9] px-3.5 py-2">
                                    <div className="flex items-center gap-2 text-xs font-medium text-zinc-800">
                                        <UserIcon className="h-3.5 w-3.5 text-[#c2410c]" />
                                        <span>{user.name}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            logout();
                                            setMobileOpen(false);
                                        }}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2410c] hover:underline"
                                    >
                                        <LogOut className="h-3.5 w-3.5" />
                                        Sign Out
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <Link
                                        href="/login"
                                        prefetch={true}
                                        onClick={() => handleNavClick("/login")}
                                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#ded8cc] bg-[#fcfbf9] px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-[#f7f4ee]"
                                    >
                                        <LogIn className="h-3.5 w-3.5 text-[#1b4332]" />
                                        Sign In
                                    </Link>
                                    <Link
                                        href="/register"
                                        prefetch={true}
                                        onClick={() => handleNavClick("/register")}
                                        className="flex items-center justify-center rounded-xl bg-[#1b4332] px-3 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                                    >
                                        Register
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}