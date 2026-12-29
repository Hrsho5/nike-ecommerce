
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useCart } from "@/context/CartContext";
import { useRouter } from "next/navigation";

function formatINR(value: string | number) {
  const numericValue = Number(
    String(value ?? "").replace(/[₹,\s]/g, "")
  );

  if (!Number.isFinite(numericValue)) {
    return "₹0";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(numericValue);
}

interface ProductStock {
  id: number;
  stock: number;
}

export default function CartPage() {
  const router = useRouter();

  const {
    cartItems,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const [returnToCheckout] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    const params = new URLSearchParams(window.location.search);

    return params.get("returnTo") === "checkout";
  });

  const [stockByProductId, setStockByProductId] = useState<
    Record<number, number>
  >({});

  const [stockLoaded, setStockLoaded] = useState(false);

  // Fetch stock initially and refresh it when the customer returns.
  useEffect(() => {
    let activeController: AbortController | null = null;

    async function fetchProductStock() {
      activeController?.abort();

      const controller = new AbortController();
      activeController = controller;

      try {
        const response = await fetch("/api/products", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to fetch product stock.");
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.products)) {
          throw new Error("Invalid product stock response.");
        }

        const stockMap: Record<number, number> = {};

        data.products.forEach((product: ProductStock) => {
          const productId = Number(product.id);
          const availableStock = Number(product.stock);

          if (Number.isInteger(productId) && productId > 0) {
            stockMap[productId] =
              Number.isInteger(availableStock) && availableStock >= 0
                ? availableStock
                : 0;
          }
        });

        if (!controller.signal.aborted) {
          setStockByProductId(stockMap);
          setStockLoaded(true);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        console.error("Unable to load product stock:", error);
      }
    }

    function handleWindowFocus() {
      fetchProductStock();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        fetchProductStock();
      }
    }

    fetchProductStock();

    window.addEventListener("focus", handleWindowFocus);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      activeController?.abort();

      window.removeEventListener("focus", handleWindowFocus);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  const subtotal = cartItems.reduce((total, item) => {
    const price = Number(
      String(item.price).replace(/[₹,\s]/g, "")
    );

    return (
      total +
      (Number.isFinite(price) ? price : 0) * item.quantity
    );
  }, 0);

  const hasStockIssue =
    stockLoaded &&
    cartItems.some((item) => {
      const availableStock = stockByProductId[item.id];

      return (
        availableStock !== undefined &&
        item.quantity > availableStock
      );
    });

  // Verify the shared cookie session before continuing to checkout.
  const handleCheckout = async () => {
    if (!stockLoaded || hasStockIssue) {
      return;
    }

    try {
      const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });

      if (response.ok) {
        router.push("/checkout");
        return;
      }

      if (response.status === 401) {
        router.push("/login?redirect=/checkout");
        return;
      }

      console.error("Unable to verify your login session.");
      router.push("/login?redirect=/checkout");
    } catch (error) {
      console.error("Checkout authentication failed:", error);
      router.push("/login?redirect=/checkout");
    }
  };

  return (
    <main className="min-h-screen bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
      <Navbar />

      <section className="px-4 py-10 sm:px-6 sm:py-12 md:px-8 md:py-14 xl:px-16 xl:py-16">
        <h1 className="text-3xl font-black uppercase sm:text-4xl">
          Shopping Bag
        </h1>

        {returnToCheckout && (
          <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/30">
            <h2 className="font-bold text-amber-900 dark:text-amber-300">
              Update Your Shopping Bag
            </h2>

            <p className="mt-2 text-sm leading-6 text-amber-800 dark:text-amber-200">
              Some items may no longer have sufficient stock.
              Adjust the quantities below and return to checkout.
              Your previously entered delivery details will be preserved.
            </p>
          </div>
        )}

        {cartItems.length === 0 ? (
          <div className="flex min-h-75 flex-col items-center justify-center px-4 py-12 text-center sm:min-h-85 md:min-h-95">
            <h2 className="text-xl font-semibold sm:text-2xl">
              Your bag is empty
            </h2>

            <p className="mt-3 max-w-md text-sm leading-6 text-gray-500 dark:text-gray-400 sm:text-base">
              Looks like you haven&apos;t added anything to your bag yet.
              Explore our collection and find something you love.
            </p>

            <Link
              href="/products"
              className="mt-7 inline-flex w-full max-w-xs items-center justify-center rounded-full bg-black px-8 py-4 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 sm:w-auto"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 xl:mt-12 xl:grid-cols-3 xl:gap-12">
            <div className="space-y-8 xl:col-span-2">
              {cartItems.map((item) => {
                const price = Number(
                  String(item.price).replace(/[₹,\s]/g, "")
                );

                const validPrice = Number.isFinite(price) ? price : 0;

                const availableStock = stockByProductId[item.id];

                const hasAvailableStock =
                  stockLoaded && availableStock !== undefined;

                const itemHasStockIssue =
                  hasAvailableStock &&
                  item.quantity > availableStock;

                return (
                  <div
                    key={`${item.id}-${item.size}`}
                    className="flex flex-col gap-5 border-b border-gray-200 pb-8 dark:border-[#333333] sm:flex-row"
                  >
                    <div
                      className="h-40 w-full shrink-0 rounded-xl bg-gray-100 bg-cover bg-center dark:bg-[#252525] sm:w-40"
                      style={{
                        backgroundImage: `url(${item.image})`,
                      }}
                    />

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h2 className="text-lg font-bold">
                          {item.name}
                        </h2>

                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                          {formatINR(item.price)}
                        </p>

                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                          Size: UK {item.size}
                        </p>

                        {stockLoaded && availableStock !== undefined && (
                          <div className="mt-3">
                            {availableStock === 0 ? (
                              <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                                Out of Stock
                              </p>
                            ) : availableStock <= 5 ? (
                              <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                                Low Stock - Only {availableStock} available
                              </p>
                            ) : (
                              <p className="text-sm font-semibold text-green-700 dark:text-green-400">
                                In Stock
                              </p>
                            )}
                          </div>
                        )}

                        {itemHasStockIssue && (
                          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                            <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                              Insufficient Stock
                            </p>

                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                              You selected {item.quantity} items, but only{" "}
                              {availableStock} are currently available.
                              Please reduce the quantity.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-4 rounded-full border border-gray-300 px-4 py-2 dark:border-[#444444]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.id,
                                item.size,
                                item.quantity - 1
                              )
                            }
                            disabled={item.quantity <= 1}
                            className="text-lg font-bold disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            −
                          </button>

                          <span className="font-semibold">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.id,
                                item.size,
                                item.quantity + 1
                              )
                            }
                            disabled={
                              hasAvailableStock &&
                              item.quantity >= availableStock
                            }
                            className="text-lg font-bold disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(item.id, item.size)
                          }
                          aria-label={`Remove ${item.name} from bag`}
                          title="Remove item"
                          className="inline-flex items-center justify-center text-red-600 transition hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="19"
                            height="19"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="m19 6-1 14H6L5 6" />
                            <path d="M10 11v5" />
                            <path d="M14 11v5" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="font-semibold sm:text-right">
                      {formatINR(validPrice * item.quantity)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="h-fit rounded-xl bg-gray-50 p-5 dark:bg-[#1c1c1c] sm:p-6">
              <h2 className="text-xl font-bold">
                Order Summary
              </h2>

              <div className="mt-6 flex justify-between">
                <span>Subtotal</span>

                <span className="font-semibold">
                  {formatINR(subtotal)}
                </span>
              </div>

              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                Shipping and taxes calculated at checkout.
              </p>

              {hasStockIssue && (
                <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Please update your cart.
                  </p>

                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    One or more products have insufficient stock.
                  </p>
                </div>
              )}

              {!stockLoaded && (
                <p className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">
                  Checking product availability...
                </p>
              )}

              <button
                type="button"
                onClick={handleCheckout}
                disabled={!stockLoaded || hasStockIssue}
                className="mt-8 block w-full rounded-full bg-black py-4 text-center font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400 dark:bg-white dark:text-black dark:hover:bg-gray-200 dark:disabled:bg-gray-600 dark:disabled:text-gray-300"
              >
                {returnToCheckout
                  ? "Return to Checkout"
                  : "Checkout"}
              </button>

              {returnToCheckout && (
                <p className="mt-3 text-center text-xs text-gray-500 dark:text-gray-400">
                  Your saved checkout details will be restored.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
