
"use client";

interface ProductFiltersProps {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  selectedCategory: string;
  setSelectedCategory: (value: string) => void;
}

const categories = ["All", "Men", "Women", "Kids", "Unisex"];

export default function ProductFilters({
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
}: ProductFiltersProps) {
  return (
    <section className="mb-10">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="w-full xl:max-w-md">
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search shoes..."
            className="w-full min-w-0 rounded-full border border-gray-300 px-5 py-3.5 text-sm outline-none transition focus:border-black sm:px-6 sm:py-4 sm:text-base"
          />
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:gap-3 xl:w-auto xl:justify-end">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold transition sm:px-5 sm:py-3 sm:text-sm ${
                selectedCategory === category
                  ? "bg-black text-white"
                  : "bg-gray-100 text-black hover:bg-gray-200"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          setSearchTerm("");
          setSelectedCategory("All");
        }}
        className="mt-5 text-sm font-semibold text-gray-500 underline transition hover:text-black"
      >
        Clear Filters
      </button>
    </section>
  );
}
