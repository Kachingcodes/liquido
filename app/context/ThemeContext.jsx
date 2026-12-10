"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";

const THEME_STORAGE_KEY = "theme";
const THEME_CHANGE_EVENT = "liquido-theme-change";
const TRANSITION_DURATION_MS = 1050;

const ThemeContext = createContext({
  theme: "light",
  isTransitioning: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

function readStoredTheme() {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function subscribeToThemeStore(onStoreChange) {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event) => {
    if (!event || event.key === null || event.key === THEME_STORAGE_KEY) {
      onStoreChange();
    }
  };
  const handleCustom = () => onStoreChange();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(THEME_CHANGE_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, handleCustom);
  };
}

function syncDomClassFromTheme(nextTheme) {
  if (typeof document === "undefined") return;
  const isDark = nextTheme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

function persistAndApplyTheme(nextTheme) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // ignore storage write failures in private contexts
    }
  }
  syncDomClassFromTheme(nextTheme);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }
}

export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(
    subscribeToThemeStore,
    readStoredTheme,
    () => "light"
  );

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [fallbackWave, setFallbackWave] = useState(null);
  const transitionLockRef = useRef(false);

  // Sync DOM class ONLY from the authoritative stored value without overwriting storage on mount.
  useEffect(() => {
    syncDomClassFromTheme(theme);
  }, [theme]);

  const setTheme = useCallback(
    (targetTheme) => {
      const nextTheme = targetTheme === "dark" ? "dark" : "light";
      if (nextTheme === theme || transitionLockRef.current) return;

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        persistAndApplyTheme(nextTheme);
        return;
      }

      if (
        typeof document !== "undefined" &&
        typeof document.startViewTransition === "function"
      ) {
        transitionLockRef.current = true;
        setIsTransitioning(true);
        document.documentElement.dataset.themeTransition = nextTheme;

        try {
          const transition = document.startViewTransition(() => {
            flushSync(() => {
              persistAndApplyTheme(nextTheme);
            });
          });

          Promise.resolve(transition.finished)
            .catch(() => {})
            .finally(() => {
              delete document.documentElement.dataset.themeTransition;
              transitionLockRef.current = false;
              setIsTransitioning(false);
            });
        } catch {
          delete document.documentElement.dataset.themeTransition;
          transitionLockRef.current = false;
          setIsTransitioning(false);
          persistAndApplyTheme(nextTheme);
        }
        return;
      }

      // Graceful fallback wave curtain for browsers without View Transitions API
      transitionLockRef.current = true;
      setIsTransitioning(true);
      setFallbackWave(nextTheme);

      setTimeout(() => {
        persistAndApplyTheme(nextTheme);
      }, Math.round(TRANSITION_DURATION_MS * 0.48));

      setTimeout(() => {
        setFallbackWave(null);
        transitionLockRef.current = false;
        setIsTransitioning(false);
      }, TRANSITION_DURATION_MS);
    },
    [theme]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({
      theme,
      isTransitioning,
      setTheme,
      toggleTheme,
    }),
    [theme, isTransitioning, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}

      {fallbackWave && (
        <div
          aria-hidden="true"
          className="liquido-wave-fallback pointer-events-none fixed inset-0 z-[9999]"
        >
          <svg
            viewBox="0 0 1440 2400"
            preserveAspectRatio="none"
            className="w-full h-[240dvh]"
          >
            <path
              d="M0,0 L1440,0 L1440,1200 C1200,1130 960,1270 720,1200 C480,1130 240,1270 0,1200 Z"
              fill={fallbackWave === "dark" ? "#0B1220" : "#FFFFFF"}
            />
          </svg>
        </div>
      )}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
