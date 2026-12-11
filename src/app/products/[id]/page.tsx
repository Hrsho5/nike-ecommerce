
import Link from "next/link";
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

  // Convert MongoDB ObjectId and document values into plain JSON data.
  const serializableProduct = JSON.parse(
    JSON.stringify(product)
  );

  return (
    <main className="min-h-screen bg-white text-black">
      <Navbar />

      <section className="px-6 py-16 md:px-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 md:grid-cols-2">

          <div className="overflow-hidden rounded-2xl bg-gray-100">
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gray-500">
              {product.category}
            </p>

            <h1 className="mt-4 text-4xl font-black uppercase md:text-5xl">
              {product.name}
            </h1>

            <p className="mt-5 text-2xl font-bold">
              {product.price}
            </p>

            <p className="mt-6 leading-7 text-gray-600">
              {product.description ||
                "Designed for comfort, performance, and everyday style."}
            </p>

            <div className="mt-8">
              <AddToBagButton product={serializableProduct} />
            </div>

            <Link
              href="/products"
              className="mt-8 inline-block text-sm font-semibold underline underline-offset-4 transition hover:text-gray-500"
            >
              ← Back to Products
            </Link>
          </div>

        </div>
      </section>
    </main>
  );
}
