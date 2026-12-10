"use client";

import React from "react";
import { Search, RotateCcw, SlidersHorizontal } from "lucide-react";

const FilterBar = ({
  filters,
  categoryOptions = [],
  onFilterChange,
  onReset,
}) => {
  const {
    searchTerm = "",
    categoryId = "all",
    displayStatus = "all",
    variantFilter = "all",
  } = filters || {};

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    categoryId !== "all" ||
    displayStatus !== "all" ||
    variantFilter !== "all";

  const updateField = (field, value) => {
    onFilterChange?.({
      ...filters,
      [field]: value,
    });
  };

  return (
    <div className="mt-5">
      <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm p-4 transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => updateField("searchTerm", e.target.value)}
              placeholder="Search products by name, category, or option..."
              aria-label="Search products"
              className="
                w-full h-[42px] rounded-xl border border-slate-200 dark:border-[#243958]
                bg-slate-50 dark:bg-[#0B1220] pl-10 pr-4 text-sm
                text-slate-700 dark:text-slate-200 placeholder:text-slate-400
                outline-none transition
                focus:bg-white dark:focus:bg-[#111C2E] focus:border-[#1C4672]
                focus:ring-3 focus:ring-[#8FC0F4]/25
              "
            />
          </div>

          {/* Filter Dropdowns + Reset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-3 shrink-0">
            {/* Category Filter */}
            <div className="relative lg:w-52">
              <SlidersHorizontal
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <select
                value={categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
                aria-label="Filter by category"
                className="
                  w-full py-2.5 leading-5 rounded-xl border border-slate-200 dark:border-[#243958]
                  bg-slate-50 dark:bg-[#0B1220] pl-10 pr-3 text-sm
                  text-slate-700 dark:text-slate-200 outline-none transition cursor-pointer
                  focus:bg-white dark:focus:bg-[#111C2E] focus:border-[#1C4672]
                "
              >
                <option value="all">All Categories</option>
                {categoryOptions.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Display Status Filter */}
            <div className="relative lg:w-36">
              <select
                value={displayStatus}
                onChange={(e) => updateField("displayStatus", e.target.value)}
                aria-label="Filter by display status"
                className="
                  w-full py-2.5 leading-5 rounded-xl border border-slate-200 dark:border-[#243958]
                  bg-slate-50 dark:bg-[#0B1220] px-3.5 text-sm
                  text-slate-700 dark:text-slate-200 outline-none transition cursor-pointer
                  focus:bg-white dark:focus:bg-[#111C2E] focus:border-[#1C4672]
                "
              >
                <option value="all">All Status</option>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            {/* Variant Filter */}
            <div className="relative lg:w-44">
              <select
                value={variantFilter}
                onChange={(e) => updateField("variantFilter", e.target.value)}
                aria-label="Filter by variants"
                className="
                  w-full py-2.5 leading-5 rounded-xl border border-slate-200 dark:border-[#243958]
                  bg-slate-50 dark:bg-[#0B1220] px-3.5 text-sm
                  text-slate-700 dark:text-slate-200 outline-none transition cursor-pointer
                  focus:bg-white dark:focus:bg-[#111C2E] focus:border-[#1C4672]
                "
              >
                <option value="all">All Variants</option>
                <option value="single">Single (1)</option>
                <option value="multiple">Multiple (2+)</option>
                <option value="none">No Variants (0)</option>
              </select>
            </div>

            {/* Reset */}
            <button
              type="button"
              onClick={onReset}
              disabled={!hasActiveFilters}
              title="Reset filters"
              aria-label="Reset filters"
              className="
                h-[42px] px-4 shrink-0 rounded-xl border border-slate-200 dark:border-[#243958]
                bg-white dark:bg-[#18263E] text-slate-600 dark:text-slate-200
                text-sm font-semibold inline-flex items-center justify-center gap-2
                hover:bg-slate-50 dark:hover:bg-[#1E304A] hover:text-[#1C4672]
                transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer
              "
            >
              <RotateCcw size={15} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
