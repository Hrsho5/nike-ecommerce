
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const ORDER_STATUSES = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
];

const SESSION_EVENT = "nike-session-updated";

interface OrderItem {
  productId: number;
  name: string;
  price: string;
  image: string;
  size: string;
  quantity: number;
}

interface OrderCustomer {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

interface AdminOrder {
  _id: string;
  orderId: string;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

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

const statusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300";
    case "shipped":
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    case "processing":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300";
    case "pending":
      return "bg-gray-100 text-gray-800 dark:bg-[#333333] dark:text-gray-200";
    default:
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
  }
};

export default function AdminOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const requestVersion = useRef(0);
  const mountedRef = useRef(false);

  // Fetch orders.
  const fetchOrders = useCallback(
    async (
      showLoading = true,
      isActive: () => boolean = () => mountedRef.current
    ) => {
      const currentVersion = ++requestVersion.current;

      if (!isActive()) return;

      const isCurrentRequest = () =>
        isActive() && currentVersion === requestVersion.current;

      if (showLoading) {
        setLoading(true);
        setError("");
        setSuccessMessage("");
      }

      try {
        const response = await fetch("/api/admin/orders", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (!isCurrentRequest()) return;

        if (response.status === 401) {
          setOrders([]);
          setExpandedOrder(null);
          router.replace("/login");
          return;
        }

        if (response.status === 403) {
          setOrders([]);
          setExpandedOrder(null);
          router.replace("/");
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to fetch orders.");
        }

        setOrders(data.orders || []);
        setError("");
      } catch (err) {
        if (!isCurrentRequest()) return;

        console.error("Admin Orders Error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load orders."
        );
      } finally {
        if (isCurrentRequest()) {
          setLoading(false);
        }
      }
    },
    [router]
  );

  // Initial loading and session monitoring.
  useEffect(() => {
    let isActive = true;

    mountedRef.current = true;

    const checkIsActive = () => isActive;

    const handleSessionChange = () => {
      void fetchOrders(false, checkIsActive);
    };

    const handleFocus = () => {
      void fetchOrders(false, checkIsActive);
    };

    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("nike-session")
        : null;

    if (channel) {
      channel.onmessage = handleSessionChange;
    }

    window.addEventListener(SESSION_EVENT, handleSessionChange);
    window.addEventListener("storage", handleSessionChange);
    window.addEventListener("focus", handleFocus);

    // Schedule the initial fetch after the effect has completed.
    Promise.resolve().then(() => {
      if (isActive) {
        void fetchOrders(false, checkIsActive);
      }
    });

    return () => {
      isActive = false;
      mountedRef.current = false;

      channel?.close();

      window.removeEventListener(
        SESSION_EVENT,
        handleSessionChange
      );

      window.removeEventListener(
        "storage",
        handleSessionChange
      );

      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchOrders]);

  // Update order status.
  const updateOrderStatus = async (
    orderId: string,
    status: string
  ) => {
    if (!ORDER_STATUSES.includes(status)) {
      setError("Invalid order status.");
      return;
    }

    if (updatingOrder) return;

    setUpdatingOrder(orderId);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          status,
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        setOrders([]);
        setExpandedOrder(null);
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        setOrders([]);
        setExpandedOrder(null);
        router.replace("/");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update order status."
        );
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.orderId === orderId
            ? { ...order, status: data.order.status }
            : order
        )
      );

      setSuccessMessage(
        `Order ${orderId} status updated to ${data.order.status}.`
      );
    } catch (err) {
      console.error("Order Status Update Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update order status."
      );

      void fetchOrders(false);
    } finally {
      setUpdatingOrder(null);
    }
  };

  // Search and status filtering.
  const filteredOrders = orders.filter((order) => {
    const searchValue = search.toLowerCase().trim();

    const matchesSearch =
      order.orderId.toLowerCase().includes(searchValue) ||
      order.customer.name.toLowerCase().includes(searchValue) ||
      order.customer.email.toLowerCase().includes(searchValue);

    const matchesStatus =
      filterStatus === "All" ||
      order.status.toLowerCase() === filterStatus.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Calculate total item quantities.
  const totalItems = (items: OrderItem[]) =>
    items.reduce((sum, item) => sum + item.quantity, 0);

  const selectedOrder =
    orders.find((order) => order.orderId === expandedOrder) || null;

  const closeOrderDetails = () => {
    setExpandedOrder(null);
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-gray-600 dark:text-gray-300">
        Loading orders...
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-white sm:text-3xl">
            Orders
          </h1>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 sm:text-base">
            Manage customer orders and update their status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchOrders(true)}
          disabled={loading}
          className="w-full rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-900 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#444444] dark:bg-[#1c1c1c] dark:text-white dark:hover:bg-[#333333] sm:w-auto"
        >
          Refresh Orders
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
        >
          {successMessage}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c]">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Total Orders
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-950 dark:text-white">
            {orders.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c]">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending Orders
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-950 dark:text-white">
            {
              orders.filter(
                (order) => order.status.toLowerCase() === "pending"
              ).length
            }
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c]">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Delivered Orders
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-950 dark:text-white">
            {
              orders.filter(
                (order) => order.status.toLowerCase() === "delivered"
              ).length
            }
          </p>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by order ID, customer name or email..."
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:border-black dark:border-[#444444] dark:bg-[#111111] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white"
          />

          <select
            value={filterStatus}
            onChange={(event) => setFilterStatus(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-black dark:border-[#444444] dark:bg-[#111111] dark:text-white dark:focus:border-white md:w-auto"
          >
            <option value="All">All Statuses</option>

            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c]">
        <div className="border-b border-gray-200 px-4 py-4 dark:border-[#333333] sm:px-6 sm:py-5">
          <h2 className="text-base font-bold text-gray-950 dark:text-white sm:text-lg">
            All Orders ({filteredOrders.length})
          </h2>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-semibold text-gray-800 dark:text-gray-200">
              No orders found.
            </p>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-237.5 text-left text-sm">
              <thead className="bg-gray-50 text-gray-700 dark:bg-[#252525] dark:text-gray-300">
                <tr>
                  <th className="px-5 py-4">Order ID</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Order Status</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Details</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr
                    key={order._id}
                    className="border-t border-gray-200 align-middle dark:border-[#333333]"
                  >
                    <td className="px-5 py-4 font-semibold text-gray-950 dark:text-white">
                      {order.orderId}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {order.customer.name}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {order.customer.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-800 dark:text-gray-300">
                      {totalItems(order.items)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-950 dark:text-white">
                      {formatCurrency(order.total)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="whitespace-nowrap rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-800 dark:bg-[#333333] dark:text-gray-200">
                        {order.paymentStatus}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="space-y-2">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusColor(order.status)}`}
                        >
                          {order.status}
                        </span>

                        <select
                          value={order.status}
                          disabled={updatingOrder === order.orderId}
                          onChange={(event) =>
                            void updateOrderStatus(
                              order.orderId,
                              event.target.value
                            )
                          }
                          className="block w-36 rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs text-gray-900 outline-none dark:border-[#444444] dark:bg-[#111111] dark:text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {!ORDER_STATUSES.includes(order.status) && (
                            <option value={order.status}>
                              {order.status}
                            </option>
                          )}

                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>

                        {updatingOrder === order.orderId && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Updating...
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-700 dark:text-gray-400">
                      {formatDate(order.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedOrder(
                            expandedOrder === order.orderId
                              ? null
                              : order.orderId
                          )
                        }
                        className="font-semibold text-gray-900 underline hover:text-gray-500 dark:text-gray-200 dark:hover:text-white"
                        aria-label={`View details for order ${order.orderId}`}
                      >
                        {expandedOrder === order.orderId
                          ? "Close"
                          : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={closeOrderDetails}
          role="presentation"
        >
          <aside
            className="flex h-full w-full max-w-xl flex-col bg-white text-black shadow-2xl transition-colors duration-200 dark:bg-[#1c1c1c] dark:text-white"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Order details for ${selectedOrder.orderId}`}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-4 dark:border-[#333333] sm:px-6 sm:py-5">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-gray-950 dark:text-white sm:text-xl">
                  Order Details
                </h2>

                <p className="mt-1 wrap-break-word text-sm text-gray-500 dark:text-gray-400">
                  {selectedOrder.orderId}
                </p>
              </div>

              <button
                type="button"
                onClick={closeOrderDetails}
                className="ml-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl text-gray-600 transition hover:bg-gray-100 hover:text-gray-950 dark:text-gray-300 dark:hover:bg-[#333333] dark:hover:text-white"
                aria-label="Close order details"
              >
                &times;
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:space-y-7 sm:p-6">
              {/* Order Status */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Order Date
                  </p>

                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                    {formatDate(selectedOrder.createdAt)}
                  </p>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${statusColor(selectedOrder.status)}`}
                >
                  {selectedOrder.status}
                </span>
              </div>

              {/* Customer Information */}
              <section>
                <h3 className="mb-4 border-b border-gray-200 pb-2 font-bold text-gray-950 dark:border-[#333333] dark:text-white">
                  Customer Information
                </h3>

                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">
                      Name
                    </p>

                    <p className="mt-1 font-medium text-gray-900 dark:text-white">
                      {selectedOrder.customer.name}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500 dark:text-gray-400">
                      Email
                    </p>

                    <p className="mt-1 break-all font-medium text-gray-900 dark:text-white">
                      {selectedOrder.customer.email}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500 dark:text-gray-400">
                      Phone
                    </p>

                    <p className="mt-1 font-medium text-gray-900 dark:text-white">
                      {selectedOrder.customer.phone}
                    </p>
                  </div>
                </div>
              </section>

              {/* Shipping Address */}
              <section>
                <h3 className="mb-4 border-b border-gray-200 pb-2 font-bold text-gray-950 dark:border-[#333333] dark:text-white">
                  Shipping Address
                </h3>

                <p className="text-sm leading-6 text-gray-700 dark:text-gray-300">
                  {selectedOrder.customer.address}
                  <br />
                  {selectedOrder.customer.city},{" "}
                  {selectedOrder.customer.state}
                  <br />
                  PIN: {selectedOrder.customer.pincode}
                </p>
              </section>

              {/* Ordered Products */}
              <section>
                <h3 className="mb-4 border-b border-gray-200 pb-2 font-bold text-gray-950 dark:border-[#333333] dark:text-white">
                  Ordered Products
                </h3>

                <div className="space-y-4">
                  {selectedOrder.items.map((item, index) => (
                    <div
                      key={`${item.productId}-${item.size}-${index}`}
                      className="flex gap-3 border-b border-gray-100 pb-4 dark:border-[#333333] sm:gap-4"
                    >
                      {item.image && (
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-[#333333]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="wrap-break-word font-semibold text-gray-900 dark:text-white">
                          {item.name}
                        </p>

                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          Size: {item.size}
                        </p>

                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          Quantity: {item.quantity}
                        </p>

                        <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">
                          {item.price}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Payment Information */}
              <section>
                <h3 className="mb-4 border-b border-gray-200 pb-2 font-bold text-gray-950 dark:border-[#333333] dark:text-white">
                  Payment Information
                </h3>

                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-gray-500 dark:text-gray-400">
                    Payment Status
                  </span>

                  <span className="rounded-full bg-gray-100 px-3 py-1 font-semibold text-gray-800 dark:bg-[#333333] dark:text-gray-200">
                    {selectedOrder.paymentStatus}
                  </span>
                </div>
              </section>

              {/* Order Total */}
              <section className="space-y-3 border-t border-gray-200 pt-5 dark:border-[#333333]">
                <div className="flex justify-between gap-3 text-sm text-gray-700 dark:text-gray-300">
                  <span>Subtotal</span>

                  <span className="whitespace-nowrap">
                    {formatCurrency(selectedOrder.subtotal)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm text-gray-700 dark:text-gray-300">
                  <span>Shipping</span>

                  <span className="whitespace-nowrap">
                    {formatCurrency(selectedOrder.shipping)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 border-t border-gray-200 pt-4 text-lg font-bold text-gray-950 dark:border-[#333333] dark:text-white">
                  <span>Total</span>

                  <span className="whitespace-nowrap">
                    {formatCurrency(selectedOrder.total)}
                  </span>
                </div>
              </section>
            </div>

            {/* Drawer Footer */}
            <div className="border-t border-gray-200 p-4 dark:border-[#333333] sm:p-5">
              <button
                type="button"
                onClick={closeOrderDetails}
                className="w-full rounded-lg bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                Close Details
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
