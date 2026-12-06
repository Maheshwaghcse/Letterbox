"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function CustomCursor() {
    const [visible, setVisible] = useState(false);
    const [isHovering, setIsHovering] = useState(false);
    const [isPressed, setIsPressed] = useState(false);
    const [isTouchDevice, setIsTouchDevice] = useState(true);

    const rawX = useMotionValue(-100);
    const rawY = useMotionValue(-100);

    const ringX = useSpring(rawX, { stiffness: 320, damping: 28, mass: 0.45 });
    const ringY = useSpring(rawY, { stiffness: 320, damping: 28, mass: 0.45 });

    useEffect(() => {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        setIsTouchDevice(coarse);
        if (coarse) return;

        const getZoom = () => {
            const z = parseFloat(window.getComputedStyle(document.body).zoom || "1");
            return Number.isFinite(z) && z > 0 ? z : 1;
        };

        const handleMove = (e: MouseEvent) => {
            const zoom = getZoom();
            rawX.set(e.clientX / zoom);
            rawY.set(e.clientY / zoom);
            setVisible(true);

            const target = e.target as HTMLElement | null;
            const interactive = target?.closest(
                'a, button, input, textarea, select, [role="button"], [data-cursor="pointer"]'
            );
            setIsHovering(Boolean(interactive));
        };

        const handleDown = () => setIsPressed(true);
        const handleUp = () => setIsPressed(false);
        const handleLeave = () => setVisible(false);
        const handleEnter = () => setVisible(true);

        window.addEventListener("mousemove", handleMove, { passive: true });
        window.addEventListener("mousedown", handleDown);
        window.addEventListener("mouseup", handleUp);
        document.addEventListener("mouseleave", handleLeave);
        document.addEventListener("mouseenter", handleEnter);

        return () => {
            window.removeEventListener("mousemove", handleMove);
            window.removeEventListener("mousedown", handleDown);
            window.removeEventListener("mouseup", handleUp);
            document.removeEventListener("mouseleave", handleLeave);
            document.removeEventListener("mouseenter", handleEnter);
        };
    }, [rawX, rawY]);

    if (isTouchDevice) return null;

    return (
        <>
            <motion.div
                aria-hidden="true"
                style={{
                    x: ringX,
                    y: ringY,
                    translateX: "-50%",
                    translateY: "-50%",
                }}
                animate={{
                    opacity: visible ? 1 : 0,
                    scale: isPressed ? 0.82 : isHovering ? 1.55 : 1,
                }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="pointer-events-none fixed top-0 left-0 z-[9999] flex h-8 w-8 items-center justify-center rounded-full border border-blue-500/60 bg-blue-500/10 shadow-[0_0_24px_rgba(59,130,246,0.28)] backdrop-blur-[1px]"
            />
            <motion.div
                aria-hidden="true"
                style={{
                    x: rawX,
                    y: rawY,
                    translateX: "-50%",
                    translateY: "-50%",
                }}
                animate={{
                    opacity: visible ? 1 : 0,
                    scale: isHovering ? 0.5 : 1,
                }}
                transition={{ duration: 0.12 }}
                className="pointer-events-none fixed top-0 left-0 z-[9999] h-1.5 w-1.5 rounded-full bg-blue-600"
            />
        </>
    );
}