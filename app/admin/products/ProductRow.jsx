"use client";

import ProductActionMenu from "./ProductActionMenu";
import VisibilityToggle from "./VisibilityToggle";
import ProductImage from "../../liquidostores/components/ProductImage";

export default function ProductRow({
  product,
  onView,
  onEdit,
  onDelete,
  onVisibilityChange,
}) {
  const category =
    typeof product.categories === "object"
      ? product.categories?.name
      : product.categories;

  const option =
    typeof product.options === "object"
      ? product.options?.name
      : product.options;

  const variantCount = product.variants?.length || 0;

  const isVisible = product.isVisible !== false;

  return (
    <tr className="group border-b border-gray-100 last:border-b-0 hover:bg-[#F8FBFE] transition-colors duration-200">
      {/* ================= PRODUCT ================= */}
      <td className="px-6 py-4">
        <div className="flex items-center gap-4 min-w-[240px]">
          {/* Product Image */}
          <div className="shrink-0">
            <ProductImage
              image={product.image}
              alt={product.name}
              width={64}
              height={64}
              className="w-14 h-14 rounded-xl object-cover border border-gray-100 bg-gray-50"
            />
          </div>

          {/* Product Name */}
          <div className="min-w-0">
            <p className="font-semibold text-gray-800 truncate max-w-[220px]">
              {product.name || "Unnamed Product"}
            </p>

            <p className="text-xs text-gray-400 mt-1">
              {variantCount}{" "}
              {variantCount === 1 ? "variant" : "variants"}
              {Number(product.minOrderQty || 1) > 1 && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                  Min: {product.minOrderQty}
                </span>
              )}
            </p>
          </div>
        </div>
      </td>

      {/* ================= CATEGORY ================= */}
      <td className="px-5 py-4">
        {category ? (
          <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 text-xs font-medium">
            {category}
          </span>
        ) : (
          <span className="text-gray-400 text-sm">—</span>
        )}
      </td>

      {/* ================= OPTION ================= */}
      <td className="px-5 py-4">
        {option ? (
          <span className="text-sm text-gray-600">
            {option}
          </span>
        ) : (
          <span className="text-gray-400 text-sm">—</span>
        )}
      </td>

      {/* ================= VARIANTS ================= */}
      <td className="px-5 py-4 text-center">
        <span className="inline-flex items-center justify-center min-w-[38px] h-8 px-3 rounded-full bg-[#F0F6FC] text-[#1C4672] text-xs font-bold">
          {variantCount}
        </span>
      </td>

      {/* ================= DISPLAY ================= */}
      <td className="px-5 py-4 text-center">
        <div className="flex justify-center">
          <VisibilityToggle
            isVisible={isVisible}
            disabled={!onVisibilityChange}
            onToggle={() =>
              onVisibilityChange?.(product.id, !isVisible)
            }
          />
        </div>
      </td>

      {/* ================= ACTIONS ================= */}
      <td className="px-6 py-4 text-right">
        <div className="flex justify-end">
          <ProductActionMenu
            product={product}
            onView={onView}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </div>
      </td>
    </tr>
  );
}