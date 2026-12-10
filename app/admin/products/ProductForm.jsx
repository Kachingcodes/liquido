"use client";

import { useEffect, useState } from "react";
import {
  X,
  Plus,
  Trash2,
  Image as ImageIcon,
  Package,
  Tag,
  Layers,
  Save,
} from "lucide-react";
import { CldImage } from "next-cloudinary";
import toast from "react-hot-toast";

const ProductForm = ({
  mode,
  product,
  initialSection = null,
  initialCategories = [],
  onClose,
  onSuccess,
}) => {
  const emptyVariant = {
    variantId: crypto.randomUUID(),
    volume: "",
    packSize: "",
    price: "",
    stock: "",
  };

  const [selectedImage, setSelectedImage] = useState(null);
  const [categories, setCategories] = useState(() =>
    Array.isArray(initialCategories)
      ? initialCategories.filter((cat) => cat.active)
      : []
  );
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    categories: "",
    options: "",
    image: null,
    variants: [emptyVariant],
    isVisible: true,
    minOrderQty: 1,
  });
  const [hasMinOrder, setHasMinOrder] = useState(false);

  // ================= IMAGE PREVIEW =================

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(selectedImage);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  // ================= LOAD PRODUCT =================

  useEffect(() => {
    if (mode === "edit" && product) {
      const minQty = Math.max(1, Number(product.minOrderQty || 1));
      setHasMinOrder(minQty > 1);
      setFormData({
        name: product.name || "",

        categories:
          typeof product.categories === "object"
            ? product.categories.id
            : product.categories || "",

        options:
          typeof product.options === "object"
            ? product.options.id
            : product.options || "",

        image: product.image || null,

        variants:
          product.variants?.length > 0
            ? product.variants
            : [emptyVariant],

        isVisible: product.isVisible ?? true,
        minOrderQty: minQty,
      });
    } else if (mode === "duplicate" && product) {
      const minQty = Math.max(1, Number(product.minOrderQty || 1));
      setHasMinOrder(minQty > 1);
      setFormData({
        name: product.name ? `${product.name} (Copy)` : "",

        categories:
          typeof product.categories === "object"
            ? product.categories.id
            : product.categories || "",

        options:
          typeof product.options === "object"
            ? product.options.id
            : product.options || "",

        image: product.image || null,

        variants:
          product.variants?.length > 0
            ? product.variants.map((v) => ({
                volume: v.volume ?? "",
                packSize: v.packSize ?? "",
                price: v.price ?? "",
                stock: v.stock ?? "",
                variantId: crypto.randomUUID(),
              }))
            : [emptyVariant],

        isVisible: false,
        minOrderQty: minQty,
      });
    } else if (mode === "add") {
      setHasMinOrder(false);
    }
  }, [mode, product]);

  useEffect(() => {
    if (initialSection === "variants") {
      const timer = setTimeout(() => {
        document
          .getElementById("product-variants-section")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [initialSection]);

  // ================= FETCH CATEGORIES =================

  useEffect(() => {
    if (Array.isArray(initialCategories) && initialCategories.length > 0) {
      setCategories(initialCategories.filter((cat) => cat.active));
      return;
    }

    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/admin/categories", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Failed to fetch categories");
        }
        const payload = await res.json();
        const data = Array.isArray(payload.categories) ? payload.categories : [];
        setCategories(data.filter((cat) => cat.active));
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };

    fetchCategories();
  }, [initialCategories]);

  // ================= FETCH OPTIONS =================

  useEffect(() => {
    if (!formData.categories) {
      setOptions([]);
      return;
    }

    const selectedCategory = categories.find(
      (cat) => cat.id === formData.categories
    );
    const opts = Array.isArray(selectedCategory?.options)
      ? selectedCategory.options.filter((opt) => opt.active !== false)
      : [];
    setOptions(opts);
  }, [formData.categories, categories]);

  // ================= INPUT HANDLING =================

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "categories") {
      setFormData((prev) => ({
        ...prev,
        categories: value,
        options: "",
      }));

      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ================= VARIANTS =================

  const handleVariantChange = (index, field, value) => {
    const updatedVariants = [...formData.variants];

    updatedVariants[index][field] =
      field === "price" || field === "stock"
        ? Number(value)
        : value;

    setFormData((prev) => ({
      ...prev,
      variants: updatedVariants,
    }));
  };

  const addVariant = () => {
    setFormData((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          variantId: crypto.randomUUID(),
          volume: "",
          packSize: "",
          price: "",
          stock: "",
        },
      ],
    }));
  };

  const removeVariant = (index) => {
    if (formData.variants.length === 1) return;

    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter(
        (_, i) => i !== index
      ),
    }));
  };

  // ================= SUBMIT =================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if ((mode === "add" || mode === "duplicate") && !selectedImage && !formData.image) {
      toast.error("Please select a product image.");
      return;
    }

    const parsedMinQty = hasMinOrder ? Number(formData.minOrderQty) : 1;
    if (hasMinOrder && (!Number.isInteger(parsedMinQty) || parsedMinQty < 2)) {
      toast.error("Minimum purchase quantity must be a whole number of at least 2.");
      return;
    }

    setLoading(true);

    try {
      let uploadedImage = formData.image
        ? {
            publicId: formData.image.publicId || "",
            secureUrl: formData.image.secureUrl || "",
          }
        : null;

      // ================= CLOUDINARY =================

      if (selectedImage) {
        const data = new FormData();

        data.append("file", selectedImage);
        data.append(
          "upload_preset",
          "liquido_products"
        );

        const response = await fetch(
          "https://api.cloudinary.com/v1_1/ydnwlzcj/image/upload",
          {
            method: "POST",
            body: data,
          }
        );

        const result = await response.json();

        uploadedImage = {
          publicId: result.public_id,
          secureUrl: result.secure_url,
        };
      }

      // ================= CATEGORY / OPTION =================

      const selectedCategory = categories.find(
        (cat) => cat.id === formData.categories
      );

      const selectedOption = options.find(
        (opt) => opt.id === formData.options
      );

      if (!selectedCategory || !selectedOption) {
        toast.error(
          "Please select a valid category and option."
        );

        setLoading(false);
        return;
      }

      // ================= PRODUCT DATA =================

      const productData = {
        ...formData,
        minOrderQty: parsedMinQty,

        image: uploadedImage,

        categories: {
          id: selectedCategory.id,
          name: selectedCategory.name,
        },

        options: {
          id: selectedOption.id,
          name: selectedOption.name,
        },
      };

      // ================= ADD =================

      if (mode === "add" || mode === "duplicate") {
        const res = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(productData),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || "Failed to save product.");
        }

        toast.success(
          mode === "duplicate"
            ? "Product duplicated successfully"
            : "Product saved successfully"
        );
      }

      // ================= UPDATE =================

      else {
        const res = await fetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(productData),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || "Failed to update product.");
        }

        toast.success("Product updated successfully");
      }

      onSuccess();
    } catch (error) {
      console.error(error);
      toast.error("Failed to save product.");
    } finally {
      setLoading(false);
    }
  };

  // ================= UI =================

  return (
    <div className="fixed inset-0 z-50">

      {/* Overlay */}

      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
      />

      {/* Drawer */}

      <div className="absolute right-0 top-0 h-full w-full md:max-w-2xl bg-white shadow-2xl flex flex-col">

        {/* ================= HEADER ================= */}

        <div className="shrink-0 border-b bg-white px-5 md:px-7 py-5">

          <div className="flex items-start justify-between">

            <div>

              <div className="flex items-center gap-3">

                <div className="w-10 h-10 rounded-xl bg-[#1C4672]/10 flex items-center justify-center">
                  <Package
                    size={21}
                    className="text-[#1C4672]"
                  />
                </div>

                <div>

                  <h2 className="text-xl md:text-2xl font-bold text-gray-900">
                    {mode === "add"
                      ? "Add Product"
                      : mode === "duplicate"
                      ? "Duplicate Product"
                      : initialSection === "variants"
                      ? "Manage Variants"
                      : "Edit Product"}
                  </h2>

                  <p className="text-sm text-gray-500 mt-0.5">
                    {mode === "add"
                      ? "Add a new product to your store."
                      : mode === "duplicate"
                      ? "Create a copy from an existing product."
                      : "Update your product information and variants."}
                  </p>

                </div>

              </div>

            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition"
            >
              <X size={21} />
            </button>

          </div>

        </div>

        {/* ================= CONTENT ================= */}

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto"
        >

          <div className="p-5 md:p-7 space-y-7">

            {/* ================= BASIC INFORMATION ================= */}

            <section>

              <div className="flex items-center gap-2 mb-4">

                <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                  <Tag size={17} />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900">
                    Product Information
                  </h3>

                  <p className="text-xs text-gray-500">
                    Basic details about the product.
                  </p>
                </div>

              </div>

              <div className="space-y-4">

                {/* Product Name */}

                <div>

                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Product Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter product name"
                    className="w-full h-11 border border-gray-200 rounded-xl px-4 outline-none transition focus:border-[#1C4672] focus:ring-2 focus:ring-[#1C4672]/10"
                  />

                </div>

                {/* Category + Option */}

                <div className="grid sm:grid-cols-2 gap-4">

                  <div>

                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Category
                    </label>

                    <select
                      name="categories"
                      value={formData.categories}
                      onChange={handleChange}
                      required
                      className="w-full h-11 border border-gray-200 rounded-xl px-3 outline-none bg-white focus:border-[#1C4672] focus:ring-2 focus:ring-[#1C4672]/10"
                    >

                      <option value="">
                        Select Category
                      </option>

                      {categories.map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      ))}

                    </select>

                  </div>

                  <div>

                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Option
                    </label>

                    <select
                      name="options"
                      value={formData.options}
                      onChange={handleChange}
                      required
                      disabled={!formData.categories}
                      className="w-full h-11 border border-gray-200 rounded-xl px-3 outline-none bg-white disabled:bg-gray-50 disabled:text-gray-400 focus:border-[#1C4672] focus:ring-2 focus:ring-[#1C4672]/10"
                    >

                      <option value="">
                        {formData.categories
                          ? "Select Option"
                          : "Select Category First"}
                      </option>

                      {options.map((option) => (
                        <option
                          key={option.id}
                          value={option.id}
                        >
                          {option.name}
                        </option>
                      ))}

                    </select>

                  </div>

                </div>

                {/* Minimum Purchase Rule */}
                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        Minimum Purchase Restriction
                      </p>
                      <p className="text-xs text-gray-500">
                        Require customers to buy a minimum quantity of this product.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hasMinOrder}
                      onClick={() => {
                        setHasMinOrder((prev) => {
                          const next = !prev;
                          setFormData((f) => ({
                            ...f,
                            minOrderQty: next
                              ? Math.max(2, Number(f.minOrderQty) || 2)
                              : 1,
                          }));
                          return next;
                        });
                      }}
                      className={`w-12 h-6 rounded-full transition relative shrink-0 ${
                        hasMinOrder ? "bg-[#1C4672]" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                          hasMinOrder ? "translate-x-7" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {hasMinOrder && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Minimum Purchase Quantity (units)
                      </label>
                      <input
                        type="number"
                        min={2}
                        step={1}
                        required={hasMinOrder}
                        value={formData.minOrderQty}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            minOrderQty: e.target.value === "" ? "" : Number(e.target.value),
                          }))
                        }
                        placeholder="e.g. 6"
                        className="w-full h-10 border border-gray-200 bg-white rounded-lg px-3 text-sm outline-none focus:border-[#1C4672]"
                      />
                      <p className="text-[11px] text-gray-500 mt-1">
                        Customers must purchase at least {Number(formData.minOrderQty) || 2} units of this product.
                      </p>
                    </div>
                  )}
                </div>

              </div>

            </section>

            {/* ================= IMAGE ================= */}

            <section>

              <div className="flex items-center gap-2 mb-4">

                <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                  <ImageIcon size={17} />
                </div>

                <div>

                  <h3 className="font-semibold text-gray-900">
                    Product Image
                  </h3>

                  <p className="text-xs text-gray-500">
                    Upload the main product image.
                  </p>

                </div>

              </div>

              <label className="block border-2 border-dashed border-gray-200 rounded-2xl p-5 hover:border-[#1C4672]/40 transition cursor-pointer">

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setSelectedImage(
                        e.target.files[0]
                      );
                    }
                  }}
                />

                <div className="flex flex-col items-center justify-center text-center">

                  {selectedImage && previewUrl ? (

                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-40 h-40 object-cover rounded-xl border"
                    />

                  ) : typeof formData.image === "object" &&
                    formData.image?.publicId ? (

                    <CldImage
                      src={formData.image.publicId}
                      width={160}
                      height={160}
                      alt="Product"
                      className="w-40 h-40 rounded-xl border object-cover"
                    />

                  ) : typeof formData.image === "string" &&
                    formData.image ? (

                    <img
                      src={formData.image}
                      alt="Product"
                      className="w-40 h-40 object-cover rounded-xl border"
                    />

                  ) : (

                    <>

                      <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
                        <ImageIcon
                          size={22}
                          className="text-gray-400"
                        />
                      </div>

                      <p className="font-medium text-gray-700">
                        Click to upload image
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        PNG, JPG or WEBP
                      </p>

                    </>

                  )}

                </div>

              </label>

              {selectedImage && (
                <p className="text-xs text-gray-500 mt-2">
                  Selected: {selectedImage.name}
                </p>
              )}

            </section>

            {/* ================= VARIANTS ================= */}

            <section id="product-variants-section">

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">

                <div className="flex items-center gap-2">

                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                    <Layers size={17} />
                  </div>

                  <div>

                    <h3 className="font-semibold text-gray-900">
                      Product Variants
                    </h3>

                    <p className="text-xs text-gray-500">
                      Manage volume, pricing and stock.
                    </p>

                  </div>

                </div>

                <button
                  type="button"
                  onClick={addVariant}
                  className="flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1C4672] text-white text-sm font-semibold hover:bg-[#16395d] transition"
                >
                  <Plus size={17} />
                  Add Variant
                </button>

              </div>

              <div className="space-y-3">

                {formData.variants.map(
                  (variant, index) => (

                    <div
                      key={variant.variantId || index}
                      className="border border-gray-200 rounded-2xl p-4 bg-gray-50/50"
                    >

                      <div className="flex items-center justify-between mb-3">

                        <span className="text-sm font-semibold text-gray-700">
                          Variant {index + 1}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            removeVariant(index)
                          }
                          disabled={
                            formData.variants.length ===
                            1
                          }
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 disabled:text-gray-300 disabled:hover:bg-transparent transition"
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

                        <div>

                          <label className="block text-xs font-medium text-gray-500 mb-1">
                            Volume
                          </label>

                          <input
                            type="text"
                            placeholder="33cl"
                            value={variant.volume}
                            onChange={(e) =>
                              handleVariantChange(
                                index,
                                "volume",
                                e.target.value
                              )
                            }
                            required
                            className="w-full h-10 border border-gray-200 bg-white rounded-lg px-3 text-sm outline-none focus:border-[#1C4672]"
                          />

                        </div>

                        <div>

                          <label className="block text-xs font-medium text-gray-500 mb-1">
                            Pack Size
                          </label>

                          <input
                            type="number"
                            placeholder="12"
                            value={variant.packSize}
                            onChange={(e) =>
                              handleVariantChange(
                                index,
                                "packSize",
                                e.target.value
                              )
                            }
                            className="w-full h-10 border border-gray-200 bg-white rounded-lg px-3 text-sm outline-none focus:border-[#1C4672]"
                          />

                        </div>

                        <div>

                          <label className="block text-xs font-medium text-gray-500 mb-1">
                            Price (₦)
                          </label>

                          <input
                            type="number"
                            placeholder="3500"
                            value={variant.price}
                            onChange={(e) =>
                              handleVariantChange(
                                index,
                                "price",
                                e.target.value
                              )
                            }
                            required
                            className="w-full h-10 border border-gray-200 bg-white rounded-lg px-3 text-sm outline-none focus:border-[#1C4672]"
                          />

                        </div>

                        <div>

                          <label className="block text-xs font-medium text-gray-500 mb-1">
                            Stock
                          </label>

                          <input
                            type="number"
                            placeholder="20"
                            value={variant.stock}
                            onChange={(e) =>
                              handleVariantChange(
                                index,
                                "stock",
                                e.target.value
                              )
                            }
                            required
                            className="w-full h-10 border border-gray-200 bg-white rounded-lg px-3 text-sm outline-none focus:border-[#1C4672]"
                          />

                        </div>

                      </div>

                    </div>

                  )
                )}

              </div>

            </section>

          </div>

          {/* ================= FOOTER ================= */}

          <div className="sticky bottom-0 bg-white border-t px-5 md:px-7 py-4">

            <div className="flex gap-3">

              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 h-11 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="flex-1 h-11 rounded-xl bg-[#1C4672] text-white font-semibold hover:bg-[#16395d] transition disabled:opacity-50 flex items-center justify-center gap-2"
              >

                <Save size={17} />

                {loading
                  ? "Saving..."
                  : mode === "add"
                  ? "Add Product"
                  : mode === "duplicate"
                  ? "Create Duplicate"
                  : "Update Product"}

              </button>

            </div>

          </div>

        </form>

      </div>

    </div>
  );
};

export default ProductForm;