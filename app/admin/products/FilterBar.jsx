"use client";

import React, { useState } from "react";
import { Search, Plus, RotateCcw } from "lucide-react";
import NotificationBell from "../components/NotificationBell";

const FilterBar = ({
  onFilterChange,
  onAddClick,
  lowStockAlerts = [],
  onSelectLowStockProduct,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearchChange = (value) => {
    setSearchTerm(value);

    onFilterChange({
      searchTerm: value,
      minPrice: "",
      maxPrice: "",
    });
  };

  const handleReset = () => {
    setSearchTerm("");

    onFilterChange({
      searchTerm: "",
      minPrice: "",
      maxPrice: "",
    });
  };

  return (
    <div className="mt-6">
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* ================= SEARCH ================= */}
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search products..."
              className="
                w-full
                h-12
                rounded-xl
                border border-gray-200
                bg-gray-50
                pl-11
                pr-4
                text-sm
                text-gray-700
                placeholder:text-gray-400
                outline-none
                transition
                focus:bg-white
                focus:border-[#4C86C4]
                focus:ring-4
                focus:ring-[#8FC0F4]/15
              "
            />
          </div>

          {/* ================= ACTIONS ================= */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <NotificationBell
              alerts={lowStockAlerts}
              title="Low Stock Alerts"
              emptyText="All products have healthy stock (more than 2 units remaining)."
              onAlertClick={(alert) => {
                if (alert?.product && typeof onSelectLowStockProduct === "function") {
                  onSelectLowStockProduct(alert.product);
                }
              }}
              buttonClassName="
                relative
                h-12
                w-12
                shrink-0
                rounded-xl
                border border-gray-200
                bg-white
                text-gray-500
                flex
                items-center
                justify-center
                hover:bg-[#F5F9FD]
                hover:text-[#1C4672]
                hover:border-[#8FC0F4]/40
                transition
              "
            />

            {/* Reset */}
            <button
              type="button"
              onClick={handleReset}
              className="
                h-12
                px-4
                rounded-xl
                border border-gray-200
                bg-white
                text-gray-600
                text-sm
                font-semibold
                flex
                items-center
                justify-center
                gap-2
                hover:bg-gray-50
                hover:text-gray-800
                transition
              "
            >
              <RotateCcw size={16} />

              <span>Reset</span>
            </button>

            {/* Add Product */}
            {onAddClick && (
              <button
                type="button"
                onClick={onAddClick}
                className="
                  h-12
                  px-5
                  rounded-xl
                  bg-[#1C4672]
                  text-white
                  text-sm
                  font-semibold
                  flex
                  items-center
                  justify-center
                  gap-2
                  shadow-sm
                  hover:bg-[#16395d]
                  hover:shadow-md
                  transition
                "
              >
                <Plus size={18} />

                <span>Add Product</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;