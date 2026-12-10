"use client";

import ProductImage from "../../liquidostores/components/ProductImage";
import ProductActionMenu from "./ProductActionMenu";
import VisibilityToggle from "./VisibilityToggle";
import { Package, Layers, Eye } from "lucide-react";

export default function ProductMobileCard({
  loading,
  products,
  onView,
  onEdit,
  onManageVariants,
  onDuplicate,
  onDelete,
  onVisibilityChange,
}) {
  if (loading) {
    return (
      <div className="md:hidden mt-5 space-y-4">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] shadow-sm p-4 animate-pulse"
          >
            <div className="flex gap-4">
              <div className="w-20 h-20 rounded-xl bg-slate-200 dark:bg-[#18263E]" />
              <div className="flex-1 space-y-3">
                <div className="h-4 bg-slate-200 dark:bg-[#18263E] rounded w-3/4" />
                <div className="h-3 bg-slate-200 dark:bg-[#18263E] rounded w-1/2" />
                <div className="h-3 bg-slate-200 dark:bg-[#18263E] rounded w-2/3" />
              </div>
            </div>
            <div className="mt-5 h-10 bg-slate-200 dark:bg-[#18263E] rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="md:hidden mt-5">
        <div className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] shadow-sm py-14 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#F0F6FC] dark:bg-[#18263E] flex items-center justify-center mx-auto mb-3">
            <Package size={22} className="text-[#4C86C4] dark:text-[#8FC0F4]" />
          </div>
          <h3 className="font-bold text-slate-900 dark:text-white">
            No products found
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Try changing your search or filters, or add a new product.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="md:hidden mt-5 space-y-4">
      {products.map((product) => {
        const isVisible = product.isVisible !== false;

        const category =
          typeof product.categories === "object"
            ? product.categories?.name
            : product.categories || "—";

        const option =
          typeof product.options === "object"
            ? product.options?.name
            : product.options || "—";

        const variantCount = product.variants?.length || 0;

        return (
          <div
            key={product.id}
            className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] shadow-sm overflow-visible"
          >
            <div className="p-4">
              <div className="flex items-start gap-3.5">
                <div className="shrink-0 w-18 h-18 rounded-xl overflow-hidden border border-slate-200/80 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] p-1">
                  <ProductImage
                    image={product.image}
                    alt={product.name}
                    width={72}
                    height={72}
                    className="w-full h-full rounded-lg object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate">
                        {product.name}
                      </h2>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F0F6FC] dark:bg-[#18263E] text-[#1C4672] dark:text-[#8FC0F4] text-[11px] font-semibold">
                          {category}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {option}
                        </span>
                      </div>

                      {Number(product.minOrderQty || 1) > 1 && (
                        <span className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
                          Min order: {product.minOrderQty}
                        </span>
                      )}
                    </div>

                    <ProductActionMenu
                      product={product}
                      onView={onView}
                      onEdit={onEdit}
                      onManageVariants={onManageVariants}
                      onDuplicate={onDuplicate}
                      onVisibilityChange={onVisibilityChange}
                      onDelete={onDelete}
                    />
                  </div>
                </div>
              </div>

              {/* Variants & Display Meta */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-[#18263E] border border-slate-200/60 dark:border-[#243958] px-3 py-2.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Variants
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-7 h-7 rounded-lg bg-[#1C4672]/10 dark:bg-[#4C86C4]/20 flex items-center justify-center">
                      <Layers size={14} className="text-[#1C4672] dark:text-[#8FC0F4]" />
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      {variantCount}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#18263E] border border-slate-200/60 dark:border-[#243958] px-3 py-2.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Display
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span
                      className={`text-xs font-bold ${
                        isVisible
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-400"
                      }`}
                    >
                      {isVisible ? "Visible" : "Hidden"}
                    </span>
                    <VisibilityToggle
                      isVisible={isVisible}
                      disabled={!onVisibilityChange}
                      onToggle={() => onVisibilityChange?.(product.id, !isVisible)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-[#1E304A] p-3">
              <button
                type="button"
                onClick={() => onView(product)}
                className="w-full h-10 rounded-xl bg-[#1C4672] hover:bg-[#16395d] text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Eye size={16} />
                <span>View Product</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
