"use client";

import ProductRow from "./ProductRow";
import { Package, Search } from "lucide-react";

export default function ProductTable({
  loading,
  products,
  totalCount,
  onVisibilityChange,
  onView,
  onEdit,
  onManageVariants,
  onDuplicate,
  onDelete,
}) {
  const displayTotal = typeof totalCount === "number" ? totalCount : products.length;

  return (
    <div className="hidden md:block mt-5 bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] shadow-sm transition-colors">
      {/* Table Header */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-[#1E304A] flex items-center justify-between rounded-t-2xl">
        <div>
          <h2 className="text-sm font-bold text-[#1C4672] dark:text-white">
            Product Inventory
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage product details, categories, variants, and store visibility.
          </p>
        </div>

        {!loading && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F0F6FC] dark:bg-[#18263E] border border-[#1C4672]/10 dark:border-[#243958]">
            <Package size={14} className="text-[#1C4672] dark:text-[#8FC0F4]" />
            <span className="text-xs font-semibold text-[#1C4672] dark:text-white">
              {products.length === displayTotal
                ? `${products.length} ${products.length === 1 ? "Product" : "Products"}`
                : `Showing ${products.length} of ${displayTotal}`}
            </span>
          </div>
        )}
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr className="bg-slate-50/90 dark:bg-[#18263E] border-b border-slate-200/80 dark:border-[#1E304A]">
              <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Product
              </th>
              <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Category
              </th>
              <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Option
              </th>
              <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Variants
              </th>
              <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Display
              </th>
              <th className="px-6 py-3.5 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-[#1E304A]">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-16">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-9 h-9 border-2 border-[#8FC0F4] border-t-[#1C4672] rounded-full animate-spin" />
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mt-4">
                      Loading products...
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Please wait while we fetch your inventory.
                    </p>
                  </div>
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16">
                  <div className="flex flex-col items-center justify-center text-center px-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#F0F6FC] dark:bg-[#18263E] border border-[#1C4672]/10 dark:border-[#243958] flex items-center justify-center mb-4">
                      <Search size={24} className="text-[#4C86C4] dark:text-[#8FC0F4]" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                      No products found
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                      Try adjusting your search or filter criteria, or add a new product.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              products.map((product, index) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  onView={onView}
                  onEdit={onEdit}
                  onManageVariants={onManageVariants}
                  onDuplicate={onDuplicate}
                  onDelete={onDelete}
                  onVisibilityChange={onVisibilityChange}
                  openUpward={products.length > 2 && index >= products.length - 2}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
