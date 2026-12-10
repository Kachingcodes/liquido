"use client";

import { X, Package, Tag, Layers3, Eye, EyeOff } from "lucide-react";
import ProductImage from "../../liquidostores/components/ProductImage";
import { useBodyScrollLock } from "@/app/hooks/useBodyScrollLock";

const ProductDetails = ({ product, onClose }) => {
  useBodyScrollLock(Boolean(product));

  if (!product) return null;

  const category =
    typeof product.categories === "object"
      ? product.categories?.name
      : product.categories || "-";

  const option =
    typeof product.options === "object"
      ? product.options?.name
      : product.options || "-";

  const variants = product.variants || [];
  const isVisible = product.isVisible !== false;

  return (
    <div className="fixed inset-0 z-50">
      {/* ================= BACKDROP ================= */}
      <div
        className="absolute inset-0 bg-[#071827]/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* ================= DRAWER ================= */}
      <div className="absolute right-0 top-0 h-full w-full md:max-w-2xl bg-gray-50 shadow-2xl flex flex-col">
        {/* ================= HEADER ================= */}
        <div className="sticky top-0 z-20 bg-[#1C4672] text-white px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[#8FC0F4] text-xs font-bold uppercase tracking-[0.18em] mb-1">
                Product Details
              </p>

              <h2 className="text-xl md:text-2xl font-bold">
                {product.name}
              </h2>

              <p className="text-white/60 text-xs mt-1">
                Product ID: {product.id}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="shrink-0 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* ================= CONTENT ================= */}
        <div className="flex-1 overflow-y-auto p-5 md:p-7 space-y-6">
          {/* ================= PRODUCT HERO ================= */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-5 md:p-6">
              <div className="flex flex-col sm:flex-row gap-6">
                {/* Image */}
                <div className="shrink-0 flex justify-center">
                  <div className="w-40 h-40 md:w-48 md:h-48 rounded-2xl bg-gray-50 border border-gray-100 p-3 flex items-center justify-center">
                    <ProductImage
                      image={product.image}
                      alt={product.name}
                      width={200}
                      height={200}
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                </div>

                {/* Main information */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">
                        Product
                      </p>

                      <h3 className="text-2xl font-bold text-gray-900 mt-1">
                        {product.name}
                      </h3>
                    </div>

                    {/* Visibility */}
                    <div
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                        isVisible
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {isVisible ? (
                        <Eye size={14} />
                      ) : (
                        <EyeOff size={14} />
                      )}

                      {isVisible ? "Visible" : "Hidden"}
                    </div>
                  </div>

                  {/* Category / Option */}
                  <div className="grid grid-cols-2 gap-3 mt-6">
                    <div className="rounded-xl bg-[#F5F9FD] border border-[#8FC0F4]/20 p-3">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <Tag size={14} />

                        <span className="text-[11px] uppercase font-semibold">
                          Category
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-[#1C4672]">
                        {category}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#F5F9FD] border border-[#8FC0F4]/20 p-3">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <Package size={14} />

                        <span className="text-[11px] uppercase font-semibold">
                          Option
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-[#1C4672]">
                        {option}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Product summary */}
            <div className="grid grid-cols-3 border-t border-gray-100">
              <div className="p-4 text-center border-r border-gray-100">
                <p className="text-xs text-gray-400 uppercase font-semibold">
                  Variants
                </p>

                <p className="text-xl font-bold text-[#1C4672] mt-1">
                  {variants.length}
                </p>
              </div>

              <div className="p-4 text-center border-r border-gray-100">
                <p className="text-xs text-gray-400 uppercase font-semibold">
                  Stock
                </p>

                <p className="text-xl font-bold text-[#1C4672] mt-1">
                  {variants.reduce(
                    (total, variant) =>
                      total + Number(variant.stock || 0),
                    0
                  )}
                </p>
              </div>

              <div className="p-4 text-center">
                <p className="text-xs text-gray-400 uppercase font-semibold">
                  Min Order
                </p>

                <p className="text-xl font-bold text-[#1C4672] mt-1">
                  {Number(product.minOrderQty || 1) > 1
                    ? `${product.minOrderQty} units`
                    : "1 unit"}
                </p>
              </div>
            </div>
          </div>

          {/* ================= VARIANTS ================= */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-[#1C4672]">
                  Product Variants
                </h3>

                <p className="text-xs text-gray-400 mt-1">
                  Available sizes, pack quantities, pricing and stock.
                </p>
              </div>

              <div className="w-9 h-9 rounded-xl bg-[#F5F9FD] flex items-center justify-center text-[#1C4672]">
                <Layers3 size={18} />
              </div>
            </div>

            {variants.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-8 text-center">
                <Package
                  size={28}
                  className="mx-auto text-gray-300 mb-3"
                />

                <p className="text-sm font-medium text-gray-500">
                  No variants available.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {variants.map((variant, index) => {
                  const stock = Number(variant.stock || 0);

                  const stockStatus =
                    stock === 0
                      ? {
                          label: "Out of stock",
                          className: "bg-red-50 text-red-600",
                        }
                      : stock <= 10
                      ? {
                          label: "Low stock",
                          className: "bg-orange-50 text-orange-600",
                        }
                      : {
                          label: "In stock",
                          className: "bg-green-50 text-green-600",
                        };

                  return (
                    <div
                      key={variant.variantId || index}
                      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 md:p-5"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-gray-400 uppercase font-semibold">
                            Variant {index + 1}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <h4 className="font-bold text-gray-900">
                              {variant.volume || "No volume"}
                            </h4>

                            {variant.packSize && (
                              <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600 text-xs font-medium">
                                Pack of {variant.packSize}
                              </span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${stockStatus.className}`}
                        >
                          {stockStatus.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-4">
                        {/* Price */}
                        <div className="rounded-xl bg-gray-50 p-3">
                          <p className="text-[11px] text-gray-400 uppercase font-semibold">
                            Price
                          </p>

                          <p className="text-base font-bold text-[#1C4672] mt-1">
                            ₦
                            {Number(
                              variant.price || 0
                            ).toLocaleString()}
                          </p>
                        </div>

                        {/* Stock */}
                        <div className="rounded-xl bg-gray-50 p-3">
                          <p className="text-[11px] text-gray-400 uppercase font-semibold">
                            Stock
                          </p>

                          <p className="text-base font-bold text-gray-900 mt-1">
                            {stock.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ================= FOOTER ================= */}
        <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl bg-[#1C4672] text-white text-sm font-semibold hover:bg-[#16395d] transition"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;