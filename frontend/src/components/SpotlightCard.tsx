"use client";

import React from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

interface SpotlightCardProps {
    children: React.ReactNode;
    className?: string;
}

export default function SpotlightCard({
    children,
    className = "",
}: SpotlightCardProps) {
    const mouseX = useMotionValue(-400);
    const mouseY = useMotionValue(-400);

    function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
        const zoom =
            parseFloat(window.getComputedStyle(document.body).zoom || "1") || 1;
        const { left, top } = e.currentTarget.getBoundingClientRect();
        mouseX.set((e.clientX - left) / zoom);
        mouseY.set((e.clientY - top) / zoom);
    }

    return (
        <div
            onMouseMove={handleMouseMove}
            onMouseLeave={() => {
                mouseX.set(-400);
                mouseY.set(-400);
            }}
            className={`group relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-400/80 hover:shadow-md ${className}`}
        >
            <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                    background: useMotionTemplate`radial-gradient(360px circle at ${mouseX}px ${mouseY}px, rgba(59, 130, 246, 0.2), rgba(99, 102, 241, 0.08) 45%, transparent 80%)`,
                }}
            />
            <div className="relative z-10 h-full">{children}</div>
        </div>
    );
}