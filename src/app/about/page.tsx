
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white text-black">
      <Navbar />

      <section className="relative flex min-h-112.5 items-center bg-cover bg-center px-6 md:px-16"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=2000&q=85')",
        }}
      >
        <div className="absolute inset-0 bg-black/50" />

        <div className="relative z-10 max-w-2xl text-white">
          <p className="text-sm font-semibold uppercase tracking-[0.3em]">
            Our Story
          </p>

          <h1 className="mt-5 text-5xl font-black uppercase md:text-7xl">
            Move Beyond Limits.
          </h1>

          <p className="mt-6 text-lg text-gray-200">
            We believe movement has the power to inspire,
            challenge and transform. Discover a collection
            designed for people who never stop moving.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-12 px-6 py-20 md:grid-cols-2 md:px-16">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-gray-500">
            Who We Are
          </p>

          <h2 className="mt-4 text-4xl font-black uppercase">
            Built for Every Move.
          </h2>
        </div>

        <div className="leading-8 text-gray-600">
          <p>
            Our store is a sportswear eCommerce demonstration
            project created to bring together style, comfort
            and performance in one shopping experience.
          </p>

          <p className="mt-5">
            Explore footwear collections for men, women and
            kids, discover new styles and enjoy a simple
            shopping journey.
          </p>

          <Link
            href="/products"
            className="mt-8 inline-block rounded-full bg-black px-8 py-4 font-semibold text-white transition hover:bg-gray-800"
          >
            Explore Collection →
          </Link>
        </div>
      </section>
    </main>
  );
}
