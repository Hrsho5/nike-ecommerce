"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { notifySessionChange } from "@/context/CartContext";

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectPath =
    searchParams.get("redirect") === "/checkout"
      ? "/checkout"
      : "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSignup = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@gmail\.com$/.test(normalizedEmail)) {
      setError("Please use a valid Gmail address ending in @gmail.com.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/auth/signup", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email: normalizedEmail,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to create your account.");
        return;
      }

      if (!data.success || !data.user?.id) {
        setError(
          "Account created, but the session could not be verified."
        );
        return;
      }

      notifySessionChange();
      setSuccess(true);
    } catch (err) {
      console.error("Signup error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle =
    "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-4 py-3.5 text-base text-black outline-none transition placeholder:text-gray-400 focus:border-black sm:py-4 dark:border-gray-700 dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white";

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white px-4 py-10 text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white sm:px-6 sm:py-12 md:py-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 text-center sm:mb-10">
            <h1 className="text-4xl font-black italic tracking-tight text-black dark:text-white">
              NIKE
            </h1>

            <h2 className="mt-5 text-2xl font-semibold text-black dark:text-white sm:mt-6 sm:text-3xl">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 sm:text-base">
              Join us and get ready for your next move.
            </p>
          </div>

          {success ? (
            <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center dark:border-green-900 dark:bg-green-950/30 sm:p-6">
              <h3 className="text-xl font-semibold text-green-800 dark:text-green-400">
                Account created successfully!
              </h3>

              <p className="mt-2 text-sm text-green-700 dark:text-green-300">
                Your Nike account is ready. You are now signed in.
              </p>

              <button
                onClick={() => {
                  router.replace(redirectPath);
                  router.refresh();
                }}
                className="mt-6 inline-block w-full rounded-full bg-black px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 sm:w-auto"
              >
                {redirectPath === "/checkout"
                  ? "Continue to Checkout"
                  : "Continue Shopping"}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSignup} className="space-y-5 sm:space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                  Full Name
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  minLength={2}
                  autoComplete="name"
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                  Email Address
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your Gmail address"
                  required
                  autoComplete="email"
                  className={inputStyle}
                />

                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Only @gmail.com email addresses are accepted.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                  Password
                </label>

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                  Confirm Password
                </label>

                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={inputStyle}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="h-4 w-4 accent-black dark:accent-white"
                />
                Show password
              </label>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-black py-4 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>

              <p className="text-center text-sm text-gray-600 dark:text-gray-400">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-black underline dark:text-white"
                >
                  Log In
                </Link>
              </p>
            </form>
          )}

          <p className="mt-8 text-center text-xs text-gray-400 dark:text-gray-500">
            By creating an account, you agree to our Terms of Use
            and Privacy Policy.
          </p>
        </div>
      </main>
    </>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <>
          <Navbar />
          <main className="flex min-h-screen items-center justify-center bg-white transition-colors duration-200 dark:bg-[#111111]">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
              Loading signup page...
            </p>
          </main>
        </>
      }
    >
      <SignupContent />
    </Suspense>
  );
}