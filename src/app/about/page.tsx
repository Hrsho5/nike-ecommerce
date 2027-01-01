
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
      <Navbar />

      {/* Responsive Hero Section */}
      <section
        className="relative flex h-140 w-full items-center overflow-hidden bg-cover bg-center sm:h-150 md:h-155 lg:h-170"
        style={{
          backgroundImage:
            "url('https://nmp.about.nike.com/about/prod/650c0069-5522-4843-afc4-30a09b9262f2/nike-n7-collection-lenise-omeasoo-1.jpg?m=eyJlZGl0cyI6eyJqcGVnIjp7InF1YWxpdHkiOjEwMH0sIndlYnAiOnsicXVhbGl0eSI6MTAwfSwiZXh0cmFjdCI6eyJsZWZ0IjowLCJ0b3AiOjIyNSwid2lkdGgiOjMyMDAsImhlaWdodCI6MjEzOH0sInJlc2l6ZSI6eyJ3aWR0aCI6MTIwMH19fQ%3D%3D&s=37baf40fcfd3cf14dd84e2185fa3e30c6aa0f7df55180bd8ccd75174be6ba5ad')",
        }}
      >
        <div className="absolute inset-0 bg-black/45" />

        <div className="relative z-10 w-full max-w-2xl px-6 text-white md:px-16">
          <p className="text-sm font-semibold uppercase tracking-[0.3em]">
            Our Story
          </p>

          <h1 className="mt-5 text-5xl font-black uppercase sm:text-6xl md:text-7xl">
            Move Beyond Limits.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-gray-200 sm:text-lg">
            We believe movement has the power to inspire,
            challenge and transform. Discover a collection
            designed for people who never stop moving.
          </p>
        </div>
      </section>

      {/* About Content */}
      <section className="grid grid-cols-1 gap-10 bg-white px-6 py-16 transition-colors duration-200 dark:bg-[#111111] md:grid-cols-2 md:gap-16 md:px-16 md:py-20">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
            Who We Are
          </p>

          <h2 className="mt-4 text-4xl font-black uppercase text-black dark:text-white">
            Built for Every Move.
          </h2>
        </div>

        <div className="leading-8 text-gray-600 dark:text-gray-300">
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
            className="mt-8 inline-block rounded-full bg-black px-8 py-4 font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
          >
            Explore Collection →
          </Link>
        </div>
      </section>
    </main>
  );
}
