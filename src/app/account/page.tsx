
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

const SESSION_KEY = "nike-tab-session";

interface AccountUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string | null;
}

export default function AccountPage() {
  const router = useRouter();

  const [user, setUser] = useState<AccountUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      const token = sessionStorage.getItem(SESSION_KEY);

      if (!token) {
        router.replace("/login");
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

        if (!response.ok || !data.success) {
          sessionStorage.removeItem(SESSION_KEY);

          if (active) {
            router.replace("/login");
          }

          return;
        }

        if (active) {
          setUser(data.user);
          setLoading(false);
        }
      } catch (error) {
        console.error("Account loading error:", error);

        if (active) {
          setLoading(false);
        }
      }
    }

    loadAccount();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    const token = sessionStorage.getItem(SESSION_KEY);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      });
    } catch (error) {
      console.error("Logout error:", error);
    }

    sessionStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event("nike-session-updated"));

    router.replace("/");
    router.refresh();
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen items-center justify-center">
          <p className="text-gray-500">Loading your account...</p>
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

      <main className="min-h-screen bg-white px-5 py-12">
        <div className="mx-auto max-w-5xl">

          <div className="mb-10">
            <h1 className="text-3xl font-bold text-black">
              My Account
            </h1>

            <p className="mt-2 text-gray-500">
              Welcome back, {user.name}.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">

            <section className="rounded-xl border border-gray-200 p-6 md:col-span-2">
              <h2 className="mb-6 text-xl font-semibold text-black">
                Account Information
              </h2>

              <div className="space-y-5">

                <div>
                  <p className="text-sm text-gray-500">Full Name</p>
                  <p className="mt-1 font-medium text-black">
                    {user.name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Email Address</p>
                  <p className="mt-1 font-medium text-black">
                    {user.email}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Account Type</p>
                  <p className="mt-1 font-medium capitalize text-black">
                    {user.role}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Member Since</p>
                  <p className="mt-1 font-medium text-black">
                    {createdAt}
                  </p>
                </div>

              </div>
            </section>

            <section className="rounded-xl border border-gray-200 p-6">
              <h2 className="mb-5 text-xl font-semibold text-black">
                Quick Links
              </h2>

              <div className="space-y-4">

                <Link
                  href="/orders"
                  className="block rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-black transition hover:bg-gray-200"
                >
                  My Orders →
                </Link>

                <Link
                  href="/products"
                  className="block rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-black transition hover:bg-gray-200"
                >
                  Continue Shopping →
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
                >
                  Sign Out
                </button>

              </div>
            </section>

          </div>
        </div>
      </main>
    </>
  );
}
