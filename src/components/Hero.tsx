import Link from "next/link";
import Image from "next/image";

export default function Hero() {
  return (
    <section className="w-full bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
      {/* Hero Image */}
      <div className="relative h-64 w-full overflow-hidden sm:h-80 md:h-105 lg:h-120 xl:h-135">
        <Image
          src="/nike-hero-image-2.png"
          alt="Nike performance collection"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Hero Content */}
      <div className="flex flex-col items-center px-5 py-10 text-center sm:px-10 sm:py-12 md:px-16 md:py-14 lg:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-600 dark:text-gray-400 sm:text-sm sm:tracking-[0.3em]">
          Nike Performance Collection
        </p>

        <h1 className="mt-4 text-4xl font-black uppercase leading-tight sm:text-5xl md:text-6xl lg:text-7xl">
          Unleash
          <br />
          Your Potential.
        </h1>

        <p className="mt-5 max-w-xl text-sm leading-7 text-black dark:text-gray-300 sm:text-base md:text-lg">
          Push beyond your limits. Discover performance
          footwear and sportswear designed to keep you
          moving forward.
        </p>

        <Link
          href="/products"
          className="mt-7 inline-flex items-center justify-center rounded-full bg-black px-8 py-4 text-sm font-bold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 sm:mt-8 sm:text-base"
        >
          Shop Now →
        </Link>
      </div>
    </section>
  );
}