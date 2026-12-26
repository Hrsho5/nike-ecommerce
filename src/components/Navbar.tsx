"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCart, notifySessionChange } from "@/context/CartContext";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface LoggedInUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

const SESSION_EVENT = "nike-session-updated";
const SESSION_BROADCAST_KEY = "nike-session-broadcast";

export default function Navbar() {
  const { cartCount } = useCart();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState<LoggedInUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const requestVersion = useRef(0);

  const checkLogin = useCallback(async () => {
    const currentRequest = ++requestVersion.current;

    try {
      const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });

      if (currentRequest !== requestVersion.current) return;

      if (response.status === 401) {
        setUser(null);
        setAccountOpen(false);
        return;
      }

      if (!response.ok) return;

      const data = await response.json();

      if (currentRequest !== requestVersion.current) return;

      if (data.success && data.user?.id) {
        setUser(data.user);
      } else {
        setUser(null);
        setAccountOpen(false);
      }
    } catch {
      // Keep the current display if the request temporarily fails.
    }
  }, []);

  useEffect(() => {
    let active = true;

    const handleSessionChange = () => {
      if (active) {
        void checkLogin();
      }
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSION_BROADCAST_KEY) {
        handleSessionChange();
      }
    };

    const handleFocus = () => {
      handleSessionChange();
    };

    let channel: BroadcastChannel | null = null;

    if ("BroadcastChannel" in window) {
      try {
        channel = new BroadcastChannel(SESSION_EVENT);
        channel.addEventListener("message", handleSessionChange);
      } catch {
        channel = null;
      }
    }

    window.addEventListener(SESSION_EVENT, handleSessionChange);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", handleFocus);

    // Defer the initial check until after the effect completes.
    void Promise.resolve().then(() => {
      if (active) {
        void checkLogin();
      }
    });

    return () => {
      active = false;
      requestVersion.current += 1;

      window.removeEventListener(SESSION_EVENT, handleSessionChange);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);

      channel?.removeEventListener("message", handleSessionChange);
      channel?.close();
    };
  }, [checkLogin]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    requestVersion.current += 1;

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      requestVersion.current += 1;

      setUser(null);
      setAccountOpen(false);
      setMenuOpen(false);

      notifySessionChange();

      router.replace("/");
      router.refresh();
    } catch {
      alert("Unable to log out. Please try again.");
      void checkLogin();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <nav className="relative z-50 w-full bg-white px-4 py-4 text-black sm:px-6 sm:py-5 lg:px-10">
      <div className="flex items-center justify-between gap-3">
        {/* Nike Logo */}
        <Link
          href="/"
          className="shrink-0 text-3xl font-extrabold italic"
          onClick={() => setMenuOpen(false)}
        >
          NIKE
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-5 font-medium lg:flex xl:gap-8">
          <Link
            href="/products?category=Men"
            className="whitespace-nowrap transition hover:text-gray-500"
          >
            Men
          </Link>

          <Link
            href="/products?category=Women"
            className="whitespace-nowrap transition hover:text-gray-500"
          >
            Women
          </Link>

          <Link
            href="/products?category=Kids"
            className="whitespace-nowrap transition hover:text-gray-500"
          >
            Kids
          </Link>

          <Link
            href="/products?category=New"
            className="whitespace-nowrap transition hover:text-gray-500"
          >
            New Releases
          </Link>
        </div>

        {/* Right Side */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-5 lg:gap-4 xl:gap-5">
          {/* Desktop Search */}
          <Link
            href="/products"
            className="hidden text-sm font-medium transition hover:text-gray-500 sm:block lg:hidden xl:block"
          >
            Search
          </Link>

          {/* Mobile and Tablet Search Icon */}
          <Link
            href="/products"
            aria-label="Search products"
            title="Search products"
            className="flex items-center justify-center transition hover:text-gray-500 sm:hidden lg:flex xl:hidden"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
          </Link>

          {/* Cart */}
          <Link
            href="/cart"
            className="whitespace-nowrap text-sm font-medium transition hover:text-gray-500"
          >
            Bag ({cartCount})
          </Link>

          {/* Desktop Customer Account */}
          <div className="relative hidden items-center gap-4 lg:flex">
            {user ? (
              <button
                type="button"
                onClick={() => setAccountOpen(!accountOpen)}
                className="whitespace-nowrap text-sm font-semibold transition hover:text-gray-500"
                aria-expanded={accountOpen}
              >
                Hi, {user.name.split(" ")[0]} ▾
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  className="whitespace-nowrap text-sm font-medium transition hover:text-gray-500"
                >
                  Sign In
                </Link>

                <Link
                  href="/signup"
                  className="whitespace-nowrap rounded-full bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700 xl:px-5"
                >
                  Join Us
                </Link>
              </>
            )}

            {user && accountOpen && (
              <div className="absolute right-0 top-full mt-4 w-52 rounded-lg border border-gray-200 bg-white p-4 shadow-lg">
                <p className="mb-3 truncate text-sm font-semibold">
                  {user.email}
                </p>

                <div className="flex flex-col gap-4 text-sm">
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setAccountOpen(false)}
                      className="font-semibold text-black hover:text-gray-500"
                    >
                      Admin Dashboard
                    </Link>
                  )}

                  <Link
                    href="/account"
                    onClick={() => setAccountOpen(false)}
                  >
                    My Account
                  </Link>

                  <Link
                    href="/orders"
                    onClick={() => setAccountOpen(false)}
                  >
                    My Orders
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="text-left font-medium text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile and Tablet Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex shrink-0 flex-col gap-1.5 lg:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <span
              className={`h-0.5 w-6 bg-black transition ${
                menuOpen ? "translate-y-2 rotate-45" : ""
              }`}
            />

            <span
              className={`h-0.5 w-6 bg-black transition ${
                menuOpen ? "opacity-0" : ""
              }`}
            />

            <span
              className={`h-0.5 w-6 bg-black transition ${
                menuOpen ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Mobile and Tablet Navigation Menu */}
      {menuOpen && (
        <div className="absolute left-0 top-full flex max-h-[calc(100vh-80px)] w-full flex-col gap-5 overflow-y-auto border-t border-gray-100 bg-white px-6 py-6 font-medium shadow-lg lg:hidden">
          <Link
            href="/products?category=Men"
            onClick={() => setMenuOpen(false)}
          >
            Men
          </Link>

          <Link
            href="/products?category=Women"
            onClick={() => setMenuOpen(false)}
          >
            Women
          </Link>

          <Link
            href="/products?category=Kids"
            onClick={() => setMenuOpen(false)}
          >
            Kids
          </Link>

          <Link
            href="/products?category=New"
            onClick={() => setMenuOpen(false)}
          >
            New Releases
          </Link>

          <Link
            href="/products"
            onClick={() => setMenuOpen(false)}
          >
            Search Products
          </Link>

          <div className="border-t border-gray-200 pt-4">
            {user ? (
              <>
                <p className="mb-3 text-sm text-gray-500">
                  Welcome, {user.name}
                </p>

                <div className="flex flex-col gap-4">
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="font-semibold text-black"
                    >
                      Admin Dashboard
                    </Link>
                  )}

                  <Link
                    href="/account"
                    onClick={() => setMenuOpen(false)}
                  >
                    My Account
                  </Link>

                  <Link
                    href="/orders"
                    onClick={() => setMenuOpen(false)}
                  >
                    My Orders
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="text-left text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-4">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign In
                </Link>

                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                >
                  Join Us
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}