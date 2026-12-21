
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

    // Initial stock fetch.
    fetchProductStock();

    // Refresh when the customer returns to the browser window.
    window.addEventListener("focus", handleWindowFocus);

    // Refresh when the customer switches back to this tab.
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

  const handleCheckout = async () => {
    if (!stockLoaded || hasStockIssue) {
      return;
    }

    const token = sessionStorage.getItem("nike-tab-session");

    if (!token) {
      router.push("/login?redirect=/checkout");
      return;
    }

    try {
      const response = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (response.ok) {
        router.push("/checkout");
      } else {
        sessionStorage.removeItem("nike-tab-session");
        window.dispatchEvent(new Event("nike-session-updated"));
        router.push("/login?redirect=/checkout");
      }
    } catch (error) {
      console.error("Checkout authentication failed:", error);
      router.push("/login?redirect=/checkout");
    }
  };

  return (
    <main className="min-h-screen bg-white text-black">
      <Navbar />

      <section className="px-6 py-16 md:px-16">
        <h1 className="text-4xl font-black uppercase">
          Shopping Bag
        </h1>

        {returnToCheckout && (
          <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
            <h2 className="font-bold text-amber-900">
              Update Your Shopping Bag
            </h2>

            <p className="mt-2 text-sm leading-6 text-amber-800">
              Some items may no longer have sufficient stock.
              Adjust the quantities below and return to checkout.
              Your previously entered delivery details will be preserved.
            </p>
          </div>
        )}

        {cartItems.length === 0 ? (
          <div className="mt-12">
            <p className="text-gray-500">
              Your bag is currently empty.
            </p>

            <Link
              href="/products"
              className="mt-6 inline-block rounded-full bg-black px-8 py-4 font-semibold text-white"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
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
                    className="flex flex-col gap-5 border-b border-gray-200 pb-8 sm:flex-row"
                  >
                    <div
                      className="h-40 w-full shrink-0 rounded-xl bg-gray-100 bg-cover bg-center sm:w-40"
                      style={{
                        backgroundImage: `url(${item.image})`,
                      }}
                    />

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h2 className="text-lg font-bold">
                          {item.name}
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                          {formatINR(item.price)}
                        </p>

                        <p className="mt-2 text-sm text-gray-600">
                          Size: UK {item.size}
                        </p>

                        {stockLoaded && availableStock !== undefined && (
                          <div className="mt-3">
                            {availableStock === 0 ? (
                              <p className="text-sm font-semibold text-red-600">
                                Out of Stock
                              </p>
                            ) : availableStock <= 5 ? (
                              <p className="text-sm font-semibold text-amber-600">
                                Only {availableStock} available
                              </p>
                            ) : (
                              <p className="text-sm font-semibold text-green-700">
                                {availableStock} available in stock
                              </p>
                            )}
                          </div>
                        )}

                        {itemHasStockIssue && (
                          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
                            <p className="text-sm font-semibold text-red-700">
                              Insufficient Stock
                            </p>

                            <p className="mt-1 text-sm text-red-600">
                              You selected {item.quantity} items, but only{" "}
                              {availableStock} are currently available.
                              Please reduce the quantity.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-4 rounded-full border border-gray-300 px-4 py-2">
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
                          className="text-sm text-red-600 underline"
                        >
                          Remove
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

            <div className="h-fit rounded-xl bg-gray-50 p-6">
              <h2 className="text-xl font-bold">
                Order Summary
              </h2>

              <div className="mt-6 flex justify-between">
                <span>Subtotal</span>

                <span className="font-semibold">
                  {formatINR(subtotal)}
                </span>
              </div>

              <p className="mt-3 text-sm text-gray-500">
                Shipping and taxes calculated at checkout.
              </p>

              {hasStockIssue && (
                <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3">
                  <p className="text-sm font-semibold text-red-700">
                    Please update your cart.
                  </p>

                  <p className="mt-1 text-sm text-red-600">
                    One or more products have insufficient stock.
                  </p>
                </div>
              )}

              {!stockLoaded && (
                <p className="mt-5 text-center text-sm text-gray-500">
                  Checking product availability...
                </p>
              )}

              <button
                type="button"
                onClick={handleCheckout}
                disabled={!stockLoaded || hasStockIssue}
                className="mt-8 block w-full rounded-full bg-black py-4 text-center font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {returnToCheckout
                  ? "Return to Checkout"
                  : "Checkout"}
              </button>

              {returnToCheckout && (
                <p className="mt-3 text-center text-xs text-gray-500">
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
