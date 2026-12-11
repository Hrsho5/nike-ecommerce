
"use client";

import { useState } from "react";
import Link from "next/link";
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

export default function CheckoutPage() {
  const { cartItems, clearCart } = useCart();

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [customer, setCustomer] = useState<CustomerDetails | null>(null);
  const [orderTotal, setOrderTotal] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const subtotal = cartItems.reduce((total, item) => {
    const price = Number(item.price.replace(/[₹,]/g, ""));
    return total + price * item.quantity;
  }, 0);

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`;

  const handlePlaceOrder = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (cartItems.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);

    const customerDetails: CustomerDetails = {
      name: String(formData.get("name")),
      email: String(formData.get("email")),
      phone: String(formData.get("phone")),
      address: String(formData.get("address")),
      city: String(formData.get("city")),
      state: String(formData.get("state")),
      pincode: String(formData.get("pincode")),
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer: customerDetails,
          items: cartItems,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to place your order.");
      }

      setCustomer(customerDetails);
      setOrderId(data.order.orderId);
      setOrderTotal(data.order.total);
      setOrderPlaced(true);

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

  if (orderPlaced && customer) {
    return (
      <main className="min-h-screen bg-white text-black">
        <Navbar />

        <section className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-16">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-700">
            ✓
          </div>

          <h1 className="text-4xl font-black uppercase">
            Order Confirmed!
          </h1>

          <p className="mt-4 text-gray-500">
            Thank you for shopping with us.
          </p>

          <div className="mt-8 w-full max-w-lg rounded-xl bg-gray-50 p-6">
            <p className="text-sm text-gray-500">Order ID</p>
            <p className="mt-1 text-lg font-bold">{orderId}</p>

            <div className="mt-6 border-t border-gray-200 pt-5">
              <h2 className="text-lg font-bold">Customer Details</h2>

              <p className="mt-3">{customer.name}</p>
              <p className="mt-1 text-gray-600">{customer.email}</p>
              <p className="mt-1 text-gray-600">{customer.phone}</p>

              <h2 className="mt-6 text-lg font-bold">
                Delivery Address
              </h2>

              <p className="mt-3 text-gray-600">
                {customer.address}, {customer.city},{" "}
                {customer.state} - {customer.pincode}
              </p>
            </div>

            <div className="mt-6 flex justify-between border-t border-gray-200 pt-5 text-lg font-bold">
              <span>Order Total</span>
              <span>{formatPrice(orderTotal)}</span>
            </div>
          </div>

          <p className="mt-6 text-sm text-gray-500">
            This is a demo order. No real payment was collected.
          </p>

          <Link
            href="/products"
            className="mt-8 rounded-full bg-black px-8 py-4 font-semibold text-white transition hover:bg-gray-800"
          >
            Continue Shopping
          </Link>
        </section>
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main className="min-h-screen bg-white text-black">
        <Navbar />

        <section className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
          <h1 className="text-3xl font-black uppercase">
            Your Bag Is Empty
          </h1>

          <p className="mt-4 text-gray-500">
            Add some products before proceeding to checkout.
          </p>

          <Link
            href="/products"
            className="mt-8 rounded-full bg-black px-8 py-4 font-semibold text-white"
          >
            Explore Products
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-black">
      <Navbar />

      <section className="px-6 py-16 md:px-16">
        <h1 className="text-4xl font-black uppercase">Checkout</h1>

        <p className="mt-3 text-gray-500">
          Complete your details to place your order.
        </p>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-3">
          <form
            onSubmit={handlePlaceOrder}
            className="space-y-8 lg:col-span-2"
          >
            <div>
              <h2 className="mb-6 text-2xl font-bold">
                Contact Information
              </h2>

              <div className="space-y-4">
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  required
                  className="w-full rounded-lg border border-gray-300 px-5 py-4 outline-none focus:border-black"
                />

                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  required
                  className="w-full rounded-lg border border-gray-300 px-5 py-4 outline-none focus:border-black"
                />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  pattern="[0-9]{10}"
                  title="Enter a valid 10-digit phone number"
                  required
                  className="w-full rounded-lg border border-gray-300 px-5 py-4 outline-none focus:border-black"
                />
              </div>
            </div>

            <div>
              <h2 className="mb-6 text-2xl font-bold">
                Delivery Address
              </h2>

              <div className="space-y-4">
                <input
                  type="text"
                  name="address"
                  placeholder="House Number, Street Address"
                  required
                  className="w-full rounded-lg border border-gray-300 px-5 py-4 outline-none focus:border-black"
                />

                <input
                  type="text"
                  name="city"
                  placeholder="City"
                  required
                  className="w-full rounded-lg border border-gray-300 px-5 py-4 outline-none focus:border-black"
                />

                <input
                  type="text"
                  name="state"
                  placeholder="State"
                  required
                  className="w-full rounded-lg border border-gray-300 px-5 py-4 outline-none focus:border-black"
                />

                <input
                  type="text"
                  name="pincode"
                  placeholder="PIN Code"
                  pattern="[0-9]{6}"
                  title="Enter a valid 6-digit PIN code"
                  required
                  className="w-full rounded-lg border border-gray-300 px-5 py-4 outline-none focus:border-black"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-black py-4 font-bold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Placing Your Order..." : "Place Demo Order"}
            </button>

            <p className="text-center text-xs text-gray-500">
              Demo checkout only. No real payment will be collected.
            </p>
          </form>

          <aside className="h-fit rounded-xl bg-gray-50 p-6">
            <h2 className="text-xl font-bold">Order Summary</h2>

            <div className="mt-6 space-y-5">
              {cartItems.map((item) => {
                const price = Number(
                  item.price.replace(/[₹,]/g, "")
                );

                return (
                  <div
                    key={`${item.id}-${item.size}`}
                    className="flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold">{item.name}</p>

                      <p className="mt-1 text-sm text-gray-500">
                        Size: UK {item.size}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 font-semibold">
                      {formatPrice(price * item.quantity)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 border-t border-gray-200 pt-5">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="mt-3 flex justify-between">
                <span>Shipping</span>
                <span className="font-semibold">Free</span>
              </div>

              <div className="mt-5 flex justify-between border-t border-gray-200 pt-5 text-lg font-bold">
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
