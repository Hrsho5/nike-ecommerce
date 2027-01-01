
"use client";

import { useState } from "react";
import { useCart } from "@/context/CartContext";

interface AddToBagButtonProps {
  product: {
    id: number;
    name: string;
    price: string;
    image: string;
  };
}

const shoeSizes = ["6", "7", "8", "9", "10"];

export default function AddToBagButton({
  product,
}: AddToBagButtonProps) {
  const { addToCart } = useCart();

  const [selectedSize, setSelectedSize] = useState("");
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const handleAddToBag = () => {
    if (!selectedSize) {
      setError("Please select a shoe size first.");
      setAdded(false);
      return;
    }

    addToCart({
      ...product,
      size: selectedSize,
    });

    setError("");
    setAdded(true);
  };

  return (
    <div className="mt-8">
      <h3 className="mb-4 text-sm font-bold">
        Select Size (UK)
      </h3>

      <div className="grid grid-cols-5 gap-3">
        {shoeSizes.map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => {
              setSelectedSize(size);
              setError("");
              setAdded(false);
            }}
            className={`rounded-lg border py-3 font-semibold transition ${
              selectedSize === size
                ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                : "border-gray-300 bg-white text-black hover:border-black dark:border-gray-600 dark:bg-[#111111] dark:text-white dark:hover:border-white"
            }`}
          >
            {size}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleAddToBag}
        className="mt-6 w-full rounded-full border border-black bg-black px-8 py-4 font-semibold text-white transition hover:bg-gray-800 dark:border-white dark:bg-white dark:text-black dark:hover:bg-gray-200"
      >
        {added ? "Added to Bag ✓" : "Add to Bag"}
      </button>
    </div>
  );
}
