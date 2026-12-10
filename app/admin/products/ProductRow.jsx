"use client";

import { Layers } from "lucide-react";
import ProductActionMenu from "./ProductActionMenu";
import VisibilityToggle from "./VisibilityToggle";
import ProductImage from "../../liquidostores/components/ProductImage";

export default function ProductRow({
  product,
  onView,
  onEdit,
  onManageVariants,
  onDuplicate,
  onDelete,
  onVisibilityChange,
  openUpward = false,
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
    <tr className="group border-b border-slate-100 dark:border-[#1E304A] last:border-b-0 hover:bg-[#F8FBFE] dark:hover:bg-[#162742] transition-colors duration-150">
      {/* Product */}
      <td className="px-6 py-4">
        <div className="flex items-center gap-4 min-w-[240px]">
          <div className="shrink-0 w-13 h-13 rounded-xl overflow-hidden border border-slate-200/80 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] flex items-center justify-center p-1">
            <ProductImage
              image={product.image}
              alt={product.name}
              width={64}
              height={64}
              className="w-full h-full rounded-lg object-cover"
            />
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-sm text-slate-900 dark:text-white truncate max-w-[240px] group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] transition-colors">
              {product.name || "Unnamed Product"}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {variantCount} {variantCount === 1 ? "variant" : "variants"}
              </span>

              {Number(product.minOrderQty || 1) > 1 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-400/20 text-[11px] font-semibold">
                  Min: {product.minOrderQty}
                </span>
              )}
            </div>
          </div>
        </div>
      </td>

      {/* Category */}
      <td className="px-5 py-4">
        {category ? (
          <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#F0F6FC] dark:bg-[#18263E] text-[#1C4672] dark:text-[#8FC0F4] border border-[#1C4672]/10 dark:border-[#243958] text-xs font-semibold whitespace-nowrap">
            {category}
          </span>
        ) : (
          <span className="text-slate-400 text-sm">—</span>
        )}
      </td>

      {/* Option / Subcategory */}
      <td className="px-5 py-4">
        {option ? (
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {option}
          </span>
        ) : (
          <span className="text-slate-400 text-sm">—</span>
        )}
      </td>

      {/* Variants Badge */}
      <td className="px-5 py-4 text-center">
        <span className="inline-flex items-center justify-center gap-1.5 min-w-[44px] h-7 px-3 rounded-full bg-slate-100 dark:bg-[#18263E] text-[#1C4672] dark:text-[#8FC0F4] text-xs font-bold">
          <Layers size={13} />
          <span>{variantCount}</span>
        </span>
      </td>

      {/* Visibility */}
      <td className="px-5 py-4 text-center">
        <div className="flex justify-center">
          <VisibilityToggle
            isVisible={isVisible}
            disabled={!onVisibilityChange}
            onToggle={() => onVisibilityChange?.(product.id, !isVisible)}
          />
        </div>
      </td>

      {/* Actions */}
      <td className="px-6 py-4 text-right">
        <div className="flex justify-end">
          <ProductActionMenu
            product={product}
            onView={onView}
            onEdit={onEdit}
            onManageVariants={onManageVariants}
            onDuplicate={onDuplicate}
            onVisibilityChange={onVisibilityChange}
            onDelete={onDelete}
            openUpward={openUpward}
          />
        </div>
      </td>
    </tr>
  );
}
