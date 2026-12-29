import Link from "next/link";

interface ProductCardProps {
  id: number;
  name: string;
  category: string;
  price: string;
  image: string;
  stock?: number;
  textColor?: "default" | "black";
}

export default function ProductCard({
  id,
  name,
  category,
  price,
  image,
  stock,
  textColor = "default",
}: ProductCardProps) {
  // Format price in Indian Rupees.
  const rawPrice = String(price ?? "").replace(/[₹,\s]/g, "");
  const numericPrice = Number(rawPrice);

  const formattedPrice =
    rawPrice !== "" && Number.isFinite(numericPrice)
      ? new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 2,
        }).format(numericPrice)
      : price;

  // Determine stock availability when stock is provided.
  const availableStock =
    typeof stock === "number" && Number.isFinite(stock)
      ? Math.max(0, stock)
      : undefined;

  const productTextColor =
    textColor === "black"
      ? "text-black dark:text-white"
      : "text-gray-900 dark:text-white";

  return (
    <Link
      href={`/products/${id}`}
      className="group cursor-pointer"
    >
      <div
        className="h-72 overflow-hidden rounded-xl bg-gray-100 bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.02] dark:bg-[#252525]"
        style={{ backgroundImage: `url(${image})` }}
      />

      <div className="mt-4">
        <h3 className={`text-lg font-bold ${productTextColor}`}>
          {name}
        </h3>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {category}
        </p>

        <p className={`mt-2 font-semibold ${productTextColor}`}>
          {formattedPrice}
        </p>

        {availableStock !== undefined && (
          <div className="mt-2">
            {availableStock === 0 ? (
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                Out of Stock
              </p>
            ) : availableStock <= 5 ? (
              <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                Only {availableStock} left in stock
              </p>
            ) : (
              <p className="text-sm font-semibold text-green-700 dark:text-green-400">
                In Stock
              </p>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}