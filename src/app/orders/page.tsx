
"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface OrderItem {
  name: string;
  image: string;
  size: string;
  quantity: number;
  price: string;
}

interface OrderData {
  _id: string;
  orderId: string;
  createdAt?: string;
  status: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentStatus: string;
}

const SESSION_EVENT = "nike-session-updated";
const SESSION_BROADCAST_KEY = "nike-session-broadcast";

export default function OrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const requestVersion = useRef(0);

  const loadOrders = useCallback(async () => {
    if (!mountedRef.current) return;

    const currentRequest = ++requestVersion.current;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/orders/my-orders", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      if (
        !mountedRef.current ||
        currentRequest !== requestVersion.current
      ) {
        return;
      }

      if (response.status === 401) {
        setOrders([]);
        router.replace("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to fetch orders."
        );
      }

      setOrders(
        Array.isArray(data.orders) ? data.orders : []
      );
    } catch (error) {
      if (
        mountedRef.current &&
        currentRequest === requestVersion.current
      ) {
        console.error("Orders loading error:", error);

        setError(
          "Unable to load your orders. Please try again."
        );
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

  // Load orders and synchronize when the session changes.
  useEffect(() => {
    mountedRef.current = true;

    const handleSessionChange = () => {
      void loadOrders();
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSION_BROADCAST_KEY) {
        void loadOrders();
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

    // Defer the initial request to avoid synchronous state
    // updates inside the effect.
    void Promise.resolve().then(() => {
      if (mountedRef.current) {
        void loadOrders();
      }
    });

    return () => {
      mountedRef.current = false;

      // Ignore pending requests after cleanup.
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
  }, [loadOrders]);

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`;

  const formatDate = (date?: string) =>
    date
      ? new Date(date).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "Date unavailable";

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white px-5 py-12 text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white sm:px-10 lg:px-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10">
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              Your Account / My Orders
            </p>

            <h1 className="text-3xl font-bold sm:text-4xl">
              My Orders
            </h1>

            <p className="mt-3 text-gray-600 dark:text-gray-300">
              Track your purchases and view your order history.
            </p>
          </div>

          {loading ? (
            <div className="py-20 text-center text-gray-500 dark:text-gray-400">
              Loading your orders...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-gray-200 bg-white px-6 py-20 text-center dark:border-[#333333] dark:bg-[#1c1c1c]">
              <p className="text-red-600 dark:text-red-400">
                {error}
              </p>

              <button
                type="button"
                onClick={() => void loadOrders()}
                className="mt-5 rounded-full bg-black px-7 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                Try Again
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white px-6 py-20 text-center dark:border-[#333333] dark:bg-[#1c1c1c]">
              <h2 className="text-2xl font-semibold">
                No orders yet
              </h2>

              <p className="mt-3 text-gray-500 dark:text-gray-400">
                You have not placed any orders yet.
                Start exploring our latest Nike collection.
              </p>

              <Link
                href="/products"
                className="mt-7 inline-block rounded-full bg-black px-8 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                You have {orders.length} order
                {orders.length !== 1 ? "s" : ""}.
              </p>

              {orders.map((order) => (
                <div
                  key={order._id}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#333333] dark:bg-[#1c1c1c]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-gray-50 px-5 py-4 dark:bg-[#252525] sm:px-7">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        ORDER ID
                      </p>

                      <p className="mt-1 font-semibold">
                        {order.orderId}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        ORDER DATE
                      </p>

                      <p className="mt-1 font-medium">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        ORDER STATUS
                      </p>

                      <p className="mt-1 font-semibold">
                        {order.status}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5 p-5 sm:p-7">
                    {order.items.map((item, index) => (
                      <div
                        key={`${order._id}-${index}`}
                        className="flex items-center gap-4"
                      >
                        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-[#292929]">
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={96}
                            height={96}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="flex-1">
                          <h3 className="font-semibold">
                            {item.name}
                          </h3>

                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Size: {item.size}
                          </p>

                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Quantity: {item.quantity}
                          </p>

                          <p className="mt-2 font-semibold">
                            {item.price}
                          </p>
                        </div>
                      </div>
                    ))}

                    <div className="border-t border-gray-200 pt-5 dark:border-[#333333]">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">
                          Subtotal
                        </span>

                        <span>
                          {formatPrice(order.subtotal)}
                        </span>
                      </div>

                      <div className="mt-2 flex justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">
                          Shipping
                        </span>

                        <span>
                          {formatPrice(order.shipping)}
                        </span>
                      </div>

                      <div className="mt-4 flex justify-between text-lg font-bold">
                        <span>Total</span>

                        <span>
                          {formatPrice(order.total)}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm">
                        <span className="text-gray-500 dark:text-gray-400">
                          Payment Status
                        </span>

                        <span className="font-semibold">
                          {order.paymentStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-10">
            <Link
              href="/account"
              className="text-sm font-semibold underline underline-offset-4 hover:opacity-70"
            >
              Back to My Account
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
