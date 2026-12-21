
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { name: "Dashboard", href: "/admin" },
  { name: "Orders", href: "/admin/orders" },
  { name: "Products", href: "/admin/products" },
  { name: "Customers", href: "/admin/customers" },
];

interface AdminNavigationProps {
  onNavigate?: () => void;
}

export default function AdminNavigation({
  onNavigate,
}: AdminNavigationProps) {
  const pathname = usePathname();

  return (
    <nav className="mt-8 space-y-2">
      {navigation.map((item) => {
        const isActive =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`block rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
              isActive
                ? "bg-white text-black"
                : "text-gray-400 hover:bg-gray-800 hover:text-white"
            }`}
          >
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}
