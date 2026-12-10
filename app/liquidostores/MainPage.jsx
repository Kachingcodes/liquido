"use client";

import React from "react";
import toast, { Toaster } from "react-hot-toast";
import { useStore } from "../context/StoreContext";
import { flyToCartAnimation } from "../utils/flyToCart";
import ProductImage from "./components/ProductImage";


export default function MainPage() {
  const {
    filteredProducts,
    favourites,
    toggleFavourite,
    isFavourite,
    viewFavourites,
    addToCart,
    viewSearchResults,
    searchResults,
    leftCartRef,
    topCartRef,
    loading,
    loadingProducts,
    shopReady,
  } = useStore();

  const [selectedProduct, setSelectedProduct] = React.useState(null);

  const [selectedVolume, setSelectedVolume] =
    React.useState("");

  const [selectedVariant, setSelectedVariant] =
    React.useState(null);

  const [quantity, setQuantity] = React.useState(1);

  const modalImageRef = React.useRef(null);

  const productsToDisplay = viewSearchResults
    ? searchResults
    : viewFavourites
    ? favourites
    : filteredProducts;

  const openProduct = (product) => {
    if (!product?.variants?.length) {
      toast.error("This product has no variants.");
      return;
    }

    const firstVariant = product.variants[0];
    const minQty = Math.max(1, Number(product.minOrderQty || 1));

    setSelectedProduct(product);

    setSelectedVolume(firstVariant.volume);

    setSelectedVariant(firstVariant);

    setQuantity(minQty);
  };

  const handleVolumeChange = (volume) => {
    setSelectedVolume(volume);

    const variants =
      selectedProduct.variants.filter(
        (v) => v.volume === volume
      );

    setSelectedVariant(variants[0]);
  };

  const handlePackChange = (packSize) => {
    const variant =
      selectedProduct.variants.find(
        (v) =>
          v.volume === selectedVolume &&
          Number(v.packSize) === Number(packSize)
      );

    if (variant) {
      setSelectedVariant(variant);
    }
  };

if (!shopReady || loadingProducts) {
  return (
    <div className="w-full min-h-[400px] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#1C4672] rounded-full animate-spin" />

        <p className="text-sm text-gray-500">
          Loading products...
        </p>
      </div>
    </div>
  );
}

  return (
    <div className="p-3 sm:p-4 md:p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 relative">

      <Toaster
        position="top-right"
        reverseOrder={false}
      />

      {!productsToDisplay.length && (
        <div className="col-span-full flex flex-col items-center justify-center text-center py-14 sm:py-20 px-4">
          <svg
            viewBox="0 0 140 130"
            className="w-32 h-32 sm:w-40 sm:h-40 text-slate-400 dark:text-slate-400"
            fill="none"
            aria-hidden="true"
          >
            {/* Question mark */}
            <path
              d="M37 33C37 29.2 40.2 26.5 44 26.5C47.8 26.5 50.5 29.1 50.5 32.5C50.5 35.3 48.8 37.2 46.1 38.7C44.3 39.7 43.8 41.1 43.8 43.5"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="43.8" cy="49.5" r="2" fill="currentColor" />

            {/* Decorative accents */}
            <circle cx="29" cy="70" r="2.6" stroke="currentColor" strokeWidth="1.8" />
            <path d="M31.5 85V91M28.5 88H34.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M107 62L111 66M111 62L107 66" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="107" cy="79" r="2.6" stroke="currentColor" strokeWidth="1.8" />

            {/* Shopping bag handle */}
            <path
              d="M55 44V35C55 26.7 61.7 20 70 20C78.3 20 85 26.7 85 35V44"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Shopping bag outline */}
            <path
              d="M47 44H93L99 102H41L47 44Z"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />

            {/* Sad face inside bag */}
            <circle cx="59" cy="69" r="3.2" fill="currentColor" />
            <circle cx="81" cy="69" r="3.2" fill="currentColor" />
            <path
              d="M62 86C64.2 81.2 75.8 81.2 78 86"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>

          <h3 className="mt-4 text-xl sm:text-2xl font-bold text-slate-600 dark:text-slate-200">
            {viewFavourites ? "No Favourites Yet" : "No Products Found"}
          </h3>

          <p className="mt-2 text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
            {viewSearchResults
              ? "Your search did not match any products. Please try again."
              : viewFavourites
              ? "You haven't saved any favourite products yet. Browse our categories to add favourites."
              : "No products matched this selection right now. Please select another category or try again."}
          </p>
        </div>
      )}

      {productsToDisplay.map((product, index) => {

        const lowestPrice =
          product.variants?.length
            ? Math.min(
                ...product.variants.map(
                  (v) => Number(v.price)
                )
              )
            : 0;

        return (

          <div
            key={`${product.id}-${index}`}
            className="bg-white rounded-lg overflow-hidden shadow-sm w-full max-w-[300px] sm:max-w-none mx-auto flex flex-col h-full"
          >

            <div className="w-full aspect-square bg-[#015385] flex items-center justify-center overflow-hidden shrink-0">

              <ProductImage
                image={product.image}
                alt={product.name}
                width={320}
                height={320}
                brandedFrame
                className="object-contain h-full w-full"
              />

            </div>

            <div className="p-4 flex flex-col flex-1 gap-2">

              <div className="flex justify-between items-center">

                <h3 className="font-medium text-gray-800 text-sm md:text-base">
                  {product.name}
                </h3>

                <button
                  onClick={() =>
                    toggleFavourite(product)
                  }
                  className="text-yellow-500 text-lg hover:scale-110 transition"
                >
                  {isFavourite(product.id)
                    ? "★"
                    : "☆"}
                </button>

              </div>

              <p className="text-[#1C4672] font-semibold">

                From ₦
                {lowestPrice.toLocaleString()}

              </p>

              <p className="text-xs text-gray-500">

                {product.variants?.length || 0} Variant
                {(product.variants?.length || 0) !== 1 &&
                  "s"}

              </p>

              {Number(product.minOrderQty || 1) > 1 && (
                <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1 inline-block w-fit">
                  Minimum order: {product.minOrderQty} units
                </p>
              )}

              <button
                onClick={() =>
                  openProduct(product)
                }
                className="mt-auto w-full bg-[#1C4672] text-white py-2 rounded-md hover:opacity-90 transition"
              >
                Shop Now
              </button>

            </div>

          </div>

        );
      })}

      {selectedProduct && (

        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedProduct(null)}
        >

          <div
            onClick={(e) =>
              e.stopPropagation()
            }
            className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[90dvh] overflow-y-auto relative"
          >

            <button
              onClick={() =>
                setSelectedProduct(null)
              }
              className="absolute top-3 right-3 text-xl text-gray-500"
            >
              ✕
            </button>

            <div
              ref={modalImageRef}
              className="w-full max-w-[260px] mx-auto aspect-square rounded-2xl overflow-hidden bg-[#015385] flex justify-center items-center"
            >

              <ProductImage
                image={selectedProduct.image}
                alt={selectedProduct.name}
                width={260}
                height={260}
                brandedFrame
                className="object-contain h-full w-full"
              />

            </div>

            <h2 className="text-xl font-semibold text-center mt-2">

              {selectedProduct.name}

            </h2>

            <div className="mt-4">
              <h4 className="font-medium mb-2">
                Select Volume
              </h4>

              <div className="flex flex-wrap gap-2">

                {[
                  ...new Set(
                    selectedProduct.variants.map(
                      (v) => v.volume
                    )
                  ),
                ].map((volume) => (
                  <button
                    key={volume}
                    onClick={() =>
                      handleVolumeChange(volume)
                    }
                    className={`px-4 py-2 rounded-lg border transition ${
                      selectedVolume === volume
                        ? "bg-[#1C4672] text-white border-[#1C4672]"
                        : "border-gray-300"
                    }`}
                  >
                    {volume}
                  </button>
                ))}

              </div>

            </div>
            <div className="mt-4">
              <h4 className="font-medium mb-2">
                Select Pack Size
              </h4>

              <div className="flex flex-wrap gap-2">

                {selectedProduct.variants
                  .filter(
                    (variant) =>
                      variant.volume === selectedVolume
                  )
                  .map((variant) => (
                    <button
                      key={`${variant.volume}-${variant.packSize}`}
                      onClick={() =>
                        handlePackChange(variant.packSize)
                      }
                      className={`px-4 py-2 rounded-lg border transition ${
                        selectedVariant?.packSize ===
                        variant.packSize
                          ? "bg-[#1C4672] text-white border-[#1C4672]"
                          : "border-gray-300"
                      }`}
                    >
                      {variant.packSize
                        ? `Pack of ${variant.packSize}`
                        : "Single Item"}
                    </button>
                  ))}

              </div>
            </div>

            {selectedVariant && (

              <div className="mt-4 border-t pt-5 space-y-3">

                <div className="flex justify-between">
                  <span className="font-medium">
                    Volume
                  </span>

                  <span>
                    {selectedVariant.volume}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="font-medium">
                    Pack Size
                  </span>

                  <span>
                    {selectedVariant.packSize || "Single Item"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="font-medium">
                    Price
                  </span>

                  <span className="font-semibold text-[#1C4672]">
                    ₦
                    {Number(
                      selectedVariant.price
                    ).toLocaleString()}
                  </span>
                </div>

                {Number(selectedProduct.minOrderQty || 1) > 1 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 font-medium">
                    You must purchase at least {selectedProduct.minOrderQty} units of this product.
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="font-medium">
                    Quantity
                  </span>
                  <div className="flex items-center gap-2 border rounded-lg px-2 py-1">
                    <button
                      type="button"
                      onClick={() => {
                        const minQty = Math.max(1, Number(selectedProduct.minOrderQty || 1));
                        if (quantity <= minQty) {
                          if (minQty > 1) {
                            toast.error(`Minimum order is ${minQty} units.`);
                          }
                          setQuantity(minQty);
                          return;
                        }
                        setQuantity((q) => Math.max(minQty, q - 1));
                      }}
                      className="w-7 h-7 rounded hover:bg-gray-100 transition font-semibold"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={Math.max(1, Number(selectedProduct.minOrderQty || 1))}
                      max={Number(selectedVariant.stock || 999)}
                      value={quantity}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isFinite(val)) return;
                        setQuantity(val);
                      }}
                      aria-label="Purchase quantity"
                      className="w-12 text-center text-sm font-semibold outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const maxStock = Number(selectedVariant.stock || 0);
                        if (maxStock > 0 && quantity >= maxStock) {
                          toast.error("No more stock available.");
                          return;
                        }
                        setQuantity((q) => q + 1);
                      }}
                      className="w-7 h-7 rounded hover:bg-gray-100 transition font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

            )}

            <button
              onClick={() => {

                if (!selectedVariant) {
                  toast.error(
                    "Please select a product variant."
                  );
                  return;
                }

                const minOrderQty = Math.max(1, Number(selectedProduct.minOrderQty || 1));
                const requestedQty = Number.isInteger(Number(quantity)) ? Number(quantity) : minOrderQty;
                const stock = Number(selectedVariant.stock || 0);

                if (stock > 0 && stock < minOrderQty) {
                  toast.error(
                    `Insufficient stock: only ${stock} left, minimum order is ${minOrderQty}.`
                  );
                  return;
                }

                if (requestedQty < minOrderQty) {
                  toast.error(
                    `You must purchase at least ${minOrderQty} units of ${selectedProduct.name}. Adjusted to ${minOrderQty}.`
                  );
                  setQuantity(minOrderQty);
                }

                const finalQty = Math.max(requestedQty, minOrderQty);

                const imageEl = modalImageRef.current;

                if (imageEl) {
                  flyToCartAnimation(
                    imageEl,
                    leftCartRef,
                    topCartRef
                  );
                }

                addToCart({
                  id: `${selectedProduct.id}-${selectedVariant.volume}-${selectedVariant.packSize}`,

                  variantId: selectedVariant.variantId || `${selectedProduct.id}-${selectedVariant.volume}-${selectedVariant.packSize}`,

                  productId: selectedProduct.id,

                  name: selectedProduct.name,

                  categories:
                    selectedProduct.categories?.name,

                  options:
                    selectedProduct.options?.name,

                  image: selectedProduct.image,

                  volume:
                    selectedVariant.volume,

                  packSize:
                    selectedVariant.packSize,

                  price:
                    Number(
                      selectedVariant.price
                    ),

                  stock,

                  minOrderQty,

                }, finalQty);

                setTimeout(() => {
                  setSelectedProduct(null);
                }, 500);

              }}
              className="mt-8 w-full bg-[#1C4672] text-white py-3 rounded-lg hover:bg-[#2d6ab0] transition"
            >
              Add to Cart
            </button>

          </div>

        </div>

      )}

    </div>
  );
}