
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Navbar from "@/components/Navbar";

export const dynamic = "force-dynamic";

interface TokenPayload {
  userId: string;
}

export default async function AccountPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("nike_session")?.value;

  if (!token) {
    redirect("/login");
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing.");
  }

  let decoded: TokenPayload;

  try {
    decoded = jwt.verify(token, secret) as TokenPayload;
  } catch {
    redirect("/login");
  }

  await connectDB();

  const user = await User.findById(decoded.userId)
    .select("name email role createdAt")
    .lean();

  if (!user) {
    redirect("/login");
  }

  const accountUser = {
    name: String(user.name),
    email: String(user.email),
    role: String(user.role),
    createdAt: user.createdAt
      ? new Date(user.createdAt).toLocaleDateString("en-IN")
      : "Not available",
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white px-5 py-12">
        <div className="mx-auto max-w-5xl">

          <div className="mb-10">
            <h1 className="text-3xl font-bold text-black">
              My Account
            </h1>

            <p className="mt-2 text-gray-500">
              Welcome back, {accountUser.name}.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">

            <section className="rounded-xl border border-gray-200 p-6 md:col-span-2">
              <h2 className="mb-6 text-xl font-semibold text-black">
                Account Information
              </h2>

              <div className="space-y-5">

                <div>
                  <p className="text-sm text-gray-500">Full Name</p>
                  <p className="mt-1 font-medium text-black">
                    {accountUser.name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Email Address</p>
                  <p className="mt-1 font-medium text-black">
                    {accountUser.email}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Account Type</p>
                  <p className="mt-1 font-medium capitalize text-black">
                    {accountUser.role}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Member Since</p>
                  <p className="mt-1 font-medium text-black">
                    {accountUser.createdAt}
                  </p>
                </div>

              </div>
            </section>

            <section className="rounded-xl border border-gray-200 p-6">
              <h2 className="mb-5 text-xl font-semibold text-black">
                Quick Links
              </h2>

              <div className="space-y-4">

                <Link
                  href="/orders"
                  className="block rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-black transition hover:bg-gray-200"
                >
                  My Orders →
                </Link>

                <Link
                  href="/products"
                  className="block rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-black transition hover:bg-gray-200"
                >
                  Continue Shopping →
                </Link>

                <form action="/api/auth/logout" method="POST">
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
                  >
                    Sign Out
                  </button>
                </form>

              </div>
            </section>

          </div>
        </div>
      </main>
    </>
  );
}
