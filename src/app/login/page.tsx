
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";

const SESSION_KEY = "nike-tab-session";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectPath =
    searchParams.get("redirect") === "/checkout"
      ? "/checkout"
      : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);

  // Check whether this tab already has a valid session.
  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      const token = sessionStorage.getItem(SESSION_KEY);

      if (!token) {
        if (active) setCheckingSession(false);
        return;
      }

      try {
        const response = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!active) return;

        if (response.ok && data.success) {
          router.replace(redirectPath);
          return;
        }

        sessionStorage.removeItem(SESSION_KEY);
      } catch {
        // Allow the login form to appear if session checking fails.
      }

      if (active) {
        setCheckingSession(false);
      }
    }

    void checkExistingSession();

    return () => {
      active = false;
    };
  }, [router, redirectPath]);

  async function handleLogin(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.message || "Login failed. Please try again."
        );
        return;
      }

      if (!data.sessionToken) {
        setError(
          "Login succeeded, but a session could not be created."
        );
        return;
      }

      // Save this account's session only in the current tab.
      sessionStorage.setItem(SESSION_KEY, data.sessionToken);

      window.dispatchEvent(
        new Event("nike-session-updated")
      );

      // Return the user to the requested destination.
      router.replace(redirectPath);
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-black opacity-100 placeholder:text-gray-400 outline-none autofill:bg-white autofill:text-black focus:border-black";

  if (checkingSession) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-screen items-center justify-center bg-white">
          <p className="text-sm font-medium text-gray-600">
            Checking your session...
          </p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white px-5 py-16">
        <div className="mx-auto max-w-md">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-black italic tracking-tighter">
              NIKE
            </h1>

            <h2 className="mt-6 text-2xl font-semibold text-black">
              Welcome Back
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Sign in to your Nike account.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-black">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                autoComplete="email"
                className={inputStyle}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-black">
                Password
              </label>

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
                className={inputStyle}
              />

              <label className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) =>
                    setShowPassword(e.target.checked)
                  }
                />
                Show password
              </label>
            </div>

            {error && (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-black py-4 font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-600">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-black underline"
            >
              Join Us
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
