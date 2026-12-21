
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

const SESSION_KEY = "nike-tab-session";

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

export default function OrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      const token = sessionStorage.getItem(SESSION_KEY);

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch("/api/orders/my-orders", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          if (response.status === 401) {
            sessionStorage.removeItem(SESSION_KEY);
            router.replace("/login");
            return;
          }

          throw new Error(data.message || "Unable to fetch orders.");
        }

        if (active) {
          setOrders(data.orders || []);
          setLoading(false);
        }
      } catch (error) {
        console.error("Orders loading error:", error);

        if (active) {
          setError("Unable to load your orders. Please try again.");
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      active = false;
    };
  }, [router]);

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

      <main className="min-h-screen bg-white px-5 py-12 text-black sm:px-10 lg:px-20">
        <div className="mx-auto max-w-6xl">

          <div className="mb-10">
            <p className="mb-2 text-sm text-gray-500">
              Your Account / My Orders
            </p>

            <h1 className="text-3xl font-bold sm:text-4xl">
              My Orders
            </h1>

            <p className="mt-3 text-gray-600">
              Track your purchases and view your order history.
            </p>
          </div>

          {loading ? (
            <div className="py-20 text-center text-gray-500">
              Loading your orders...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-gray-200 px-6 py-20 text-center">
              <p className="text-red-600">{error}</p>

              <button
                onClick={() => window.location.reload()}
                className="mt-5 rounded-full bg-black px-7 py-3 text-sm font-semibold text-white"
              >
                Try Again
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-gray-200 px-6 py-20 text-center">
              <h2 className="text-2xl font-semibold">
                No orders yet
              </h2>

              <p className="mt-3 text-gray-500">
                You have not placed any orders yet.
                Start exploring our latest Nike collection.
              </p>

              <Link
                href="/products"
                className="mt-7 inline-block rounded-full bg-black px-8 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="space-y-6">

              <p className="text-sm text-gray-600">
                You have {orders.length} order
                {orders.length !== 1 ? "s" : ""}.
              </p>

              {orders.map((order) => (
                <div
                  key={order._id}
                  className="overflow-hidden rounded-xl border border-gray-200"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-gray-50 px-5 py-4 sm:px-7">

                    <div>
                      <p className="text-xs text-gray-500">
                        ORDER ID
                      </p>

                      <p className="mt-1 font-semibold">
                        {order.orderId}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">
                        ORDER DATE
                      </p>

                      <p className="mt-1 font-medium">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">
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
                        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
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

                          <p className="mt-1 text-sm text-gray-500">
                            Size: {item.size}
                          </p>

                          <p className="text-sm text-gray-500">
                            Quantity: {item.quantity}
                          </p>

                          <p className="mt-2 font-semibold">
                            {item.price}
                          </p>
                        </div>
                      </div>
                    ))}

                    <div className="border-t border-gray-200 pt-5">

                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">
                          Subtotal
                        </span>

                        <span>
                          {formatPrice(order.subtotal)}
                        </span>
                      </div>

                      <div className="mt-2 flex justify-between text-sm">
                        <span className="text-gray-500">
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
                        <span className="text-gray-500">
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
              className="text-sm font-semibold underline underline-offset-4"
            >
              Back to My Account
            </Link>
          </div>

        </div>
      </main>
    </>
  );
}
