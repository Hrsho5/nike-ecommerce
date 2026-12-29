
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface DashboardStatistics {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
}

interface RecentOrder {
  orderId: string;
  customerName: string;
  total: number;
  status: string;
  paymentStatus: string;
  itemCount: number;
  createdAt: string;
}

interface DashboardData {
  statistics: DashboardStatistics;
  recentOrders: RecentOrder[];
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function AdminDashboard() {
  const router = useRouter();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        const response = await fetch("/api/admin/dashboard", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (!active) return;

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        if (response.status === 403) {
          router.replace("/");
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load dashboard.");
        }

        setDashboard(data);
        setLoading(false);
      } catch (err) {
        if (!active) return;

        console.error("Dashboard loading error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard data."
        );

        setLoading(false);
      }
    };

    void fetchDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="py-20 text-center text-gray-600 dark:text-gray-300">
        Loading dashboard...
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5 text-center shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-8">
        <p className="font-semibold text-red-600 dark:text-red-400">
          {error || "Dashboard data unavailable."}
        </p>

        <button
          onClick={() => router.refresh()}
          className="mt-4 rounded-lg bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { statistics, recentOrders } = dashboard;

  const stats = [
    {
      title: "Paid Revenue",
      value: formatCurrency(statistics.totalRevenue),
    },
    {
      title: "Total Orders",
      value: statistics.totalOrders.toString(),
    },
    {
      title: "Customers",
      value: statistics.totalCustomers.toString(),
    },
    {
      title: "Products",
      value: statistics.totalProducts.toString(),
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Dashboard Heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-950 dark:text-black sm:text-3xl">
          Dashboard
        </h1>

        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 sm:text-base">
          Welcome to your Nike store administration panel.
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-colors duration-200 dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-6"
          >
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {stat.title}
            </p>

            <h2 className="mt-3 wrap-break-word text-xl font-bold text-gray-950 dark:text-white sm:text-2xl">
              {stat.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-colors duration-200 dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-gray-950 dark:text-white sm:text-xl">
            Recent Orders
          </h2>

          <Link
            href="/admin/orders"
            className="w-fit text-sm font-semibold text-gray-900 underline transition hover:text-gray-600 dark:text-gray-200 dark:hover:text-white"
          >
            View all
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-600 dark:text-gray-400">
            No orders have been placed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-175 text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-700 dark:border-[#333333] dark:text-gray-300">
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order, index) => (
                  <tr
                    key={order.orderId}
                    className={
                      index !== recentOrders.length - 1
                        ? "border-b border-gray-200 dark:border-[#333333]"
                        : ""
                    }
                  >
                    <td className="max-w-40 truncate px-4 py-4 font-semibold text-gray-950 dark:text-white">
                      {order.orderId}
                    </td>

                    <td className="max-w-40 truncate px-4 py-4 text-gray-800 dark:text-gray-300">
                      {order.customerName || "N/A"}
                    </td>

                    <td className="px-4 py-4 text-gray-800 dark:text-gray-300">
                      {order.itemCount}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-gray-950 dark:text-white">
                      {formatCurrency(Number(order.total) || 0)}
                    </td>

                    <td className="px-4 py-4">
                      <span className="whitespace-nowrap rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-800 dark:bg-[#333333] dark:text-gray-200">
                        {order.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-gray-700 dark:text-gray-400">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString("en-IN")
                        : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
