"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, Loader2, ArrowRight } from "lucide-react";
import Image from "next/image";
import { Quicksand } from "next/font/google";
import { ADMIN_MODULES, hasPermission } from "@/lib/permissions";
import ThemeToggle from "@/app/components/ThemeToggle";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["600", "700"],
});


export default function AdminLogin() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();

    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/sessionLogin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data?.error || "Incorrect email or password.");
        return;
      }

      // Save admin email for the dashboard UI
      localStorage.setItem(
        "adminEmail",
        data.user?.email || email.trim().toLowerCase()
      );

      // Refresh the router so the server sees the new cookie
      router.refresh();

      let targetHref = "/admin/dashboard";
      try {
        const meRes = await fetch("/api/admin/me", { cache: "no-store" });
        if (meRes.ok) {
          const meData = await meRes.json();
          const firstPermitted = ADMIN_MODULES.find(
            (mod) =>
              mod.key !== "audit_logs" &&
              hasPermission(meData.user, mod.key, "view")
          );
          if (firstPermitted) {
            targetHref = firstPermitted.href;
          }
        }
      } catch {
        // default to /admin/dashboard
      }

      router.push(targetHref);
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-2 bg-white dark:bg-[#0B1220]">
      {/* Left Brand / Hero Panel */}
      <section className="relative overflow-hidden bg-[#193E67] text-white flex flex-col justify-between px-6 py-8 sm:px-14 sm:py-14">
        {/* Decorative top-right concentric arcs */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 420"
          fill="none"
          className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px]"
        >
          <circle cx="210" cy="210" r="110" stroke="rgba(255,255,255,0.06)" strokeWidth="1.5" />
          <circle cx="210" cy="210" r="165" stroke="rgba(255,255,255,0.05)" strokeWidth="1.5" />
          <circle cx="210" cy="210" r="220" stroke="rgba(255,255,255,0.04)" strokeWidth="1.5" />
        </svg>

        {/* Decorative bottom waves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 220"
          preserveAspectRatio="none"
          fill="none"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-44 sm:h-56"
        >
          <path
            d="M0 110 C 180 40, 340 160, 520 95 C 640 50, 720 45, 800 85 L 800 220 L 0 220 Z"
            fill="rgba(255,255,255,0.03)"
          />
          <path
            d="M0 120 C 180 50, 350 175, 535 105 C 655 60, 735 55, 800 95"
            stroke="rgba(143,192,244,0.16)"
            strokeWidth="1.5"
          />
          <path
            d="M0 165 C 210 95, 390 205, 580 140 C 690 102, 750 105, 800 130"
            stroke="rgba(143,192,244,0.12)"
            strokeWidth="1.5"
          />
          <path
            d="M0 202 C 240 145, 440 225, 640 175 C 720 155, 765 155, 800 170"
            stroke="rgba(143,192,244,0.09)"
            strokeWidth="1.5"
          />
        </svg>

        {/* Top-left Logo Badge */}
        <div className="relative z-10">
          <div className="inline-flex items-center rounded-2xl bg-[#273B53]/90 border border-white/10 shadow-xl px-5 py-3.5">
            <Image
              src="/logo.png"
              alt="Liquido"
              width={160}
              height={48}
              priority
              className="h-10 w-auto object-contain"
            />
          </div>
        </div>

        {/* Middle Headline & Copy */}
        <div className="relative z-10 my-12 lg:my-0 max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7FB8F2] mb-3.5">
            Admin Portal
          </p>

          <h1
            className={`${quick.className} text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.15] tracking-tight`}
          >
            <span className="block text-white">Manage Your Business.</span>
            <span className="block text-[#74B5F4]">Stay in Control.</span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
            Your central workspace for managing operations, monitoring
            activities and accessing business insights.
          </p>
        </div>

        {/* Bottom-left Footer Tagline */}
        <div className="relative z-10 flex items-center gap-3 text-xs text-slate-300/80">
          <span className="inline-block h-px w-8 bg-slate-300/40" />
          <span>Secure administrator access</span>
        </div>
      </section>

      {/* Right Login Form Panel */}
      <section className="relative flex items-center justify-center bg-white dark:bg-[#0B1220] px-6 py-10 sm:px-12">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle variant="surface" />
        </div>

        <div className="w-full max-w-[400px] pt-8 sm:pt-0">
          <div className="mb-8">
            <h2 className={`${quick.className} text-3xl font-bold text-[#0F172A] dark:text-slate-100`}>
              Welcome Back
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Sign in to access your Liquido Admin Portal.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-semibold text-gray-800"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-[#193E67] focus:ring-4 focus:ring-[#193E67]/10"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-semibold text-gray-800"
              >
                Password
              </label>

              <div className="relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-11 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-[#193E67] focus:ring-4 focus:ring-[#193E67]/10"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Forgot Password (greyed out for now) */}
            <div className="flex justify-end -mt-1">
              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Password reset is currently unavailable. Please contact your system administrator."
                className="text-xs font-medium text-gray-400 opacity-75 cursor-not-allowed select-none"
              >
                Forgot Password?
              </button>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#193E67] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#133154] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-xs text-gray-500">
            Need access? Contact your system administrator.
          </p>
        </div>
      </section>
    </main>
  );
}