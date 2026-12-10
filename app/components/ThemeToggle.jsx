"use client";

import { useSyncExternalStore } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/app/context/ThemeContext";

const emptySubscribe = () => () => {};

export default function ThemeToggle({
  variant = "glass",
  showLabel = false,
  className = "",
}) {
  const { theme, isTransitioning, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && theme === "dark";

  const variantClasses =
    variant === "sidebar"
      ? "bg-white/10 hover:bg-white/20 text-white border border-white/20"
      : variant === "solid"
        ? "bg-[#1C4672] hover:bg-[#16395d] text-white border border-transparent dark:bg-[#1E3A5F] dark:hover:bg-[#284D7B]"
        : variant === "surface"
          ? "bg-white hover:bg-gray-100 text-[#1C4672] border border-gray-200 dark:bg-[#111C2E] dark:text-[#8FC0F4] dark:border-[#1E304A] dark:hover:bg-[#18263E]"
          : "bg-white/15 hover:bg-white/25 text-white border border-white/25";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      disabled={isTransitioning}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer disabled:cursor-wait shrink-0 ${variantClasses} ${className}`}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        {isDark ? (
          <Sun size={16} className="text-amber-300 transition-transform duration-300" />
        ) : (
          <Moon size={16} className="transition-transform duration-300" />
        )}
      </span>
      {showLabel && (
        <span className="whitespace-nowrap">
          {isDark ? "Light Mode" : "Dark Mode"}
        </span>
      )}
    </button>
  );
}
