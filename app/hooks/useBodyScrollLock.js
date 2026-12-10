"use client";

import { useEffect } from "react";

let activeLockCount = 0;
let savedState = null;

function dispatchLockChange(locked) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("liquido:scroll-lock-change", {
      detail: { locked },
    })
  );
}

export function lockBackgroundScroll() {
  if (typeof document === "undefined" || typeof window === "undefined") return;

  if (activeLockCount === 0) {
    const docEl = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY || docEl.scrollTop || body.scrollTop || 0;
    const scrollbarCompensation = Math.max(0, window.innerWidth - docEl.clientWidth);

    savedState = {
      scrollY,
      docOverflow: docEl.style.overflow,
      docOverscroll: docEl.style.overscrollBehavior,
      docScrollBehavior: docEl.style.scrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      bodyPaddingRight: body.style.paddingRight,
    };

    docEl.style.overflow = "hidden";
    docEl.style.overscrollBehavior = "none";

    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    if (scrollbarCompensation > 0) {
      body.style.paddingRight = `${scrollbarCompensation}px`;
    }

    docEl.dataset.scrollLocked = "true";
    dispatchLockChange(true);
  }

  activeLockCount += 1;
}

export function unlockBackgroundScroll() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (activeLockCount === 0) return;

  activeLockCount -= 1;

  if (activeLockCount === 0) {
    const docEl = document.documentElement;
    const body = document.body;
    const snapshot = savedState;
    savedState = null;

    docEl.style.overflow = snapshot?.docOverflow ?? "";
    docEl.style.overscrollBehavior = snapshot?.docOverscroll ?? "";

    body.style.overflow = snapshot?.bodyOverflow ?? "";
    body.style.overscrollBehavior = snapshot?.bodyOverscroll ?? "";
    body.style.position = snapshot?.bodyPosition ?? "";
    body.style.top = snapshot?.bodyTop ?? "";
    body.style.left = snapshot?.bodyLeft ?? "";
    body.style.right = snapshot?.bodyRight ?? "";
    body.style.width = snapshot?.bodyWidth ?? "";
    body.style.paddingRight = snapshot?.bodyPaddingRight ?? "";

    delete docEl.dataset.scrollLocked;

    if (snapshot && snapshot.scrollY > 0) {
      docEl.style.scrollBehavior = "auto";
      window.scrollTo({ top: snapshot.scrollY, left: 0, behavior: "instant" });
      docEl.style.scrollBehavior = snapshot.docScrollBehavior ?? "";
    }

    dispatchLockChange(false);
  }
}

/**
 * Reference-counted background scroll lock for slide-out drawers and overlays.
 * Pins the document at its current scroll offset while any drawer remains mounted
 * (including closing animations) and restores the exact scroll position on close.
 */
export function useBodyScrollLock(locked = true) {
  useEffect(() => {
    if (!locked) return undefined;

    lockBackgroundScroll();
    return () => {
      unlockBackgroundScroll();
    };
  }, [locked]);
}

/**
 * Declarative mount guard for Framer Motion `<AnimatePresence>` slide-out
 * drawers so the lock persists through exit animations until unmount.
 */
export function BackgroundScrollLock() {
  useBodyScrollLock(true);
  return null;
}

export default useBodyScrollLock;
