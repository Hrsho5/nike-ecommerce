import Link from "next/link";

interface ProductCardProps {
  id: number;
  name: string;
  category: string;
  price: string;
  image: string;
}

export default function ProductCard({
  id,
  name,
  category,
  price,
  image,
}: ProductCardProps) {
  return (
    <Link href={`/products/${id}`} className="group cursor-pointer">
      <div
        className="h-72 overflow-hidden rounded-xl bg-gray-100 bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.02]"
        style={{ backgroundImage: `url(${image})` }}
      />

      <div className="mt-4">
        <h3 className="text-lg font-bold">{name}</h3>
        <p className="mt-1 text-sm text-gray-500">{category}</p>
        <p className="mt-2 font-semibold">{price}</p>
      </div>
    </Link>
  );
}
