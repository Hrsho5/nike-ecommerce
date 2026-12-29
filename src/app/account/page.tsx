
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { notifySessionChange } from "@/context/CartContext";

interface AccountUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string | null;
}

const SESSION_EVENT = "nike-session-updated";
const SESSION_BROADCAST_KEY = "nike-session-broadcast";

export default function AccountPage() {
  const router = useRouter();

  const [user, setUser] = useState<AccountUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const [passwordDropdownOpen, setPasswordDropdownOpen] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  const requestVersion = useRef(0);
  const mountedRef = useRef(false);
  const logoutInProgressRef = useRef(false);

  // Load the currently authenticated account.
  const loadAccount = useCallback(async () => {
    if (!mountedRef.current) return;

    const currentRequest = ++requestVersion.current;

    try {
      const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      // Ignore outdated requests and requests after unmounting.
      if (
        !mountedRef.current ||
        currentRequest !== requestVersion.current
      ) {
        return;
      }

      if (response.status === 401 || !data.success) {
        setUser(null);
        router.replace("/login");
        return;
      }

      if (response.ok && data.user?.id) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      if (
        mountedRef.current &&
        currentRequest === requestVersion.current
      ) {
        console.error("Account loading error:", error);
      }
    } finally {
      if (
        mountedRef.current &&
        currentRequest === requestVersion.current
      ) {
        setLoading(false);
      }
    }
  }, [router]);

  // Initial account loading and cross-tab session synchronization.
  useEffect(() => {
    mountedRef.current = true;

    const handleSessionChange = () => {
      void loadAccount();
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSION_BROADCAST_KEY) {
        void loadAccount();
      }
    };

    let channel: BroadcastChannel | null = null;

    if ("BroadcastChannel" in window) {
      try {
        channel = new BroadcastChannel(SESSION_EVENT);

        channel.addEventListener(
          "message",
          handleSessionChange
        );
      } catch {
        channel = null;
      }
    }

    window.addEventListener(
      SESSION_EVENT,
      handleSessionChange
    );

    window.addEventListener(
      "storage",
      handleStorageChange
    );

    window.addEventListener(
      "focus",
      handleSessionChange
    );

    // Defer the initial request to avoid synchronous state updates
    // inside the effect.
    void Promise.resolve().then(() => {
      if (mountedRef.current) {
        void loadAccount();
      }
    });

    return () => {
      mountedRef.current = false;

      // Invalidate any pending account requests.
      requestVersion.current += 1;

      window.removeEventListener(
        SESSION_EVENT,
        handleSessionChange
      );

      window.removeEventListener(
        "storage",
        handleStorageChange
      );

      window.removeEventListener(
        "focus",
        handleSessionChange
      );

      channel?.removeEventListener(
        "message",
        handleSessionChange
      );

      channel?.close();
    };
  }, [loadAccount]);

  // Sign out the current user.
  async function handleLogout() {
    if (logoutInProgressRef.current) return;

    logoutInProgressRef.current = true;
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      // Prevent older account requests from updating the page.
      requestVersion.current += 1;

      setUser(null);

      // Notify other tabs about the session change.
      notifySessionChange();

      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);

      alert("Unable to log out. Please try again.");

      void loadAccount();
    } finally {
      logoutInProgressRef.current = false;
      setLoggingOut(false);
    }
  }

  // Change the current user's password.
  async function handleChangePassword(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword.length < 8) {
      setPasswordError(
        "New password must be at least 8 characters long."
      );
      return;
    }

    if (newPassword.length > 128) {
      setPasswordError(
        "New password cannot exceed 128 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from your current password."
      );
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await fetch(
        "/api/auth/change-password",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setPasswordError(
          data.message || "Unable to change password."
        );
        return;
      }

      setPasswordSuccess(
        "Password changed successfully. Please log in again."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // The server should revoke the existing sessions.
      // Notify other tabs to refresh their authentication state.
      requestVersion.current += 1;
      setUser(null);

      notifySessionChange();

      alert(
        "Password changed successfully. Please log in again."
      );

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Password change error:", error);

      setPasswordError(
        "Unable to change password. Please try again."
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-[50vh] items-center justify-center bg-white px-4 text-black dark:bg-[#111111] dark:text-white">
          <p className="text-gray-500 dark:text-gray-400">
            Loading your account...
          </p>
        </main>
      </>
    );
  }

  if (!user) {
    return null;
  }

  const createdAt = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN")
    : "Not available";

  return (
    <>
      <Navbar />

      <main className="w-full bg-white px-4 py-8 text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white sm:px-6 sm:py-10 md:px-10 md:py-12 lg:px-16">
        <div className="mx-auto w-full max-w-5xl">
          <div className="mb-7 sm:mb-9">
            <h1 className="text-2xl font-bold sm:text-3xl">
              My Account
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 sm:text-base">
              Welcome back, {user.name}.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-3 xl:gap-8">
            <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-6 xl:col-span-2">
              <h2 className="mb-5 text-lg font-semibold sm:mb-6 sm:text-xl">
                Account Information
              </h2>

              <div className="space-y-5">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Full Name
                  </p>

                  <p className="mt-1 wrap-break-words font-medium">
                    {user.name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Email Address
                  </p>

                  <p className="mt-1 break-all font-medium">
                    {user.email}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Account Type
                  </p>

                  <p className="mt-1 font-medium capitalize">
                    {user.role}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Member Since
                  </p>

                  <p className="mt-1 font-medium">
                    {createdAt}
                  </p>
                </div>
              </div>
            </section>

            <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-6">
              <h2 className="mb-5 text-lg font-semibold sm:text-xl">
                Quick Links
              </h2>

              <div className="space-y-3 sm:space-y-4">
                <Link
                  href="/orders"
                  className="block rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-black transition hover:bg-gray-200 dark:bg-[#292929] dark:text-white dark:hover:bg-[#383838]"
                >
                  My Orders →
                </Link>

                <Link
                  href="/products"
                  className="block rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-black transition hover:bg-gray-200 dark:bg-[#292929] dark:text-white dark:hover:bg-[#383838]"
                >
                  Continue Shopping →
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="w-full rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-gray-200"
                >
                  {loggingOut ? "Signing Out..." : "Sign Out"}
                </button>
              </div>
            </section>
          </div>

          {/* Change Password Dropdown */}
          <section className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#333333] dark:bg-[#1c1c1c]">
            <button
              type="button"
              onClick={() =>
                setPasswordDropdownOpen((previous) => !previous)
              }
              aria-expanded={passwordDropdownOpen}
              aria-controls="change-password-content"
              className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-gray-50 dark:hover:bg-[#252525] sm:p-6"
            >
              <div>
                <h2 className="text-lg font-semibold sm:text-xl">
                  Change Password
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Update your password to keep your account secure.
                </p>
              </div>

              <span
                aria-hidden="true"
                className={`shrink-0 text-xl transition-transform duration-200 ${
                  passwordDropdownOpen ? "rotate-180" : ""
                }`}
              >
                ↓
              </span>
            </button>

            {passwordDropdownOpen && (
              <div
                id="change-password-content"
                className="border-t border-gray-200 p-5 dark:border-[#333333] sm:p-6"
              >
                <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
                  You will need to log in again after changing your
                  password.
                </p>

                <form
                  onSubmit={handleChangePassword}
                  className="max-w-xl space-y-5"
                >
                  <div>
                    <label
                      htmlFor="currentPassword"
                      className="mb-2 block text-sm font-medium"
                    >
                      Current Password
                    </label>

                    <input
                      id="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-black outline-none transition placeholder:text-gray-400 focus:border-black dark:border-[#444444] dark:bg-[#252525] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white"
                      placeholder="Enter current password"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="newPassword"
                      className="mb-2 block text-sm font-medium"
                    >
                      New Password
                    </label>

                    <input
                      id="newPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-black outline-none transition placeholder:text-gray-400 focus:border-black dark:border-[#444444] dark:bg-[#252525] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white"
                      placeholder="Enter new password"
                    />

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Minimum 8 characters.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-2 block text-sm font-medium"
                    >
                      Confirm New Password
                    </label>

                    <input
                      id="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-black outline-none transition placeholder:text-gray-400 focus:border-black dark:border-[#444444] dark:bg-[#252525] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white"
                      placeholder="Confirm new password"
                    />
                  </div>

                  {passwordError && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
                    >
                      {passwordError}
                    </p>
                  )}

                  {passwordSuccess && (
                    <p
                      role="status"
                      className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/40 dark:text-green-300"
                    >
                      {passwordSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="w-full rounded-lg bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-gray-200 sm:w-auto"
                  >
                    {passwordLoading
                      ? "Updating Password..."
                      : "Update Password"}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
