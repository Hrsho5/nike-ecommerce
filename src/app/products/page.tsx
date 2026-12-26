
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import ProductFilters from "@/components/ProductFilters";

interface Product {
  id: number;
  name: string;
  category: string;
  price: string;
  image: string;
  collection?: string;
  description?: string;
  stock: number;
}

function ProductsContent() {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");

  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [manualCategory, setManualCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch products from MongoDB through our API.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/products", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to fetch products.");
        }

        const data = await response.json();

        if (!data.success) {
          throw new Error("Unable to load products from database.");
        }

        setProducts(data.products);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading products."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchProducts();

    return () => controller.abort();
  }, []);

  const validCategories = ["Men", "Women", "Kids"];

  const selectedCategory = validCategories.includes(urlCategory || "")
    ? urlCategory!
    : manualCategory;

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category.toLowerCase().startsWith(
        selectedCategory.toLowerCase()
      );

    const matchesNew =
      urlCategory !== "New" || product.collection === "New";

    return matchesSearch && matchesCategory && matchesNew;
  });

  const pageTitle =
    urlCategory === "Men"
      ? "Men's Collection"
      : urlCategory === "Women"
        ? "Women's Collection"
        : urlCategory === "Kids"
          ? "Kids' Collection"
          : urlCategory === "New"
            ? "New Releases"
            : "All Products";

  return (
    <main className="min-h-screen bg-white text-black">
      <Navbar />

      <section className="px-6 py-16 md:px-16">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-gray-500">
            Nike Collection
          </p>

          <h1 className="mt-3 text-4xl font-black uppercase md:text-5xl">
            {pageTitle}
          </h1>

          <p className="mt-3 text-gray-500">
            Explore our collection of sports footwear.
          </p>
        </div>

        <ProductFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedCategory={selectedCategory}
          setSelectedCategory={setManualCategory}
        />

        {loading ? (
          <div className="py-20 text-center">
            <p className="text-lg font-semibold">
              Loading products...
            </p>
          </div>
        ) : error ? (
          <div className="py-20 text-center">
            <h2 className="text-2xl font-bold">
              Unable to Load Products
            </h2>

            <p className="mt-3 text-gray-500">
              {error}
            </p>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-gray-500">
              Showing {filteredProducts.length} products
            </p>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    {...product}
                    stock={product.stock ?? 0}
                  />
                ))}
              </div>
            ) : (
              <div className="py-20 text-center">
                <h2 className="text-2xl font-bold">
                  No Products Found
                </h2>

                <p className="mt-3 text-gray-500">
                  Try another search term or category.
                </p>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <>
          <Navbar />
          <main className="flex min-h-screen items-center justify-center bg-white">
            <p className="text-sm font-medium text-gray-600">
              Loading products...
            </p>
          </main>
        </>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
