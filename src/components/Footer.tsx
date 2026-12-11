
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-black px-6 py-14 text-white md:px-16">
      <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4">

        <div>
          <h2 className="text-3xl font-black italic tracking-tight">
            NIKE
          </h2>
          <p className="mt-5 max-w-xs text-sm leading-7 text-gray-400">
            Move with confidence. Discover sports footwear and
            apparel designed to help you push beyond your limits.
          </p>
        </div>

        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider">
            Get Help
          </h3>
          <ul className="space-y-3 text-sm text-gray-400">
            <li><Link href="/contact" className="transition hover:text-white">Contact Us</Link></li>
            <li><Link href="/cart" className="transition hover:text-white">Shopping Bag</Link></li>
            <li><Link href="/products" className="transition hover:text-white">Order Products</Link></li>
            <li><Link href="/checkout" className="transition hover:text-white">Checkout</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider">
            Company
          </h3>
          <ul className="space-y-3 text-sm text-gray-400">
            <li><Link href="/about" className="transition hover:text-white">About Us</Link></li>
            <li><Link href="/products?category=Men" className="transition hover:text-white">Men</Link></li>
            <li><Link href="/products?category=Women" className="transition hover:text-white">Women</Link></li>
            <li><Link href="/products?category=Kids" className="transition hover:text-white">Kids</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider">
            Follow Us
          </h3>
          <div className="flex gap-4 text-sm text-gray-400">
            <span>Instagram</span>
            <span>Facebook</span>
          </div>
          <p className="mt-6 text-sm leading-6 text-gray-400">
            Stay active. Stay inspired. Keep moving forward.
          </p>
        </div>

      </div>

      <div className="mt-14 border-t border-gray-800 pt-6 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Nike Store Demo. All rights reserved.
      </div>
    </footer>
  );
}
