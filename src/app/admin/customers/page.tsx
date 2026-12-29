
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Customer {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
}

const formatDate = (date: string) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function AdminCustomersPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    fetch("/api/admin/customers", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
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
          throw new Error(
            data.message || "Unable to fetch customers."
          );
        }

        setCustomers(data.customers || []);
        setError("");
      })
      .catch((err: unknown) => {
        if (!active) return;

        console.error("Admin Customers Error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load customers."
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleRefresh = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/customers", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        router.replace("/");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to fetch customers."
        );
      }

      setCustomers(data.customers || []);
      setError("");
    } catch (err) {
      console.error("Admin Customers Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const searchValue = search.toLowerCase().trim();

    return (
      customer.name.toLowerCase().includes(searchValue) ||
      customer.email.toLowerCase().includes(searchValue)
    );
  });

  if (loading) {
    return (
      <div className="py-20 text-center text-gray-600 dark:text-gray-300">
        Loading customers...
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-black sm:text-3xl">
            Customers
          </h1>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 sm:text-base">
            View and manage your registered customers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          className="w-full rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-900 transition hover:bg-gray-100 dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:hover:bg-[#333333] sm:w-auto"
        >
          Refresh Customers
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Customer statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-5">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Total Registered Customers
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-950 dark:text-white">
            {customers.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-5">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Customers Found
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-950 dark:text-white">
            {filteredCustomers.length}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-5">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by customer name or email..."
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#111111] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white"
        />
      </div>

      {/* Customers table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c]">
        <div className="border-b border-gray-200 px-4 py-4 dark:border-[#333333] sm:px-6 sm:py-5">
          <h2 className="text-base font-bold text-gray-950 dark:text-white sm:text-lg">
            All Customers ({filteredCustomers.length})
          </h2>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="px-4 py-16 text-center sm:px-6">
            <p className="font-semibold text-gray-800 dark:text-gray-200">
              No customers found.
            </p>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Try changing your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-150 text-left text-sm">
              <thead className="bg-gray-50 text-gray-700 dark:bg-[#252525] dark:text-gray-300">
                <tr>
                  <th className="whitespace-nowrap px-4 py-4 sm:px-6">
                    Customer
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 sm:px-6">
                    Email Address
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 sm:px-6">
                    Registration Date
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 sm:px-6">
                    Role
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="border-t border-gray-200 dark:border-[#333333]"
                  >
                    <td className="px-4 py-5 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-700 dark:bg-[#333333] dark:text-gray-200 sm:h-10 sm:w-10">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>

                        <span className="max-w-40 wrap-break-words font-semibold text-gray-900 dark:text-white">
                          {customer.name}
                        </span>
                      </div>
                    </td>

                    <td className="max-w-56 break-all px-4 py-5 text-gray-700 dark:text-gray-300 sm:px-6">
                      {customer.email}
                    </td>

                    <td className="whitespace-nowrap px-4 py-5 text-gray-700 dark:text-gray-300 sm:px-6">
                      {formatDate(customer.createdAt)}
                    </td>

                    <td className="px-4 py-5 sm:px-6">
                      <span className="whitespace-nowrap rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        Customer
                      </span>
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
