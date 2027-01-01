
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import ProductFilters from "@/components/ProductFilters";

interface Product {
  id: number;
  name: string;
  category: string;
  price: string;
  image: string;
  productCollection?: string;
  description?: string;
  stock: number;
}

const PRODUCT_SEARCH_EVENT = "nike-product-search";

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlCategory = searchParams.get("category");

  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") ?? ""
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Listen for search changes from the Navbar.
  useEffect(() => {
    const handleProductSearch = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      setSearchTerm(customEvent.detail);
    };

    window.addEventListener(PRODUCT_SEARCH_EVENT, handleProductSearch);

    return () => {
      window.removeEventListener(PRODUCT_SEARCH_EVENT, handleProductSearch);
    };
  }, []);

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

  // Read the selected category from the URL.
  const validCategories = ["Men", "Women", "Kids", "New"];

  const selectedCategory = validCategories.includes(urlCategory || "")
    ? urlCategory!
    : "All";

  // Reset both search and category filters.
  const handleClearFilters = () => {
    setSearchTerm("");

    window.dispatchEvent(
      new CustomEvent(PRODUCT_SEARCH_EVENT, {
        detail: "",
      })
    );

    router.replace("/products", { scroll: false });
  };

  // Filter products using partial text matching.
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      !normalizedSearch ||
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.category.toLowerCase().includes(normalizedSearch) ||
      product.productCollection?.toLowerCase().includes(normalizedSearch);

    const matchesCategory =
      selectedCategory === "All" ||
      (selectedCategory === "New"
        ? product.productCollection?.trim().toLowerCase() === "new"
        : product.category.toLowerCase().startsWith(
            selectedCategory.toLowerCase()
          ));

    return matchesSearch && matchesCategory;
  });

  // Determine the heading from the selected category or search term.
  const searchCategory =
    normalizedSearch === "men"
      ? "Men"
      : normalizedSearch === "women"
        ? "Women"
        : normalizedSearch === "kids"
          ? "Kids"
          : normalizedSearch === "new"
            ? "New"
            : null;

  const headingCategory =
    selectedCategory !== "All" ? selectedCategory : searchCategory;

  const pageTitle =
    headingCategory === "Men"
      ? "Men's Collection"
      : headingCategory === "Women"
        ? "Women's Collection"
        : headingCategory === "Kids"
          ? "Kids' Collection"
          : headingCategory === "New"
            ? "New Releases"
            : "All Products";

  return (
    <main className="min-h-screen bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
      <Navbar />

      <section className="px-6 py-16 md:px-16">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">
            Nike Collection
          </p>

          <h1 className="mt-3 text-4xl font-black uppercase md:text-5xl">
            {pageTitle}
          </h1>

          <p className="mt-3 text-gray-500 dark:text-gray-400">
            Explore our collection of sports footwear.
          </p>
        </div>

        <ProductFilters onClearFilters={handleClearFilters} />

        {loading ? (
          <div className="py-20 text-center">
            <p className="text-lg font-semibold text-black dark:text-white">
              Loading products...
            </p>
          </div>
        ) : error ? (
          <div className="py-20 text-center">
            <h2 className="text-2xl font-bold text-black dark:text-white">
              Unable to Load Products
            </h2>

            <p className="mt-3 text-gray-500 dark:text-gray-400">
              {error}
            </p>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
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
                <h2 className="text-2xl font-bold text-black dark:text-white">
                  No Products Found
                </h2>

                <p className="mt-3 text-gray-500 dark:text-gray-400">
                  Try another search term or clear your filters.
                </p>

                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-6 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-gray-200"
                >
                  Clear Filters
                </button>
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

          <main className="flex min-h-screen items-center justify-center bg-white dark:bg-[#111111]">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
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
