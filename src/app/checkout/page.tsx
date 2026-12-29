
"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useCart } from "@/context/CartContext";

interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

type CustomerField = keyof CustomerDetails;

const emptyCustomer: CustomerDetails = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

function getCheckoutDetailsKey(userId: string) {
  return `nike-checkout-details-${userId}`;
}

function formatPrice(value: string | number) {
  const numericPrice = Number(
    String(value ?? "").replace(/[₹,\s]/g, "")
  );

  if (!Number.isFinite(numericPrice)) {
    return "₹0";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(numericPrice);
}

export default function CheckoutPage() {
  const { cartItems, clearCart } = useCart();
  const router = useRouter();

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [customer, setCustomer] = useState<CustomerDetails | null>(null);
  const [formValues, setFormValues] =
    useState<CustomerDetails>(emptyCustomer);
  const [orderTotal, setOrderTotal] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [stockError, setStockError] = useState(false);

  const [checkingSession, setCheckingSession] = useState(true);
  const [checkoutUserId, setCheckoutUserId] = useState("");
  const [checkoutDetailsKey, setCheckoutDetailsKey] = useState("");

  // Verify login as soon as the checkout page opens.
  // Restore checkout details belonging only to the authenticated account.
  useEffect(() => {
    let active = true;

    async function verifyCheckoutSession() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        if (!active) return;

        if (response.status === 401) {
          router.replace("/login?redirect=/checkout");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to verify your login session.");
        }

        const data = await response.json();
        const userId = data.user?.id;

        if (!data.success || typeof userId !== "string" || !userId) {
          throw new Error("Your login session could not be verified.");
        }

        if (!active) return;

        const detailsKey = getCheckoutDetailsKey(userId);

        setCheckoutUserId(userId);
        setCheckoutDetailsKey(detailsKey);

        const savedDetails = sessionStorage.getItem(detailsKey);

        if (savedDetails) {
          try {
            const parsedDetails = JSON.parse(savedDetails);

            if (
              parsedDetails &&
              typeof parsedDetails === "object" &&
              !Array.isArray(parsedDetails)
            ) {
              setFormValues({
                ...emptyCustomer,
                ...parsedDetails,
              });
            }
          } catch {
            sessionStorage.removeItem(detailsKey);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to verify your login session."
          );
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    void verifyCheckoutSession();

    return () => {
      active = false;
    };
  }, [router]);

  const handleInputChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target;
    const field = name as CustomerField;

    const updatedValues = {
      ...formValues,
      [field]: value,
    };

    setFormValues(updatedValues);

    if (checkoutDetailsKey) {
      sessionStorage.setItem(
        checkoutDetailsKey,
        JSON.stringify(updatedValues)
      );
    }
  };

  const subtotal = cartItems.reduce((total, item) => {
    const price = Number(
      String(item.price).replace(/[₹,\s]/g, "")
    );

    return total + (Number.isFinite(price) ? price : 0) * item.quantity;
  }, 0);

  const handlePlaceOrder = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      cartItems.length === 0 ||
      isSubmitting ||
      !checkoutUserId ||
      !checkoutDetailsKey
    ) {
      return;
    }

    setIsSubmitting(true);
    setError("");
    setStockError(false);

    const customerDetails = { ...formValues };

    // Preserve details if stock validation fails.
    sessionStorage.setItem(
      checkoutDetailsKey,
      JSON.stringify(customerDetails)
    );

    try {
      // Verify that the same account is still signed in.
      const authResponse = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (authResponse.status === 401) {
        router.replace("/login?redirect=/checkout");
        return;
      }

      if (!authResponse.ok) {
        throw new Error("Unable to verify your login session.");
      }

      const authData = await authResponse.json();

      if (
        !authData.success ||
        authData.user?.id !== checkoutUserId
      ) {
        router.replace("/login?redirect=/checkout");
        return;
      }

      // The browser sends the HttpOnly cookie automatically.
      const response = await fetch("/api/orders", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer: customerDetails,
          items: cartItems,
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        router.replace("/login?redirect=/checkout");
        return;
      }

      if (!response.ok || !data.success) {
        const message =
          data.message || "Unable to place your order.";

        if (response.status === 409) {
          setStockError(true);
          setError(message);
          return;
        }

        throw new Error(message);
      }

      setCustomer(customerDetails);
      setOrderId(data.order.orderId);
      setOrderTotal(data.order.total);
      setOrderPlaced(true);

      // Clear saved details only after a successful order.
      sessionStorage.removeItem(checkoutDetailsKey);

      clearCart();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-[70vh] items-center justify-center bg-white px-4 dark:bg-[#111111]">
          <p className="text-center text-sm font-medium text-gray-600 dark:text-gray-300">
            Checking your login session...
          </p>
        </main>
      </>
    );
  }

  if (!checkoutUserId) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-[70vh] items-center justify-center bg-white px-4 dark:bg-[#111111]">
          <div className="w-full max-w-md text-center">
            <h1 className="text-2xl font-bold text-black dark:text-white">
              Unable to Verify Your Session
            </h1>

            <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
              {error || "Please sign in before proceeding to checkout."}
            </p>

            <Link
              href="/login?redirect=/checkout"
              className="mt-6 inline-flex rounded-full bg-black px-8 py-3 font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
            >
              Sign In
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (orderPlaced && customer) {
    return (
      <main className="min-h-screen bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
        <Navbar />

        <section className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-6 flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-green-100 text-4xl text-green-700 dark:bg-green-950 dark:text-green-400">
            ✓
          </div>

          <h1 className="text-center text-3xl font-black uppercase sm:text-4xl">
            Order Confirmed!
          </h1>

          <p className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400 sm:text-base">
            Thank you for shopping with us.
          </p>

          <div className="mt-8 w-full max-w-lg rounded-xl bg-gray-50 p-5 dark:bg-[#1c1c1c] sm:p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Order ID
            </p>

            <p className="mt-1 wrap-anywhere text-lg font-bold">
              {orderId}
            </p>

            <div className="mt-6 border-t border-gray-200 pt-5 dark:border-[#333333]">
              <h2 className="text-lg font-bold">Customer Details</h2>

              <p className="mt-3 wrap-anywhere">
                {customer.name}
              </p>

              <p className="mt-1 wrap-anywhere text-gray-600 dark:text-gray-400">
                {customer.email}
              </p>

              <p className="mt-1 text-gray-600 dark:text-gray-400">
                {customer.phone}
              </p>

              <h2 className="mt-6 text-lg font-bold">
                Delivery Address
              </h2>

              <p className="mt-3 wrap-anywhere text-gray-600 dark:text-gray-400">
                {customer.address}, {customer.city},{" "}
                {customer.state} - {customer.pincode}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-gray-200 pt-5 text-lg font-bold dark:border-[#333333]">
              <span>Order Total</span>
              <span>{formatPrice(orderTotal)}</span>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
            This is a demo order. No real payment was collected.
          </p>

          <Link
            href="/products"
            className="mt-8 rounded-full bg-black px-8 py-4 text-center font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
          >
            Continue Shopping
          </Link>
        </section>
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main className="min-h-screen bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
        <Navbar />

        <section className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center sm:px-6">
          <h1 className="text-3xl font-black uppercase">
            Your Bag Is Empty
          </h1>

          <p className="mt-4 text-gray-500 dark:text-gray-400">
            Add some products before proceeding to checkout.
          </p>

          <Link
            href="/products"
            className="mt-8 rounded-full bg-black px-8 py-4 font-semibold text-white dark:bg-white dark:text-black"
          >
            Explore Products
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
      <Navbar />

      <section className="px-4 py-10 sm:px-6 sm:py-12 md:px-8 md:py-14 xl:px-16 xl:py-16">
        <h1 className="text-3xl font-black uppercase sm:text-4xl">
          Checkout
        </h1>

        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400 sm:text-base">
          Complete your details to place your order.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-8 xl:mt-12 xl:grid-cols-3 xl:gap-12">
          <form
            onSubmit={handlePlaceOrder}
            className="min-w-0 space-y-8 xl:col-span-2"
          >
            <div>
              <h2 className="mb-6 text-xl font-bold sm:text-2xl">
                Contact Information
              </h2>

              <div className="space-y-4">
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={formValues.name}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-4 text-black outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white sm:px-5"
                />

                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={formValues.email}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-4 text-black outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white sm:px-5"
                />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  value={formValues.phone}
                  onChange={handleInputChange}
                  pattern="[0-9]{10}"
                  title="Enter a valid 10-digit phone number"
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-4 text-black outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white sm:px-5"
                />
              </div>
            </div>

            <div>
              <h2 className="mb-6 text-xl font-bold sm:text-2xl">
                Delivery Address
              </h2>

              <div className="space-y-4">
                <input
                  type="text"
                  name="address"
                  placeholder="House Number, Street Address"
                  value={formValues.address}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-4 text-black outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white sm:px-5"
                />

                <input
                  type="text"
                  name="city"
                  placeholder="City"
                  value={formValues.city}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-4 text-black outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white sm:px-5"
                />

                <input
                  type="text"
                  name="state"
                  placeholder="State"
                  value={formValues.state}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-4 text-black outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white sm:px-5"
                />

                <input
                  type="text"
                  name="pincode"
                  placeholder="PIN Code"
                  value={formValues.pincode}
                  onChange={handleInputChange}
                  pattern="[0-9]{6}"
                  title="Enter a valid 6-digit PIN code"
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-4 text-black outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white sm:px-5"
                />
              </div>
            </div>

            {stockError && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="text-xl text-amber-600 dark:text-amber-400">
                    ⚠
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-amber-900 dark:text-amber-300">
                      Stock Availability Changed
                    </h3>

                    <p className="mt-2 wrap-break-word text-sm leading-6 text-amber-800 dark:text-amber-200">
                      {error}
                    </p>

                    <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
                      Your checkout information has been saved. Edit
                      your bag and return here to complete your order.
                    </p>

                    <Link
                      href="/cart?returnTo=checkout"
                      className="mt-4 inline-flex rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
                    >
                      Edit Cart
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {error && !stockError && (
              <p className="wrap-break-word rounded-lg bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-black py-4 font-bold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-gray-200"
            >
              {isSubmitting ? "Placing Your Order..." : "Place Demo Order"}
            </button>

            <p className="text-center text-xs text-gray-500 dark:text-gray-400">
              Demo checkout only. No real payment will be collected.
            </p>
          </form>

          <aside className="h-fit min-w-0 rounded-xl bg-gray-50 p-5 dark:bg-[#1c1c1c] sm:p-6">
            <h2 className="text-xl font-bold">Order Summary</h2>

            <div className="mt-6 space-y-5">
              {cartItems.map((item) => {
                const price = Number(
                  String(item.price).replace(/[₹,\s]/g, "")
                );

                const validPrice = Number.isFinite(price) ? price : 0;

                return (
                  <div
                    key={`${item.id}-${item.size}`}
                    className="flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="wrap-break-word font-semibold">
                        {item.name}
                      </p>

                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Size: UK {item.size}
                      </p>

                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-semibold sm:text-base">
                      {formatPrice(validPrice * item.quantity)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 border-t border-gray-200 pt-5 dark:border-[#333333]">
              <div className="flex justify-between gap-3">
                <span>Subtotal</span>
                <span className="font-semibold">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="mt-3 flex justify-between gap-3">
                <span>Shipping</span>
                <span className="font-semibold">Free</span>
              </div>

              <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-gray-200 pt-5 text-lg font-bold dark:border-[#333333]">
                <span>Total</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
