"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const BUBBLE_SPECS = [
  { id: 0, right: 3, size: 5, offsetRatio: 0.18, delayMs: 0, durationMs: 1150, driftX: -2 },
  { id: 1, right: 7, size: 3.5, offsetRatio: 0.42, delayMs: 160, durationMs: 980, driftX: 1.5 },
  { id: 2, right: 2.5, size: 4.5, offsetRatio: 0.68, delayMs: 90, durationMs: 1220, driftX: -3 },
  { id: 3, right: 6, size: 3, offsetRatio: 0.85, delayMs: 240, durationMs: 920, driftX: 1 },
];

function subscribeReducedMotion(callback) {
  if (typeof window === "undefined") return () => {};
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener?.("change", callback);
  return () => mediaQuery.removeEventListener?.("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return Boolean(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function subscribeScrollLock(callback) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("liquido:scroll-lock-change", callback);
  return () => window.removeEventListener("liquido:scroll-lock-change", callback);
}

function getScrollLockSnapshot() {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.scrollLocked === "true";
}

/**
 * Lightweight, pointer-events-none visual layer along the viewport scrollbar edge.
 * Activates a subtle flowing liquid ripple and gently rising micro-bubbles only
 * during native scrolling, respecting scroll-lock and `prefers-reduced-motion`.
 */
export default function LiquidScrollbarEffects() {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const scrollLocked = useSyncExternalStore(
    subscribeScrollLock,
    getScrollLockSnapshot,
    () => false
  );

  const [scrolling, setScrolling] = useState(false);
  const [thumbMetrics, setThumbMetrics] = useState({ top: 12, height: 80, visible: false });
  const idleTimerRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const computeThumbMetrics = () => {
      const docEl = document.documentElement;
      const scrollHeight = docEl.scrollHeight;
      const clientHeight = window.innerHeight || docEl.clientHeight;
      const maxScroll = scrollHeight - clientHeight;

      if (maxScroll <= 16) {
        setThumbMetrics((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }

      const ratio = clientHeight / scrollHeight;
      const height = Math.max(38, Math.round(clientHeight * ratio));
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const top = Math.round(progress * Math.max(0, clientHeight - height));

      setThumbMetrics({ top, height, visible: true });
    };

    const handleScroll = () => {
      if (document.documentElement.dataset.scrollLocked === "true") return;

      document.documentElement.classList.add("is-scrolling");
      computeThumbMetrics();
      setScrolling(true);

      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = setTimeout(() => {
        document.documentElement.classList.remove("is-scrolling");
        setScrolling(false);
      }, 650);
    };

    const handleLockChange = (event) => {
      if (event?.detail?.locked) {
        document.documentElement.classList.remove("is-scrolling");
        setScrolling(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", computeThumbMetrics, { passive: true });
    window.addEventListener("liquido:scroll-lock-change", handleLockChange);

    return () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
      document.documentElement.classList.remove("is-scrolling");
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", computeThumbMetrics);
      window.removeEventListener("liquido:scroll-lock-change", handleLockChange);
    };
  }, []);

  if (reducedMotion || scrollLocked || !thumbMetrics.visible) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`liquido-scroll-fx pointer-events-none fixed top-0 right-0 z-[45] h-dvh w-5 overflow-hidden transition-opacity duration-300 ${
        scrolling ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Flowing liquid shimmer ribbon aligned with current thumb region */}
      <div
        className="liquido-scroll-ripple absolute right-[1px] w-[8px] rounded-full"
        style={{
          top: `${thumbMetrics.top}px`,
          height: `${thumbMetrics.height}px`,
        }}
      />

      {/* Subtle micro-bubbles gently rising inside and near the liquid thumb */}
      {BUBBLE_SPECS.map((bubble) => {
        const bubbleTop = Math.round(
          thumbMetrics.top + thumbMetrics.height * bubble.offsetRatio
        );
        return (
          <span
            key={bubble.id}
            className="liquido-scroll-bubble absolute rounded-full"
            style={{
              top: `${bubbleTop}px`,
              right: `${bubble.right}px`,
              width: `${bubble.size}px`,
              height: `${bubble.size}px`,
              animationDelay: `${bubble.delayMs}ms`,
              animationDuration: `${bubble.durationMs}ms`,
              "--bubble-drift-x": `${bubble.driftX}px`,
            }}
          />
        );
      })}
    </div>
  );
}
