"use client";
import { useState, useEffect } from "react";
import { auth } from "../../firebase/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "next/navigation";
import {Eye, EyeOff, Lock, Mail, Loader2, ShieldCheck } from "lucide-react";
import Image from "next/image";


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

      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;

// Save admin email for the dashboard UI
localStorage.setItem("adminEmail", user.email || "");

// Get the Firebase ID token
const idToken = await user.getIdToken(true);

// Exchange it for a secure session cookie
const response = await fetch("/api/sessionLogin", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    idToken,
  }),
});

if (!response.ok) {
  throw new Error("Failed to create session.");
}

// Refresh the router so the server sees the new cookie
router.refresh();

// Go to dashboard
router.push("/admin/dashboard");
    } catch (err) {
      switch (err.code) {
        case "auth/invalid-email":
          setError("Please enter a valid email address.");
          break;

        case "auth/invalid-credential":
        case "auth/user-not-found":
        case "auth/wrong-password":
          setError("Incorrect email or password.");
          break;

        case "auth/too-many-requests":
          setError(
            "Too many failed attempts. Please try again later."
          );
          break;

        default:
          setError("Unable to sign in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-white via-gray-50 to-primary/5 p-6">
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-gray-700 p-4 md:p-8 shadow-2xl">

        {/* Logo */}

        <div className="mb-8 text-center">
          <div className="mx-auto flex h-30 w-60 items-center justify-center">
            <Image
              src="/logo.png"
              alt="Icon"
              width={280}
              height={280}
            />
          </div>

          {/* <h1 className="text-3xl font-semibold">
            LIQUIDO
          </h1> */}

          <p className="text-gray-200">
            Admin Portal
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="space-y-5"
        >
          {/* Email */}

          <div>
            <label className="mb-2 block text-white text-sm font-medium">
              Email
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-900"
              />

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                className="w-full rounded-xl text-white border border-gray-300 py-3 pl-12 pr-4 outline-none transition focus:border-white"
              />
            </div>
          </div>

          {/* Password */}

          <div>
            <label className="mb-2 block text-white text-sm font-medium">
              Password
            </label>

            <div className="relative">
              <Lock
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-900"
              />

              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="Enter your password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                className="w-full rounded-xl text-white border border-gray-300 py-3 pl-12 pr-12 outline-none transition focus:border-white"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-900 hover:text-primary"
              >
                {showPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </button>
            </div>
          </div>

          {/* Error */}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Button */}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center rounded-xl bg-gray-200 py-3 font-medium text-gray-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2
                  size={18}
                  className="mr-2 animate-spin"
                />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>
      </div>
    </main>
  );
}