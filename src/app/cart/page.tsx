
"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const subtotal = cartItems.reduce((total, item) => {
    const price = Number(item.price.replace(/[₹,]/g, ""));
    return total + price * item.quantity;
  }, 0);

  return (
    <main className="min-h-screen bg-white text-black">
      <Navbar />

      <section className="px-6 py-16 md:px-16">
        <h1 className="text-4xl font-black uppercase">
          Shopping Bag
        </h1>

        {cartItems.length === 0 ? (
          <div className="mt-12">
            <p className="text-gray-500">
              Your bag is currently empty.
            </p>

            <Link
              href="/products"
              className="mt-6 inline-block rounded-full bg-black px-8 py-4 font-semibold text-white"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-3">

            <div className="space-y-8 lg:col-span-2">
              {cartItems.map((item) => {
                const price = Number(
                  item.price.replace(/[₹,]/g, "")
                );

                return (
                  <div
                    key={`${item.id}-${item.size}`}
                    className="flex flex-col gap-5 border-b border-gray-200 pb-8 sm:flex-row"
                  >
                    <div
                      className="h-40 w-full shrink-0 rounded-xl bg-gray-100 bg-cover bg-center sm:w-40"
                      style={{
                        backgroundImage: `url(${item.image})`,
                      }}
                    />

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h2 className="text-lg font-bold">
                          {item.name}
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                          {item.price}
                        </p>

                        <p className="mt-2 text-sm text-gray-600">
                          Size: UK {item.size}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-4 rounded-full border border-gray-300 px-4 py-2">
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.id,
                                item.size,
                                item.quantity - 1
                              )
                            }
                            className="text-lg font-bold"
                          >
                            −
                          </button>

                          <span className="font-semibold">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() =>
                              updateQuantity(
                                item.id,
                                item.size,
                                item.quantity + 1
                              )
                            }
                            className="text-lg font-bold"
                          >
                            +
                          </button>
                        </div>

                        <button
                          onClick={() =>
                            removeFromCart(item.id, item.size)
                          }
                          className="text-sm text-red-600 underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="font-semibold sm:text-right">
                      ₹{(price * item.quantity).toLocaleString("en-IN")}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="h-fit rounded-xl bg-gray-50 p-6">
              <h2 className="text-xl font-bold">
                Order Summary
              </h2>

              <div className="mt-6 flex justify-between">
                <span>Subtotal</span>

                <span className="font-semibold">
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>

              <p className="mt-3 text-sm text-gray-500">
                Shipping and taxes calculated at checkout.
              </p>

              <Link
                href="/checkout"
                className="mt-8 block w-full rounded-full bg-black py-4 text-center font-semibold text-white transition hover:bg-gray-800"
              >
                Checkout
              </Link>
            </div>

          </div>
        )}
      </section>
    </main>
  );
}
