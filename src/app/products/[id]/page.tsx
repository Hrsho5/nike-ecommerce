
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import { notFound } from "next/navigation";
import AddToBagButton from "@/components/AddToBagButton";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";

interface ProductDetailsProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetails({
  params,
}: ProductDetailsProps) {
  const { id } = await params;
  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) {
    notFound();
  }

  await connectDB();

  const product = await Product.findOne({
    id: productId,
  }).lean();

  if (!product) {
    notFound();
  }

  // Format product price in Indian Rupees.
  const rawPrice = String(product.price ?? "").replace(/[₹,\s]/g, "");
  const numericPrice = Number(rawPrice);

  const formattedPrice =
    rawPrice !== "" && Number.isFinite(numericPrice)
      ? new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 2,
        }).format(numericPrice)
      : String(product.price ?? "");

  // Determine product stock availability.
  const stock = Math.max(
    0,
    Number.isInteger(Number(product.stock))
      ? Number(product.stock)
      : 0
  );

  // Convert MongoDB document into plain JSON data.
  const serializableProduct = JSON.parse(
    JSON.stringify(product)
  );

  return (
    <main className="flex min-h-full w-full flex-1 flex-col bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
      <Navbar />

      <section className="flex flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-10 md:px-8 md:py-10 lg:px-16 lg:py-12">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 sm:gap-10 md:grid-cols-2 md:gap-8 lg:gap-12">
          <div className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl bg-gray-100 dark:bg-[#252525]">
            <Image
              src={product.image}
              alt={product.name}
              width={700}
              height={700}
              className="aspect-square h-auto w-full object-cover"
              priority
            />
          </div>

          <div className="mx-auto w-full max-w-xl md:max-w-none">
            <p className="text-sm font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">
              {product.category}
            </p>

            <h1 className="mt-3 text-3xl font-black uppercase sm:text-4xl lg:mt-4 lg:text-5xl">
              {product.name}
            </h1>

            <p className="mt-4 text-xl font-bold sm:text-2xl">
              {formattedPrice}
            </p>

            {/* Stock Availability */}
            <div className="mt-3">
              {stock === 0 ? (
                <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                  Out of Stock
                </p>
              ) : stock <= 5 ? (
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                  Only {stock} left in stock
                </p>
              ) : (
                <p className="text-sm font-semibold text-green-700 dark:text-green-400">
                  In Stock
                </p>
              )}
            </div>

            <p className="mt-5 text-sm leading-7 text-gray-600 dark:text-gray-300 sm:text-base">
              {product.description ||
                "Designed for comfort, performance, and everyday style."}
            </p>

            <div className="mt-7">
              <AddToBagButton product={serializableProduct} />
            </div>

            <Link
              href="/products"
              className="mt-7 inline-block text-sm font-semibold underline underline-offset-4 transition hover:text-gray-500 dark:hover:text-gray-300"
            >
              ← Back to Products
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
