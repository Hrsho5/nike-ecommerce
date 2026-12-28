
"use client";

interface ProductFiltersProps {
  onClearFilters: () => void;
}

export default function ProductFilters({
  onClearFilters,
}: ProductFiltersProps) {
  return (
    <section className="mb-10">
      <button
        type="button"
        onClick={onClearFilters}
        className="text-sm font-semibold text-gray-500 underline transition hover:text-black"
      >
        Clear Filters
      </button>
    </section>
  );
}
