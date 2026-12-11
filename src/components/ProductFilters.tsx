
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
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="w-full md:max-w-md">
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search shoes..."
            className="w-full rounded-full border border-gray-300 px-6 py-4 outline-none transition focus:border-black"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-6 py-3 text-sm font-semibold transition ${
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
