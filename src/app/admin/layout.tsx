
"use client";

import Link from "next/link";
import { ReactNode, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminNavigation from "@/components/AdminNavigation";

const SESSION_EVENT = "nike-session-updated";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin";
}

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const verifyAdmin = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.user) {
        setUser(null);
        router.replace("/login");
        return;
      }

      if (data.user.role !== "admin") {
        setUser(null);
        router.replace("/");
        return;
      }

      setUser(data.user);
      setError("");
    } catch (err) {
      console.error("Admin authentication error:", err);
      setError("Unable to verify admin access. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    let requestVersion = 0;

    const checkAdmin = async () => {
      const currentVersion = ++requestVersion;

      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (!active || currentVersion !== requestVersion) return;

        if (!response.ok || !data.user) {
          setUser(null);
          router.replace("/login");
          return;
        }

        if (data.user.role !== "admin") {
          setUser(null);
          router.replace("/");
          return;
        }

        setUser(data.user);
        setError("");
      } catch (err) {
        if (!active || currentVersion !== requestVersion) return;

        console.error("Admin authentication error:", err);
        setError("Unable to verify admin access. Please try again.");
      } finally {
        if (active && currentVersion === requestVersion) {
          setLoading(false);
        }
      }
    };

    const handleSessionChange = () => {
      void checkAdmin();
    };

    const handleFocus = () => {
      void checkAdmin();
    };

    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("nike-session")
        : null;

    if (channel) {
      channel.onmessage = handleSessionChange;
    }

    window.addEventListener(SESSION_EVENT, handleSessionChange);
    window.addEventListener("storage", handleSessionChange);
    window.addEventListener("focus", handleFocus);

    void checkAdmin();

    return () => {
      active = false;
      requestVersion++;

      channel?.close();

      window.removeEventListener(SESSION_EVENT, handleSessionChange);
      window.removeEventListener("storage", handleSessionChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <p className="text-sm font-semibold text-gray-600">
          Verifying admin access...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-100 px-4">
        <p className="text-center text-sm font-semibold text-red-600">
          {error}
        </p>

        <button
          onClick={() => {
            setLoading(true);
            setError("");
            void verifyAdmin();
          }}
          className="rounded-lg bg-black px-5 py-3 text-sm font-semibold text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-black px-5 py-8 text-white md:flex">
        <Link
          href="/admin"
          className="text-2xl font-black italic text-white"
        >
          NIKE
        </Link>

        <p className="mt-2 text-xs font-semibold tracking-widest text-gray-400">
          ADMIN PANEL
        </p>

        <AdminNavigation />

        <div className="mt-auto border-t border-gray-800 pt-6">
          <p className="text-sm text-gray-400">Logged in as</p>

          <p className="mt-1 wrap-break-word font-semibold text-white">
            {user.name}
          </p>

          <Link
            href="/"
            className="mt-5 block text-sm text-gray-400 transition hover:text-white"
          >
            ← Back to Store
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-black px-5 py-8 text-white shadow-xl transition-transform duration-300 md:hidden ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <Link
            href="/admin"
            onClick={() => setMobileMenuOpen(false)}
            className="text-2xl font-black italic text-white"
          >
            NIKE
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg px-3 py-2 text-2xl text-gray-400 transition hover:bg-gray-800 hover:text-white"
          >
            ×
          </button>
        </div>

        <p className="mt-2 text-xs font-semibold tracking-widest text-gray-400">
          ADMIN PANEL
        </p>

        <AdminNavigation onNavigate={() => setMobileMenuOpen(false)} />

        <div className="mt-auto border-t border-gray-800 pt-6">
          <p className="text-sm text-gray-400">Logged in as</p>

          <p className="mt-1 wrap-break-word font-semibold text-white">
            {user.name}
          </p>

          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-5 block text-sm text-gray-400 transition hover:text-white"
          >
            ← Back to Store
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-xl text-gray-800 transition hover:bg-gray-100"
          >
            ☰
          </button>

          <Link
            href="/admin"
            className="text-xl font-black italic text-black"
          >
            NIKE
          </Link>

          <span className="text-xs font-semibold text-gray-500">
            ADMIN
          </span>
        </header>

        <main className="min-w-0 p-4 sm:p-6 md:p-8 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
