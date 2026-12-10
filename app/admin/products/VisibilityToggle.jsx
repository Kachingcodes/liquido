"use client";

export default function VisibilityToggle({
  isVisible = true,
  disabled = false,
  onToggle,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(isVisible)}
      aria-label={isVisible ? "Hide product from store" : "Show product on store"}
      disabled={disabled}
      onClick={disabled ? undefined : onToggle}
      className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#1C4672]/30 ${
        isVisible
          ? "bg-emerald-600 dark:bg-emerald-500"
          : "bg-slate-300 dark:bg-slate-600"
      } ${disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
          isVisible ? "translate-x-8" : "translate-x-1"
        }`}
      />

      <span
        className={`absolute text-[10px] font-bold tracking-wide uppercase ${
          isVisible
            ? "left-2 text-white"
            : "right-2 text-slate-600 dark:text-slate-200"
        }`}
      >
        {isVisible ? "ON" : "OFF"}
      </span>
    </button>
  );
}
