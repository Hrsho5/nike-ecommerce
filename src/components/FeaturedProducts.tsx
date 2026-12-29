import ProductCard from "@/components/ProductCard";

const products = [
  {
    id: 1,
    name: "Nike Air Max Pulse",
    category: "Men's Shoes",
    price: "₹12,999",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
  },
  {
    id: 2,
    name: "Nike Air Force 1",
    category: "Men's Shoes",
    price: "₹9,995",
    image:
      "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=800",
  },
  {
    id: 3,
    name: "Nike Running Shoes",
    category: "Women's Shoes",
    price: "₹10,499",
    image:
      "https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=800",
  },
  {
    id: 4,
    name: "Nike Sports Sneakers",
    category: "Unisex Shoes",
    price: "₹8,999",
    image:
      "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800",
  },
];

export default function FeaturedProducts() {
  return (
    <section className="bg-white px-6 py-20 transition-colors duration-200 dark:bg-[#111111] md:px-16">
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">
          Our Collection
        </p>

        <h2 className="mt-2 text-4xl font-black uppercase text-black dark:text-white md:text-5xl">
          Featured Products
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            id={product.id}
            name={product.name}
            category={product.category}
            price={product.price}
            image={product.image}
            textColor="black"
          />
        ))}
      </div>
    </section>
  );
}