"use client";

import { useEffect, useState } from "react";
import { CldImage } from "next-cloudinary";
import { toast } from "react-hot-toast";
import { normalizeMinOrderQty, parsePrice } from "@/lib/pricing";
import { useAdminAuth } from "../../context/AdminAuthContext";

const createEmptySlide = () => ({
  id: crypto.randomUUID(),
  price: "",
  adTitle: "",
  adText: "",
  adDiscount: "",
  minOrderQty: 1,
  image: {
    publicId: "",
    url: "",
  },
});

const emptyForm = {
  badge1: "",
  badge2: "",
  heading: "",
  description: "",
  point1: "",
  point2: "",
  point3: "",

  slides: [createEmptySlide()],
};

export default function HeroStoreInfo() {
  const { can } = useAdminAuth();
  const canEdit = can("configuration", "edit");
  const [form, setForm] = useState(emptyForm);
  const [original, setOriginal] = useState(emptyForm);
  const [loading, setLoading] = useState(true);

  // ============================================================
  // LOAD HERO
  // ============================================================

  useEffect(() => {
    loadHero();
  }, []);

  async function loadHero() {
  try {
    const res = await fetch("/api/admin/store-info/settings", {
      cache: "no-store",
    });

    if (res.ok) {
      const payload = await res.json();
      const heroData = payload.data?.hero || {};

      const slides =
        Array.isArray(heroData.slides) &&
        heroData.slides.length > 0
          ? heroData.slides.map((slide) => ({
              id: slide.id || crypto.randomUUID(),

              price: slide.price || "",
              adTitle: slide.adTitle || "",
              adText: slide.adText || "",
              adDiscount: slide.adDiscount || "",
              minOrderQty: normalizeMinOrderQty(slide.minOrderQty, 1),

              image: {
                publicId: slide.image?.publicId || "",
                url: slide.image?.url || "",
              },
            }))
          : [createEmptySlide()];

      const data = {
        badge1: heroData.badge1 || "",
        badge2: heroData.badge2 || "",
        heading: heroData.heading || "",
        description: heroData.description || "",
        point1: heroData.point1 || "",
        point2: heroData.point2 || "",
        point3: heroData.point3 || "",
        slides,
      };

      setForm(data);
      setOriginal(data);
    }
  } catch (error) {
    console.error(error);

    toast.error("Unable to load Hero information.");
  } finally {
    setLoading(false);
  }
}

  // ============================================================
  // HERO CONTENT
  // ============================================================

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // ============================================================
  // SLIDE HANDLERS
  // ============================================================

  function handleSlideChange(index, field, value) {
    setForm((prev) => ({
      ...prev,

      slides: prev.slides.map((slide, i) =>
        i === index
          ? {
              ...slide,
              [field]: value,
            }
          : slide
      ),
    }));
  }

function addSlide() {
  if (form.slides.length >= 4) {
    toast.error(
      "You can only have up to 4 promotional slides."
    );

    return;
  }

  setForm((prev) => ({
    ...prev,
    slides: [
      ...prev.slides,
      createEmptySlide(),
    ],
  }));
}

  function removeSlide(index) {
    if (form.slides.length === 1) {
      toast.error(
        "You must have at least one promotional slide."
      );

      return;
    }

    setForm((prev) => ({
      ...prev,

      slides: prev.slides.filter(
        (_, i) => i !== index
      ),
    }));
  }

  // ============================================================
  // SELECT IMAGE
  // ============================================================

  function handleImageSelect(index, file) {
    if (!file) return;

    const preview = URL.createObjectURL(file);

    setForm((prev) => ({
      ...prev,

      slides: prev.slides.map((slide, i) =>
        i === index
          ? {
              ...slide,

              imageFile: file,
              imagePreview: preview,
            }
          : slide
      ),
    }));

    toast.success(
      `Image selected for Slide ${index + 1}.`
    );
  }

  // ============================================================
  // REMOVE SELECTED IMAGE
  // ============================================================

  function removeSelectedImage(index) {
    setForm((prev) => ({
      ...prev,

      slides: prev.slides.map((slide, i) => {
        if (i !== index) return slide;

        if (slide.imagePreview) {
          URL.revokeObjectURL(slide.imagePreview);
        }

        return {
          ...slide,

          imageFile: null,
          imagePreview: null,

          image: {
            publicId: "",
            url: "",
          },
        };
      }),
    }));
  }

  // ============================================================
  // UPLOAD IMAGE TO CLOUDINARY
  // ============================================================

  async function uploadImageToCloudinary(file) {
    const formData = new FormData();

    formData.append("file", file);

    formData.append(
      "upload_preset",
      "liquido_products"
    );

    // This puts the image inside:
    //
    // Cloudinary
    // └── hero
    //
    formData.append("folder", "hero");

    const response = await fetch(
      "https://api.cloudinary.com/v1_1/ydnwlzcj/image/upload",
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error(
        "Failed to upload image to Cloudinary."
      );
    }

    return await response.json();
  }

  // ============================================================
  // SAVE
  // ============================================================

  async function saveChanges() {
  const toastId = toast.loading("Updating Hero...");

  try {
    const updatedSlides = [];

    for (const slide of form.slides) {
      let image = slide.image || {
        publicId: "",
        url: "",
      };

      // ------------------------------------------
      // Upload ONLY if a new image was selected
      // ------------------------------------------

      if (slide.imageFile) {
        toast.loading("Uploading hero image...", {
          id: toastId,
        });

        const uploaded = await uploadImageToCloudinary(
          slide.imageFile
        );

        image = {
          publicId: uploaded.public_id || "",
          url: uploaded.secure_url || "",
        };
      }

      // ------------------------------------------
      // Save ONLY clean Firestore values
      // ------------------------------------------

      if (String(slide.price || "").trim() && parsePrice(slide.price) === null) {
        throw new Error(
          `Slide "${slide.adTitle || "Promotional Slide"}" has an invalid price "${slide.price}". Use numbers like 2000 or ₦2,000.`
        );
      }

      const minOrderQty = Number(slide.minOrderQty ?? 1);
      if (!Number.isInteger(minOrderQty) || minOrderQty < 1) {
        throw new Error(
          `Minimum purchase quantity for "${slide.adTitle || "Promotional Slide"}" must be a whole number of at least 1.`
        );
      }

      updatedSlides.push({
        id: slide.id || crypto.randomUUID(),

        price: slide.price || "",
        adTitle: slide.adTitle || "",
        adText: slide.adText || "",
        adDiscount: slide.adDiscount || "",
        minOrderQty,

        image: {
          publicId: image?.publicId || "",
          url: image?.url || "",
        },
      });
    }

    // ------------------------------------------
    // Final Hero object
    // ------------------------------------------

    const updatedHero = {
      badge1: form.badge1 || "",
      badge2: form.badge2 || "",
      heading: form.heading || "",
      description: form.description || "",
      point1: form.point1 || "",
      point2: form.point2 || "",
      point3: form.point3 || "",
      slides: updatedSlides,
    };

    // ------------------------------------------
    // Update PostgreSQL directly
    // ------------------------------------------

    const saveRes = await fetch("/api/admin/store-info/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hero: updatedHero,
      }),
    });

    if (!saveRes.ok) {
      const errPayload = await saveRes.json().catch(() => ({}));
      throw new Error(errPayload.error || "Failed to update Hero information.");
    }

    // ------------------------------------------
    // Clean up preview URLs
    // ------------------------------------------

    form.slides.forEach((slide) => {
      if (slide.imagePreview) {
        URL.revokeObjectURL(slide.imagePreview);
      }
    });

    // ------------------------------------------
    // Update local state
    // ------------------------------------------

    setForm(updatedHero);
    setOriginal(updatedHero);

    // ------------------------------------------
    // SUCCESS
    // ------------------------------------------

    toast.success(
      "Hero section updated successfully!",
      {
        id: toastId,
      }
    );

  } catch (error) {
    console.error("Failed to update Hero:", error);

    toast.error(
      error?.message || "Failed to update Hero information.",
      {
        id: toastId,
      }
    );
  }
}

  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {
    return (
      <div className="py-8 text-center">
        Loading Hero information...
      </div>
    );
  }

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className="space-y-8">

      {/* =====================================================
          HERO CONTENT
      ====================================================== */}

      <section className="rounded-2xl border bg-white p-6 shadow-sm">

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-[#1C4672]">
            Hero Content
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            This information is displayed on the
            left side of the Hero section.
          </p>
        </div>

        <div className="space-y-6">

          {/* Badges */}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

            <div>
              <label className="mb-2 block font-medium">
                Badge 1
              </label>

              <input
                name="badge1"
                value={form.badge1}
                onChange={handleChange}
                placeholder="Enter badge text"
                className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Badge 2
              </label>

              <input
                name="badge2"
                value={form.badge2}
                onChange={handleChange}
                placeholder="Enter badge text"
                className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
              />
            </div>

          </div>

          {/* Main Heading */}

          <div>
            <label className="mb-2 block font-medium">
              Main Heading
            </label>

            <input
              name="heading"
              value={form.heading}
              onChange={handleChange}
              placeholder="Enter the main Hero heading"
              className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
            />
          </div>

          {/* Description */}

          <div>
            <label className="mb-2 block font-medium">
              Description
            </label>

            <textarea
              rows={3}
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter the Hero description"
              className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
            />
          </div>

          {/* Key Points */}

          <div>

            <h3 className="mb-3 font-medium">
              Key Points
            </h3>

            <div className="space-y-3">

              <input
                name="point1"
                value={form.point1}
                onChange={handleChange}
                placeholder="Point 1"
                className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
              />

              <input
                name="point2"
                value={form.point2}
                onChange={handleChange}
                placeholder="Point 2"
                className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
              />

              <input
                name="point3"
                value={form.point3}
                onChange={handleChange}
                placeholder="Point 3"
                className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
              />

            </div>

          </div>

        </div>

      </section>

      {/* =====================================================
          PROMOTIONAL SLIDES
      ====================================================== */}

      <section className="rounded-2xl border bg-white p-6 shadow-sm">

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h2 className="text-xl font-semibold text-[#1C4672]">
              Promotional Slides
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              These slides appear on the right side
              of the Hero section. You can add up
              to 4 slides.
            </p>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={addSlide}
              disabled={form.slides.length >= 4}
              className="rounded-xl bg-[#1C4672] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#4C86C4] disabled:cursor-not-allowed disabled:opacity-50"
            >
              + Add Slide
            </button>
          )}

        </div>

        {/* Slides */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {form.slides.map(
            (slide, index) => (

              <div
                key={slide.id}
                className="rounded-2xl border bg-gray-50 p-5"
              >

                {/* Slide Header */}

                <div className="mb-5 flex items-center justify-between">

                  <div>
                    <h3 className="text-lg font-semibold text-[#1C4672]">
                      Slide {index + 1}
                    </h3>

                    <p className="text-xs text-gray-500">
                      Promotional content
                    </p>
                  </div>

                  {form.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        removeSlide(index)
                      }
                      className="rounded-lg px-3 py-2 text-sm text-red-600 transition hover:bg-red-50"
                    >
                      Remove
                    </button>
                  )}

                </div>

                <div className="space-y-5">

                  {/* Price */}

                  <div>
                    <label className="mb-2 block font-medium">
                      Price
                    </label>

                    <input
                      value={slide.price}
                      onChange={(e) =>
                        handleSlideChange(
                          index,
                          "price",
                          e.target.value
                        )
                      }
                      placeholder="e.g. ₦50,000"
                      className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Authoritative price shown on the homepage advert and used in cart &amp; checkout.
                    </p>
                  </div>

                  {/* Minimum Purchase Qty */}

                  <div>
                    <label className="mb-2 block font-medium">
                      Minimum Purchase Quantity
                    </label>

                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={slide.minOrderQty ?? 1}
                      onChange={(e) =>
                        handleSlideChange(
                          index,
                          "minOrderQty",
                          e.target.value === "" ? "" : Number(e.target.value)
                        )
                      }
                      placeholder="1"
                      className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Set to 1 for no restriction, or higher (e.g. 6) to enforce a minimum order.
                    </p>
                  </div>

                  {/* Advertisement Title */}

                  <div>
                    <label className="mb-2 block font-medium">
                      Advertisement Title
                    </label>

                    <input
                      value={slide.adTitle}
                      onChange={(e) =>
                        handleSlideChange(
                          index,
                          "adTitle",
                          e.target.value
                        )
                      }
                      placeholder="Enter advertisement title"
                      className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
                    />
                  </div>

                  {/* Advertisement Text */}

                  <div>
                    <label className="mb-2 block font-medium">
                      Advertisement Text
                    </label>

                    <textarea
                      rows={3}
                      value={slide.adText}
                      onChange={(e) =>
                        handleSlideChange(
                          index,
                          "adText",
                          e.target.value
                        )
                      }
                      placeholder="Enter advertisement text"
                      className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
                    />
                  </div>

                  {/* Discount */}

                  <div>
                    <label className="mb-2 block font-medium">
                      Discount
                    </label>

                    <input
                      value={slide.adDiscount}
                      onChange={(e) =>
                        handleSlideChange(
                          index,
                          "adDiscount",
                          e.target.value
                        )
                      }
                      placeholder="e.g. 20% OFF"
                      className="w-full rounded-xl border p-3 outline-none focus:border-[#1C4672]"
                    />
                  </div>

                  {/* Image */}

                  <div className="space-y-4">

                    <label className="block font-medium">
                      Slide Image
                    </label>

                    {/* Image Preview */}

                    <div className="overflow-hidden rounded-xl border bg-white">

                      {slide.imagePreview ? (

                        <img
                          src={slide.imagePreview}
                          alt={`Promotional Slide ${index + 1}`}
                          className="h-56 w-full object-contain"
                        />

                      ) : slide.image?.url ? (

                        <CldImage
                          src={
                            slide.image.publicId
                          }
                          alt={`Promotional Slide ${index + 1}`}
                          width={600}
                          height={400}
                          className="h-56 w-full object-contain"
                        />

                      ) : (

                        <div className="flex h-56 items-center justify-center text-sm text-gray-400">
                          No Image Selected
                        </div>

                      )}

                    </div>

                    {/* Select Image */}

                    <div className="flex gap-3">

                      <label className="inline-flex cursor-pointer rounded-xl border px-5 py-3 transition hover:bg-gray-100">

                        {slide.imagePreview ||
                        slide.image?.publicId
                          ? "Change Image"
                          : "Select Image"}

                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {

                            const file =
                              e.target.files?.[0];

                            if (!file) return;

                            handleImageSelect(
                              index,
                              file
                            );

                            e.target.value = "";
                          }}
                        />

                      </label>

                      {/* Remove New Image */}

                      {slide.imagePreview && (
                        <button
                          type="button"
                          onClick={() =>
                            removeSelectedImage(
                              index
                            )
                          }
                          className="rounded-xl border border-red-200 px-4 py-3 text-red-600 transition hover:bg-red-50"
                        >
                          Remove
                        </button>
                      )}

                    </div>

                    {/* Upload explanation */}

                    {slide.imagePreview && (
                      <p className="text-xs text-amber-600">
                        Image selected but not uploaded.
                        It will only be uploaded to
                        Cloudinary when you click
                        &quot;Update Hero Section&quot;.
                      </p>
                    )}

                  </div>

                </div>

              </div>
            )
          )}

        </div>

        {/* Slide Count */}

        <div className="mt-5 text-sm text-gray-500">
          {form.slides.length} of 4 promotional slides
        </div>

      </section>

      {/* =====================================================
          SAVE BUTTON
      ====================================================== */}

      {canEdit && (
        <div className="flex justify-end">

          <button
            type="button"
            onClick={saveChanges}
            className="rounded-xl bg-[#1C4672] px-6 py-3 font-medium text-white transition hover:bg-blue-700"
          >
            Update Hero Section
          </button>

        </div>
      )}

    </div>
  );
}