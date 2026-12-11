"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface LoggedInUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function Navbar() {
  const { cartCount } = useCart();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState<LoggedInUser | null>(null);

  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (response.ok && data.success) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    }

    checkLogin();
  }, []);

  async function handleLogout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      setUser(null);
      setAccountOpen(false);
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      alert("Unable to log out. Please try again.");
    }
  }

  return (
    <nav className="relative z-50 w-full bg-white px-6 py-5 text-black md:px-10">
      <div className="flex items-center justify-between">
        {/* Nike Logo */}
        <Link
          href="/"
          className="text-3xl font-extrabold italic"
          onClick={() => setMenuOpen(false)}
        >
          NIKE
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 font-medium md:flex">
          <Link href="/products?category=Men" className="transition hover:text-gray-500">
            Men
          </Link>

          <Link href="/products?category=Women" className="transition hover:text-gray-500">
            Women
          </Link>

          <Link href="/products?category=Kids" className="transition hover:text-gray-500">
            Kids
          </Link>

          <Link href="/products?category=New" className="transition hover:text-gray-500">
            New Releases
          </Link>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-5">
          <Link
            href="/products"
            className="hidden text-sm font-medium transition hover:text-gray-500 sm:block"
          >
            Search
          </Link>

          <Link
            href="/cart"
            className="text-sm font-medium transition hover:text-gray-500"
          >
            Bag ({cartCount})
          </Link>

          {/* Customer Account */}
          <div className="relative hidden items-center gap-4 md:flex">
            {user ? (
              <button
                type="button"
                onClick={() => setAccountOpen(!accountOpen)}
                className="text-sm font-semibold transition hover:text-gray-500"
              >
                Hi, {user.name.split(" ")[0]} ▾
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium transition hover:text-gray-500"
                >
                  Sign In
                </Link>

                <Link
                  href="/signup"
                  className="rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700"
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
                  <Link href="/account" onClick={() => setAccountOpen(false)}>
                    My Account
                  </Link>

                  <Link href="/orders" onClick={() => setAccountOpen(false)}>
                    My Orders
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-left font-medium text-red-600"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex flex-col gap-1.5 md:hidden"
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

      {/* Mobile Navigation Menu */}
      {menuOpen && (
        <div className="absolute left-0 top-full flex w-full flex-col gap-5 border-t border-gray-100 bg-white px-6 py-6 font-medium shadow-lg md:hidden">
          <Link href="/products?category=Men" onClick={() => setMenuOpen(false)}>
            Men
          </Link>

          <Link href="/products?category=Women" onClick={() => setMenuOpen(false)}>
            Women
          </Link>

          <Link href="/products?category=Kids" onClick={() => setMenuOpen(false)}>
            Kids
          </Link>

          <Link href="/products?category=New" onClick={() => setMenuOpen(false)}>
            New Releases
          </Link>

          <Link href="/products" onClick={() => setMenuOpen(false)}>
            Search Products
          </Link>

          <div className="border-t border-gray-200 pt-4">
            {user ? (
              <>
                <p className="mb-3 text-sm text-gray-500">
                  Welcome, {user.name}
                </p>

                <div className="flex flex-col gap-4">
                  <Link href="/account" onClick={() => setMenuOpen(false)}>
                    My Account
                  </Link>

                  <Link href="/orders" onClick={() => setMenuOpen(false)}>
                    My Orders
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-left text-red-600"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-4">
                <Link href="/login" onClick={() => setMenuOpen(false)}>
                  Sign In
                </Link>

                <Link href="/signup" onClick={() => setMenuOpen(false)}>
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