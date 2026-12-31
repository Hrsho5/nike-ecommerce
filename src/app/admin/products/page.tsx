
"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-950 placeholder:text-gray-500 outline-none transition focus:border-black focus:ring-1 focus:ring-black dark:border-[#444444] dark:bg-[#111111] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-white dark:focus:ring-white";

const labelClass =
  "mb-2 block text-sm font-semibold text-gray-900 dark:text-gray-200";

interface Product {
  _id: string;
  id: number;
  name: string;
  category: string;
  price: string;
  image: string;
  description?: string;
  productCollection?: string;
  stock: number;
}

interface ProductForm {
  id: string;
  name: string;
  category: string;
  price: string;
  image: string;
  description: string;
  productCollection: string;
  stock: string;
}

const initialForm: ProductForm = {
  id: "",
  name: "",
  category: "",
  price: "",
  image: "",
  description: "",
  productCollection: "",
  stock: "0",
};

export default function AdminProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<ProductForm>(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleUnauthorized = useCallback(
    (status: number) => {
      if (status === 401) {
        window.dispatchEvent(new Event("nike-session-updated"));
        router.replace("/login");
        return true;
      }

      if (status === 403) {
        router.replace("/");
        return true;
      }

      return false;
    },
    [router]
  );

  const fetchProducts = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/admin/products", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      if (handleUnauthorized(response.status)) return;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch products.");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    let active = true;

    fetch("/api/admin/products", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json();

        if (!active) return;

        if (handleUnauthorized(response.status)) return;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch products.");
        }

        setProducts(data.products || []);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof Error ? err.message : "Unable to load products."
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
  }, [handleUnauthorized]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEditProduct = (product: Product) => {
    setForm({
      id: String(product.id),
      name: product.name,
      category: product.category,
      price: String(product.price),
      image: product.image,
      description: product.description || "",
      productCollection: product.productCollection || "",
      stock: String(product.stock ?? 0),
    });

    setEditingId(product.id);
    setShowForm(true);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (Number(form.id) <= 0 || !Number.isInteger(Number(form.id))) {
      setError("Please enter a valid positive product ID.");
      return;
    }

    if (Number(form.price) <= 0 || !Number.isFinite(Number(form.price))) {
      setError("Please enter a valid product price.");
      return;
    }

    if (
      form.stock.trim() === "" ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      setError("Please enter a valid non-negative whole stock quantity.");
      return;
    }

    try {
      setSubmitting(true);

      const isEditing = editingId !== null;

      const response = await fetch("/api/admin/products", {
        method: isEditing ? "PUT" : "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          id: Number(form.id),
          price: form.price,
          stock: Number(form.stock),
        }),
      });

      const data = await response.json();

      if (handleUnauthorized(response.status)) return;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            (isEditing
              ? "Failed to update product."
              : "Failed to add product.")
        );
      }

      setSuccess(
        isEditing
          ? "Product updated successfully!"
          : "Product added successfully!"
      );

      resetForm();

      await fetchProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");
      setSubmitting(true);

      const response = await fetch("/api/admin/products", {
        method: "DELETE",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: product.id,
        }),
      });

      const data = await response.json();

      if (handleUnauthorized(response.status)) return;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete product.");
      }

      setSuccess("Product deleted successfully!");

      if (editingId === product.id) {
        resetForm();
      }

      await fetchProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete product."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStockStatus = (stock: number) => {
    if (stock <= 0) {
      return {
        label: "Out of Stock",
        className:
          "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
      };
    }

    if (stock <= 5) {
      return {
        label: "Low Stock",
        className:
          "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300",
      };
    }

    return {
      label: "In Stock",
      className:
        "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    };
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-950 dark:text-black sm:text-3xl">
            Product Management
          </h1>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 sm:text-base">
            Manage your Nike store products and inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setForm(initialForm);
              setEditingId(null);
              setShowForm(true);
            }

            setError("");
            setSuccess("");
          }}
          className="w-full rounded-lg bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 sm:w-auto"
        >
          {showForm ? "Close Form" : "+ Add New Product"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
        >
          {success}
        </div>
      )}

      {showForm && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-6">
          <h2 className="mb-5 text-lg font-bold text-gray-950 dark:text-white sm:mb-6 sm:text-xl">
            {editingId !== null ? "Edit Product" : "Add New Product"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Product ID *</label>
                <input
                  type="number"
                  name="id"
                  value={form.id}
                  onChange={handleChange}
                  onWheel={(event) => event.currentTarget.blur()}
                  required
                  min="1"
                  step="1"
                  readOnly={editingId !== null}
                  className={`${inputClass} ${
                    editingId !== null
                      ? "cursor-not-allowed bg-gray-100 dark:bg-[#252525]"
                      : ""
                  }`}
                  placeholder="Example: 101"
                />
              </div>

              <div>
                <label className={labelClass}>Product Name *</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className={inputClass}
                  placeholder="Nike Air Max"
                />
              </div>

              <div>
                <label className={labelClass}>Category *</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  <option value="">Select Category</option>
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                  <option value="Kids">Kids</option>
                  <option value="New">New Releases</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Price (₹) *</label>
                <input
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  onWheel={(event) => event.currentTarget.blur()}
                  required
                  min="0.01"
                  step="0.01"
                  className={inputClass}
                  placeholder="4999"
                />
              </div>

              <div>
                <label className={labelClass}>Stock Quantity *</label>
                <input
                  type="number"
                  name="stock"
                  value={form.stock}
                  onChange={handleChange}
                  onWheel={(event) => event.currentTarget.blur()}
                  required
                  min="0"
                  step="1"
                  className={inputClass}
                  placeholder="Example: 25"
                />
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Enter the number of units currently available.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Product Image URL *</label>
                <input
                  type="url"
                  name="image"
                  value={form.image}
                  onChange={handleChange}
                  required
                  className={inputClass}
                  placeholder="https://example.com/product-image.jpg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  className={inputClass}
                  placeholder="Enter product description..."
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Collection</label>
                <input
                  type="text"
                  name="productCollection"
                  value={form.productCollection}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Air Max, Jordan, Running..."
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-gray-200 sm:w-auto"
              >
                {submitting
                  ? editingId !== null
                    ? "Updating Product..."
                    : "Adding Product..."
                  : editingId !== null
                    ? "Save Changes"
                    : "Save Product"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 disabled:opacity-60 dark:border-[#444444] dark:text-gray-200 dark:hover:bg-[#333333] sm:w-auto"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#333333] dark:bg-[#1c1c1c] sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-6 sm:flex-row sm:items-center">
          <h2 className="text-lg font-bold text-gray-950 dark:text-white sm:text-xl">
            All Products ({products.length})
          </h2>

          <button
            type="button"
            onClick={() => void fetchProducts()}
            disabled={loading || submitting}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 disabled:opacity-50 dark:border-[#444444] dark:text-gray-200 dark:hover:bg-[#333333] sm:w-auto"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="py-10 text-center text-gray-600 dark:text-gray-400">
            Loading products...
          </p>
        ) : products.length === 0 ? (
          <p className="py-10 text-center text-gray-600 dark:text-gray-400">
            No products found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-237.5 text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-600 dark:border-[#333333] dark:text-gray-400">
                  <th className="px-3 py-3 sm:px-4">Image</th>
                  <th className="px-3 py-3 sm:px-4">Product</th>
                  <th className="px-3 py-3 sm:px-4">Category</th>
                  <th className="px-3 py-3 sm:px-4">Price</th>
                  <th className="px-3 py-3 sm:px-4">Product ID</th>
                  <th className="px-3 py-3 sm:px-4">Stock</th>
                  <th className="px-3 py-3 sm:px-4">Stock Status</th>
                  <th className="px-3 py-3 sm:px-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => {
                  const stock = product.stock ?? 0;
                  const stockStatus = getStockStatus(stock);

                  return (
                    <tr
                      key={product._id}
                      className="border-b border-gray-100 dark:border-[#333333]"
                    >
                      <td className="px-3 py-3 sm:px-4">
                        <Image
                          src={product.image}
                          alt={product.name}
                          width={64}
                          height={64}
                          unoptimized
                          className="h-14 w-14 rounded-lg object-cover sm:h-16 sm:w-16"
                        />
                      </td>

                      <td className="px-3 py-3 font-semibold text-gray-950 dark:text-white sm:px-4">
                        {product.name}
                      </td>

                      <td className="px-3 py-3 text-gray-700 dark:text-gray-300 sm:px-4">
                        {product.category}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-gray-950 dark:text-white sm:px-4">
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </td>

                      <td className="px-3 py-3 text-gray-700 dark:text-gray-300 sm:px-4">
                        {product.id}
                      </td>

                      <td className="px-3 py-3 font-semibold text-gray-950 dark:text-white sm:px-4">
                        {stock}
                      </td>

                      <td className="px-3 py-3 sm:px-4">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${stockStatus.className}`}
                        >
                          {stockStatus.label}
                        </span>
                      </td>

                      <td className="px-3 py-3 sm:px-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditProduct(product)}
                            disabled={submitting}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900 transition hover:bg-black hover:text-white disabled:opacity-50 dark:border-[#555555] dark:text-gray-200 dark:hover:bg-white dark:hover:text-black sm:px-4"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(product)}
                            disabled={submitting}
                            className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white sm:px-4"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
