"use client";

import ProductImage from "../../liquidostores/components/ProductImage";
import ProductActionMenu from "./ProductActionMenu";
import VisibilityToggle from "./VisibilityToggle";
import { Package, Eye } from "lucide-react";

export default function ProductMobileCard({
  loading,
  products,
  onView,
  onEdit,
  onDelete,
  onVisibilityChange,
}) {
  // ================= LOADING =================

  if (loading) {
    return (
      <div className="md:hidden mt-6 space-y-4">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="bg-white rounded-2xl border shadow-sm p-4 animate-pulse"
          >
            <div className="flex gap-4">
              <div className="w-20 h-20 rounded-xl bg-gray-200" />

              <div className="flex-1 space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="h-3 bg-gray-200 rounded w-2/3" />
              </div>
            </div>

            <div className="mt-5 h-10 bg-gray-200 rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  // ================= EMPTY =================

  if (products.length === 0) {
    return (
      <div className="md:hidden mt-6">
        <div className="bg-white rounded-2xl border shadow-sm py-14 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <Package size={22} className="text-gray-400" />
          </div>

          <h3 className="font-semibold text-gray-900">
            No products found
          </h3>

          <p className="text-sm text-gray-500 mt-1">
            Try changing your search or add a new product.
          </p>
        </div>
      </div>
    );
  }

  // ================= PRODUCTS =================

  return (
    <div className="md:hidden mt-6 space-y-4">
      {products.map((product) => {
        const isVisible = product.isVisible !== false;

        const category =
          typeof product.categories === "object"
            ? product.categories?.name
            : product.categories || "-";

        const option =
          typeof product.options === "object"
            ? product.options?.name
            : product.options || "-";

        const variantCount = product.variants?.length || 0;

        return (
          <div
            key={product.id}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
          >
            {/* ================= PRODUCT ================= */}

            <div className="p-4">

              <div className="flex items-start gap-4">

                {/* Image */}

                <div className="shrink-0">
                  <ProductImage
                    image={product.image}
                    alt={product.name}
                    width={80}
                    height={80}
                    className="w-20 h-20 rounded-xl object-cover border border-gray-100 bg-gray-50"
                  />
                </div>

                {/* Information */}

                <div className="flex-1 min-w-0">

                  <div className="flex items-start justify-between gap-2">

                    <div className="min-w-0">

                      <h2 className="font-semibold text-gray-900 text-base truncate">
                        {product.name}
                      </h2>

                      <p className="text-xs text-gray-500 mt-1">
                        {category}
                      </p>

                      <p className="text-xs text-gray-400 mt-0.5">
                        {option}
                      </p>

                      {Number(product.minOrderQty || 1) > 1 && (
                        <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-medium">
                          Min order: {product.minOrderQty}
                        </span>
                      )}

                    </div>

                    <ProductActionMenu
                      product={product}
                      onView={onView}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />

                  </div>

                </div>

              </div>

              {/* ================= PRODUCT META ================= */}

              <div className="mt-4 grid grid-cols-2 gap-3">

                {/* Variants */}

                <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-3">

                  <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">
                    Variants
                  </p>

                  <div className="flex items-center gap-2 mt-1">

                    <div className="w-7 h-7 rounded-lg bg-[#1C4672]/10 flex items-center justify-center">
                      <Package
                        size={14}
                        className="text-[#1C4672]"
                      />
                    </div>

                    <span className="font-semibold text-gray-900">
                      {variantCount}
                    </span>

                  </div>

                </div>

                {/* Display */}

                <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-3">

                  <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">
                    Display
                  </p>

                  <div className="flex items-center justify-between mt-1">

                    <span
                      className={`text-xs font-semibold ${
                        isVisible
                          ? "text-green-600"
                          : "text-gray-400"
                      }`}
                    >
                      {isVisible ? "Visible" : "Hidden"}
                    </span>

                    <VisibilityToggle
                      isVisible={isVisible}
                      disabled={!onVisibilityChange}
                      onToggle={() =>
                        onVisibilityChange?.(
                          product.id,
                          !isVisible
                        )
                      }
                    />

                  </div>

                </div>

              </div>

            </div>

            {/* ================= VIEW BUTTON ================= */}

            <div className="border-t border-gray-100 p-3">

              <button
                type="button"
                onClick={() => onView(product)}
                className="w-full h-10 rounded-xl bg-[#1C4672] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#16395d] transition"
              >
                <Eye size={16} />
                View Product
              </button>

            </div>

          </div>
        );
      })}
    </div>
  );
}