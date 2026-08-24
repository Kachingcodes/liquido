"use client";

import ProductRow from "./ProductRow";
import { Package, Search } from "lucide-react";

export default function ProductTable({
  loading,
  products,
  onVisibilityChange,
  onView,
  onEdit,
  onDelete,
}) {
  return (
    <div className="hidden md:block mt-6 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* ================= TABLE HEADER ================= */}
      <div className="px-6 py-4 border-b bg-white flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#1C4672]">
            Product Inventory
          </h2>

          <p className="text-xs text-gray-400 mt-1">
            Manage your products, variants and website visibility.
          </p>
        </div>

        {!loading && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5F9FD] border border-[#8FC0F4]/20">
            <Package size={14} className="text-[#4C86C4]" />

            <span className="text-xs font-semibold text-[#1C4672]">
              {products.length}{" "}
              {products.length === 1 ? "Product" : "Products"}
            </span>
          </div>
        )}
      </div>

      {/* ================= TABLE ================= */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px]">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-100">
              <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Product
              </th>

              <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Category
              </th>

              <th className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Option
              </th>

              <th className="px-5 py-4 text-center text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Variants
              </th>

              <th className="px-5 py-4 text-center text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Display
              </th>

              <th className="px-6 py-4 text-right text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {/* ================= LOADING ================= */}
            {loading ? (
              <tr>
                <td colSpan={6} className="py-16">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-9 h-9 border-2 border-[#8FC0F4] border-t-[#1C4672] rounded-full animate-spin" />

                    <p className="text-sm text-gray-500 mt-4">
                      Loading products...
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      Please wait while we fetch your inventory.
                    </p>
                  </div>
                </td>
              </tr>
            ) : products.length === 0 ? (
              /* ================= EMPTY STATE ================= */
              <tr>
                <td colSpan={6} className="py-16">
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-[#F5F9FD] flex items-center justify-center mb-4">
                      <Search
                        size={24}
                        className="text-[#4C86C4]"
                      />
                    </div>

                    <h3 className="text-sm font-semibold text-gray-700">
                      No products found
                    </h3>

                    <p className="text-xs text-gray-400 mt-1 max-w-xs">
                      Try adjusting your search or add a new product to your
                      inventory.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              /* ================= PRODUCTS ================= */
              products.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  onView={onView}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onVisibilityChange={onVisibilityChange}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ================= TABLE FOOTER ================= */}
      {!loading && products.length > 0 && (
        <div className="px-6 py-3 border-t border-gray-100 bg-gray-50/50">
          <p className="text-xs text-gray-400">
            Showing{" "}
            <span className="font-semibold text-gray-600">
              {products.length}
            </span>{" "}
            {products.length === 1 ? "product" : "products"}
          </p>
        </div>
      )}
    </div>
  );
}