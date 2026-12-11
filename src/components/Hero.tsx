
import Link from "next/link";

export default function Hero() {
  return (
    <section
      className="relative flex min-h-162.5 items-center bg-cover bg-center px-6 md:px-16"
      style={{
        backgroundImage:
          "url('https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=2000&q=85')",
      }}
    >
      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-black/40"></div>

      {/* Hero Content */}
      <div className="relative z-10 max-w-2xl text-white">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em]">
          Nike Performance Collection
        </p>

        <h1 className="text-5xl font-black uppercase leading-tight md:text-7xl">
          Unleash
          <br />
          Your Potential.
        </h1>

        <p className="mt-6 max-w-lg text-base text-gray-200 md:text-lg">
          Push beyond your limits. Discover performance
          footwear and sportswear designed to keep you
          moving forward.
        </p>

        <Link
          href="/products"
          className="mt-8 inline-block rounded-full bg-white px-8 py-4 font-bold text-black transition hover:bg-gray-200"
        >
          Shop Now →
        </Link>
      </div>
    </section>
  );
}
