"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useCart, notifySessionChange } from "@/context/CartContext";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface LoggedInUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface SearchProduct {
  id: number;
  name: string;
  category: string;
  price: string | number;
  productCollection?: string;
}

const SESSION_EVENT = "nike-session-updated";
const SESSION_BROADCAST_KEY = "nike-session-broadcast";
const PRODUCT_SEARCH_EVENT = "nike-product-search";
const THEME_STORAGE_KEY = "nike-theme";
const THEME_EVENT = "nike-theme-updated";

export default function Navbar() {
  const { cartCount } = useCart();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchProducts, setSearchProducts] = useState<SearchProduct[]>([]);
  const [searchProductsLoading, setSearchProductsLoading] = useState(false);
  const [user, setUser] = useState<LoggedInUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const requestVersion = useRef(0);

  // Load the saved theme without synchronously updating React state.
  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const shouldUseDarkMode = savedTheme === "dark";

    document.documentElement.classList.toggle("dark", shouldUseDarkMode);

    const timeoutId = window.setTimeout(() => {
      setDarkMode(shouldUseDarkMode);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  // Synchronize theme changes across browser tabs and theme events.
  useEffect(() => {
    const handleThemeChange = () => {
      setDarkMode(document.documentElement.classList.contains("dark"));
    };

    const handleThemeStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        const shouldUseDarkMode = event.newValue === "dark";

        document.documentElement.classList.toggle(
          "dark",
          shouldUseDarkMode
        );

        handleThemeChange();
      }
    };

    window.addEventListener(THEME_EVENT, handleThemeChange);
    window.addEventListener("storage", handleThemeStorage);

    return () => {
      window.removeEventListener(THEME_EVENT, handleThemeChange);
      window.removeEventListener("storage", handleThemeStorage);
    };
  }, []);

  // Switch between light and dark themes.
  const toggleTheme = () => {
    const nextDarkMode =
      !document.documentElement.classList.contains("dark");

    document.documentElement.classList.toggle("dark", nextDarkMode);

    localStorage.setItem(
      THEME_STORAGE_KEY,
      nextDarkMode ? "dark" : "light"
    );

    setDarkMode(nextDarkMode);

    window.dispatchEvent(new Event(THEME_EVENT));
  };

  // Load products when the search box is opened.
  useEffect(() => {
    if (!searchOpen || searchProducts.length > 0) return;

    const controller = new AbortController();

    const loadSearchProducts = async () => {
      try {
        const response = await fetch("/api/products", {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) return;

        const data = await response.json();

        if (data.success && Array.isArray(data.products)) {
          setSearchProducts(data.products);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          // Suggestions are optional; keep the rest of the navbar usable.
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchProductsLoading(false);
        }
      }
    };

    void loadSearchProducts();

    return () => {
      controller.abort();
    };
  }, [searchOpen, searchProducts.length]);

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

  // Keep login status synchronized across tabs.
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

  // Update the search suggestions immediately as the user types.
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);

    window.dispatchEvent(
      new CustomEvent(PRODUCT_SEARCH_EVENT, {
        detail: value,
      })
    );
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = searchQuery.trim();
    const params = new URLSearchParams();

    if (query) {
      params.set("search", query);
    }

    setSearchOpen(false);
    setMenuOpen(false);

    router.push(
      params.toString() ? `/products?${params.toString()}` : "/products"
    );
  };

  const openSearch = () => {
    const currentSearch =
      new URLSearchParams(window.location.search).get("search") ?? "";

    setSearchOpen((previous) => {
      const nextOpen = !previous;

      if (nextOpen && searchProducts.length === 0) {
        setSearchProductsLoading(true);
      }

      return nextOpen;
    });

    setSearchQuery(currentSearch);
    setMenuOpen(false);
  };

  const closeMobileMenu = () => {
    setMenuOpen(false);
  };

  // Match partial product names, categories, and collections.
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  const matchingSearchProducts = normalizedSearchQuery
    ? searchProducts
        .filter((product) => {
          const name = product.name?.toLowerCase() ?? "";
          const category = product.category?.toLowerCase() ?? "";
          const productCollection =
            product.productCollection?.toLowerCase() ?? "";

          return (
            name.includes(normalizedSearchQuery) ||
            category.includes(normalizedSearchQuery) ||
            productCollection.includes(normalizedSearchQuery)
          );
        })
        .slice(0, 6)
    : [];

  return (
    <nav className="relative z-50 w-full bg-white px-4 py-4 text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white sm:px-6 sm:py-5 lg:px-10">
      <div className="flex items-center justify-between gap-3">
        {/* Nike Logo */}
        <Link
          href="/"
          className="shrink-0 text-3xl font-extrabold italic"
          onClick={() => {
            setMenuOpen(false);
            setSearchOpen(false);
          }}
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
          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              darkMode ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              darkMode ? "Switch to light mode" : "Switch to dark mode"
            }
            className="flex items-center justify-center rounded-full p-1 transition hover:bg-gray-100 dark:hover:bg-[#292929]"
          >
            {darkMode ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.42 1.42" />
                <path d="m17.65 17.65 1.42 1.42" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.35 17.65-1.42 1.42" />
                <path d="m19.07 4.93-1.42 1.42" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
              </svg>
            )}
          </button>

          {/* Search Icon */}
          <button
            type="button"
            onClick={openSearch}
            aria-label={searchOpen ? "Close search" : "Open search"}
            aria-expanded={searchOpen}
            title="Search products"
            className="flex items-center justify-center transition hover:text-gray-500"
          >
            {searchOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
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
            )}
          </button>

          {/* Shopping Bag Icon */}
          <Link
            href="/cart"
            aria-label={`Shopping bag, ${cartCount} items`}
            title="Shopping bag"
            className="relative flex items-center justify-center transition hover:text-gray-500"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 8h14l1 13H4L5 8Z" />
              <path d="M9 9V6a3 3 0 0 1 6 0v3" />
            </svg>

            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white dark:bg-white dark:text-black">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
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
                  className="whitespace-nowrap rounded-full bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-gray-300 xl:px-5"
                >
                  Join Us
                </Link>
              </>
            )}

            {user && accountOpen && (
              <div className="absolute right-0 top-full mt-4 w-52 rounded-lg border border-gray-200 bg-white p-4 text-black shadow-lg dark:border-[#333333] dark:bg-[#1c1c1c] dark:text-white">
                <p className="mb-3 truncate text-sm font-semibold">
                  {user.email}
                </p>

                <div className="flex flex-col gap-4 text-sm">
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setAccountOpen(false)}
                      className="font-semibold hover:text-gray-500"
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
            onClick={() => {
              setMenuOpen(!menuOpen);
              setSearchOpen(false);
            }}
            className="flex shrink-0 flex-col gap-1.5 lg:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <span
              className={`h-0.5 w-6 bg-black transition dark:bg-white ${
                menuOpen ? "translate-y-2 rotate-45" : ""
              }`}
            />

            <span
              className={`h-0.5 w-6 bg-black transition dark:bg-white ${
                menuOpen ? "opacity-0" : ""
              }`}
            />

            <span
              className={`h-0.5 w-6 bg-black transition dark:bg-white ${
                menuOpen ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expandable Search Box with Live Suggestions */}
      {searchOpen && (
        <div className="absolute right-4 top-full z-50 mt-2 w-[calc(100%-2rem)] max-w-md rounded-xl border border-gray-200 bg-white p-4 text-black shadow-xl dark:border-[#333333] dark:bg-[#1c1c1c] dark:text-white sm:right-6 lg:right-10">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-3"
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
              className="shrink-0 text-gray-500"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>

            <input
              type="search"
              value={searchQuery}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Search shoes..."
              aria-label="Search products"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-gray-400"
            />

            <button
              type="submit"
              className="rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-gray-300"
            >
              Search
            </button>
          </form>

          {normalizedSearchQuery && (
            <div className="mt-3 max-h-80 overflow-y-auto border-t border-gray-100 pt-2 dark:border-[#333333]">
              {searchProductsLoading ? (
                <p className="px-2 py-4 text-sm text-gray-500">
                  Finding products...
                </p>
              ) : matchingSearchProducts.length > 0 ? (
                <div className="flex flex-col">
                  {matchingSearchProducts.map((product) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.id}`}
                      onClick={() => {
                        setSearchOpen(false);
                        setMenuOpen(false);
                      }}
                      className="flex items-center justify-between gap-4 rounded-lg px-3 py-3 transition hover:bg-gray-100 dark:hover:bg-[#292929]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">
                          {product.name}
                        </span>

                        <span className="mt-1 block text-xs text-gray-500">
                          {product.category}
                          {product.productCollection
                            ? ` · ${product.productCollection}`
                            : ""}
                        </span>
                      </span>

                      <span className="shrink-0 text-sm text-gray-700 dark:text-gray-300">
                        {typeof product.price === "number"
                          ? `₹${product.price.toLocaleString("en-IN")}`
                          : product.price}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="px-2 py-4 text-sm text-gray-500">
                  No matching products found.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mobile and Tablet Navigation Menu */}
      {menuOpen && (
        <div className="absolute left-0 top-full flex max-h-[calc(100vh-80px)] w-full flex-col gap-5 overflow-y-auto border-t border-gray-100 bg-white px-6 py-6 font-medium text-black shadow-lg dark:border-[#333333] dark:bg-[#111111] dark:text-white lg:hidden">
          <Link
            href="/products?category=Men"
            onClick={closeMobileMenu}
          >
            Men
          </Link>

          <Link
            href="/products?category=Women"
            onClick={closeMobileMenu}
          >
            Women
          </Link>

          <Link
            href="/products?category=Kids"
            onClick={closeMobileMenu}
          >
            Kids
          </Link>

          <Link
            href="/products?category=New"
            onClick={closeMobileMenu}
          >
            New Releases
          </Link>

          <div className="border-t border-gray-200 pt-4 dark:border-[#333333]">
            {user ? (
              <>
                <p className="mb-3 text-sm text-gray-500">
                  Welcome, {user.name}
                </p>

                <div className="flex flex-col gap-4">
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={closeMobileMenu}
                      className="font-semibold"
                    >
                      Admin Dashboard
                    </Link>
                  )}

                  <Link
                    href="/account"
                    onClick={closeMobileMenu}
                  >
                    My Account
                  </Link>

                  <Link
                    href="/orders"
                    onClick={closeMobileMenu}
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
                  onClick={closeMobileMenu}
                >
                  Sign In
                </Link>

                <Link
                  href="/signup"
                  onClick={closeMobileMenu}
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