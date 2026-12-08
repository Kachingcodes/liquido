"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Upload,
  Trash2,
  Save,
  Image as ImageIcon,
  ChevronDown,
  Droplets,
  Truck,
  ShieldCheck,
  Sparkles,
  Package,
  Heart,
  Star,
  Clock,
  MapPin,
  Users,
  CheckCircle,
  ShoppingBag,
  Home,
  Zap,
  Box,
  Store,
  Award,
  Leaf,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAdminAuth } from "../../context/AdminAuthContext";

/* ============================================================
   CLOUDINARY CONFIG
============================================================ */

const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

/* ============================================================
   AVAILABLE ICONS
============================================================ */

const ICON_OPTIONS = {
  Droplets,
  Truck,
  ShieldCheck,
  Sparkles,
  Package,
  Heart,
  Star,
  Clock,
  MapPin,
  Users,
  CheckCircle,
  ShoppingBag,
  Home,
  Zap,
  Box,
  Store,
  Award,
  Leaf,
};

/* ============================================================
   DEFAULT DATA
============================================================ */

const DEFAULT_DATA = {
  about_hero: {
    title: "About Us",

    image: null,

    paragraphOne:
      "At Liquido, we deliver everyday essentials from drinking water and beverages to liquid soaps, wines and perfumes. We bring the products you need together and make getting them easier.",

    paragraphTwo:
      "Our mission is simple: to bring hydration, hygiene, household necessities and lifestyle products right to your doorstep. Whether you're ordering a single pack or making a bulk request, we focus on convenience, competitive prices and consistent quality.",

    paragraphThree:
      "With Liquido, you're choosing convenience, reliability and care. We serve homes, offices and businesses with products designed to fit everyday needs.",
  },

  about_value1: {
    icon: "Droplets",
    title: "Everything Liquid",
    description:
      "From drinking water and beverages to perfumes, soaps and more, we bring liquid essentials together in one place.",
  },

  about_value2: {
    icon: "Truck",
    title: "Delivered With Ease",
    description:
      "We take the stress out of getting what you need by bringing your order directly to your doorstep.",
  },

  about_value3: {
    icon: "ShieldCheck",
    title: "Quality You Can Trust",
    description:
      "We work with trusted suppliers to provide products that meet our standards for quality and reliability.",
  },

  about_promise_label: "Our Promise",

  about_promise_title:
    "Everything Liquid, Delivered with Ease.",

  about_promise_icon: "Sparkles",
};

/* ============================================================
   COMPONENT
============================================================ */

const AboutHeroInfo = () => {
  const { can } = useAdminAuth();
  const canEdit = can("configuration", "edit");
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState(DEFAULT_DATA);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  /* ============================================================
     FETCH EXISTING DATA
  ============================================================ */

  useEffect(() => {
    const fetchAboutInfo = async () => {
      try {
        const res = await fetch("/api/admin/store-info/about_info", {
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Failed to load About information");
        }

        const payload = await res.json();
        const data = payload.data || {};

        setFormData({
          about_hero: {
            ...DEFAULT_DATA.about_hero,
            ...(data.about_hero || {}),
          },

          about_value1: {
            ...DEFAULT_DATA.about_value1,
            ...(data.about_value1 || {}),
          },

          about_value2: {
            ...DEFAULT_DATA.about_value2,
            ...(data.about_value2 || {}),
          },

          about_value3: {
            ...DEFAULT_DATA.about_value3,
            ...(data.about_value3 || {}),
          },

          about_promise_label:
            data.about_promise_label ||
            DEFAULT_DATA.about_promise_label,

          about_promise_title:
            data.about_promise_title ||
            DEFAULT_DATA.about_promise_title,

          about_promise_icon:
            data.about_promise_icon ||
            DEFAULT_DATA.about_promise_icon,
        });
      } catch (error) {
        console.error("Error loading About information:", error);

        toast.error("Failed to load About information.");
      } finally {
        setLoading(false);
      }
    };

    fetchAboutInfo();
  }, []);

  /* ============================================================
     CLEANUP PREVIEW URL
  ============================================================ */

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  /* ============================================================
     HANDLE TEXT CHANGE
  ============================================================ */

  const handleChange = (section, field, value) => {
    setFormData((prev) => ({
      ...prev,

      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  /* ============================================================
     HANDLE TOP-LEVEL CHANGE
  ============================================================ */

  const handleTopLevelChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  /* ============================================================
     HANDLE IMAGE SELECT
  ============================================================ */

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    /* Validate file type */

    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Please select a JPG, PNG or WEBP image.");
      return;
    }

    /* Validate file size */

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be smaller than 10MB.");
      return;
    }

    /* Remove old preview */

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    /* Create local preview */

    const localUrl = URL.createObjectURL(file);

    setSelectedFile(file);
    setPreviewUrl(localUrl);
  };

  /* ============================================================
     REMOVE SELECTED IMAGE
  ============================================================ */

  const removeSelectedImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(null);
    setPreviewUrl("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  /* ============================================================
     UPLOAD IMAGE TO CLOUDINARY
  ============================================================ */

  const uploadImageToCloudinary = async (file) => {
    if (!CLOUDINARY_CLOUD_NAME) {
      throw new Error(
        "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is missing."
      );
    }

    if (!CLOUDINARY_UPLOAD_PRESET) {
      throw new Error(
        "NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET is missing."
      );
    }

    const uploadData = new FormData();

    uploadData.append("file", file);
    uploadData.append(
      "upload_preset",
      CLOUDINARY_UPLOAD_PRESET
    );
    uploadData.append("folder", "liquido_page");

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: uploadData,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Cloudinary error:", result);

      throw new Error(
        result?.error?.message ||
          "Failed to upload image to Cloudinary."
      );
    }

    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
    };
  };

  /* ============================================================
     SAVE EVERYTHING
  ============================================================ */

  const handleSave = async () => {
    /* Basic validation */

    if (!formData.about_hero.title.trim()) {
      toast.error("Please enter an About Us title.");
      return;
    }

    if (!formData.about_hero.paragraphOne.trim()) {
      toast.error("Please enter the first About paragraph.");
      return;
    }

    if (!formData.about_hero.paragraphTwo.trim()) {
      toast.error("Please enter the second About paragraph.");
      return;
    }

    if (!formData.about_hero.paragraphThree.trim()) {
      toast.error("Please enter the third About paragraph.");
      return;
    }

    setSaving(true);

    try {
      let finalImage = formData.about_hero.image;

      /* ========================================================
         UPLOAD NEW IMAGE ONLY WHEN SAVE IS CLICKED
      ======================================================== */

      if (selectedFile) {
        toast.loading("Uploading About image...", {
          id: "about-image-upload",
        });

        finalImage = await uploadImageToCloudinary(
          selectedFile
        );

        toast.dismiss("about-image-upload");
      }

      /* ========================================================
         PREPARE DATA
      ======================================================== */

      const dataToSave = {
        about_hero: {
          ...formData.about_hero,
          image: finalImage || null,
        },

        about_value1: {
          ...formData.about_value1,
        },

        about_value2: {
          ...formData.about_value2,
        },

        about_value3: {
          ...formData.about_value3,
        },

        about_promise_label:
          formData.about_promise_label,

        about_promise_title:
          formData.about_promise_title,

        about_promise_icon:
          formData.about_promise_icon,
      };

      /* ========================================================
         SAVE TO POSTGRESQL
      ======================================================== */

      const saveRes = await fetch("/api/admin/store-info/about_info", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataToSave),
      });

      if (!saveRes.ok) {
        const errPayload = await saveRes.json().catch(() => ({}));
        throw new Error(errPayload.error || "Failed to save About section.");
      }

      /* ========================================================
         UPDATE LOCAL STATE
      ======================================================== */

      setFormData((prev) => ({
        ...prev,

        about_hero: {
          ...prev.about_hero,
          image: finalImage,
        },
      }));

      removeSelectedImage();

      toast.success("About section saved successfully.");
    } catch (error) {
      console.error("Error saving About section:", error);

      toast.dismiss("about-image-upload");

      toast.error(
        error?.message ||
          "Failed to save About section."
      );
    } finally {
      setSaving(false);
    }
  };

  /* ============================================================
     ICON SELECTOR
  ============================================================ */

  const IconSelector = ({
    value,
    onChange,
    label = "Icon",
  }) => {
    const SelectedIcon =
      ICON_OPTIONS[value] || Sparkles;

    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>

        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[#8FC0F4]/20 text-[#1C4672] flex items-center justify-center pointer-events-none">
            <SelectedIcon size={18} />
          </div>

          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 text-gray-800 pl-14 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
          >
            {Object.keys(ICON_OPTIONS).map(
              (iconName) => {
                const Icon = ICON_OPTIONS[iconName];

                return (
                  <option
                    key={iconName}
                    value={iconName}
                  >
                    {iconName}
                  </option>
                );
              }
            )}
          </select>

          <ChevronDown
            size={18}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
        </div>
      </div>
    );
  };

  /* ============================================================
     VALUE CARD
  ============================================================ */

  const ValueEditor = ({
    number,
    section,
  }) => {
    return (
      <div className="border border-gray-200 rounded-2xl p-5 md:p-6 bg-white">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-lg bg-[#1C4672] text-white flex items-center justify-center text-sm font-bold">
            {number}
          </div>

          <div>
            <h3 className="font-semibold text-[#1C4672]">
              Value {number}
            </h3>

            <p className="text-xs text-gray-400">
              Content displayed in the values section
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <IconSelector
            value={formData[section].icon}
            onChange={(value) =>
              handleChange(
                section,
                "icon",
                value
              )
            }
            label="Choose Icon"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Title
            </label>

            <input
              type="text"
              value={formData[section].title}
              onChange={(e) =>
                handleChange(
                  section,
                  "title",
                  e.target.value
                )
              }
              placeholder="e.g. Everything Liquid"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
            />
          </div>
        </div>

        <div className="mt-5">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>

          <textarea
            value={formData[section].description}
            onChange={(e) =>
              handleChange(
                section,
                "description",
                e.target.value
              )
            }
            rows={4}
            placeholder="Describe this value..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
          />
        </div>
      </div>
    );
  };

  /* ============================================================
     LOADING STATE
  ============================================================ */

  if (loading) {
    return (
      <div className="w-full bg-white rounded-2xl border border-gray-200 p-6 md:p-8 animate-pulse">
        <div className="h-8 w-48 bg-gray-200 rounded mb-8" />

        <div className="h-72 bg-gray-200 rounded-2xl mb-6" />

        <div className="space-y-4">
          <div className="h-20 bg-gray-200 rounded-xl" />
          <div className="h-20 bg-gray-200 rounded-xl" />
          <div className="h-20 bg-gray-200 rounded-xl" />
        </div>
      </div>
    );
  }

  /* ============================================================
     IMAGE TO DISPLAY
  ============================================================ */

  const displayedImage =
    previewUrl ||
    formData.about_hero.image?.secureUrl ||
    "";

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200">

      {/* ========================================================
          PAGE HEADER
      ======================================================== */}

      <div className="p-6 md:p-8 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#8FC0F4]/20 text-[#1C4672] flex items-center justify-center">
            <ImageIcon size={21} />
          </div>

          <div>
            <h2 className="text-xl md:text-2xl font-semibold text-[#1C4672]">
              About Us
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Manage the content displayed in your About section.
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 md:p-8 space-y-10">

        {/* ======================================================
            ABOUT HERO
        ====================================================== */}

        <section>
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-[#1C4672]">
              About Hero
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              Manage the main image and introductory About Us
              content.
            </p>
          </div>

          <div className="space-y-6">

            {/* Title */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Title
              </label>

              <input
                type="text"
                value={formData.about_hero.title}
                onChange={(e) =>
                  handleChange(
                    "about_hero",
                    "title",
                    e.target.value
                  )
                }
                placeholder="About Us"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
              />
            </div>

            {/* Image */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hero Image
              </label>

              {displayedImage ? (
                <div className="relative w-full h-[280px] md:h-[400px] rounded-2xl overflow-hidden bg-gray-100 border border-gray-200">

                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="New About Hero preview"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={
                        formData.about_hero.image
                          ?.secureUrl
                      }
                      alt="About Hero"
                      className="w-full h-full object-contain"
                    />
                  )}

                  {selectedFile && (
                    <button
                      type="button"
                      onClick={
                        removeSelectedImage
                      }
                      className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-white shadow-md text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition"
                      title="Remove new image"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  className="w-full h-[280px] md:h-[400px] rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 hover:bg-[#F5F9FD] hover:border-[#4C86C4] flex flex-col items-center justify-center gap-3 text-gray-500 hover:text-[#1C4672] transition"
                >
                  <div className="w-14 h-14 rounded-full bg-[#8FC0F4]/20 flex items-center justify-center">
                    <Upload size={24} />
                  </div>

                  <div>
                    <p className="font-semibold text-sm">
                      Upload Hero Image
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      JPG, PNG or WEBP • Maximum 10MB
                    </p>
                  </div>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleImageSelect}
                className="hidden"
              />

              {displayedImage && (
                <button
                  type="button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  className="mt-3 flex items-center gap-2 text-sm font-medium text-[#1C4672] hover:text-[#4C86C4] transition"
                >
                  <RefreshCw size={16} />
                  Change Image
                </button>
              )}
            </div>

            {/* Paragraph One */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                About Paragraph 1
              </label>

              <textarea
                value={
                  formData.about_hero.paragraphOne
                }
                onChange={(e) =>
                  handleChange(
                    "about_hero",
                    "paragraphOne",
                    e.target.value
                  )
                }
                rows={5}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
              />
            </div>

            {/* Paragraph Two */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                About Paragraph 2
              </label>

              <textarea
                value={
                  formData.about_hero.paragraphTwo
                }
                onChange={(e) =>
                  handleChange(
                    "about_hero",
                    "paragraphTwo",
                    e.target.value
                  )
                }
                rows={5}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
              />
            </div>

            {/* Paragraph Three */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                About Paragraph 3
              </label>

              <textarea
                value={
                  formData.about_hero.paragraphThree
                }
                onChange={(e) =>
                  handleChange(
                    "about_hero",
                    "paragraphThree",
                    e.target.value
                  )
                }
                rows={5}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
              />
            </div>
          </div>
        </section>

        {/* ======================================================
            VALUES
        ====================================================== */}

        <section>
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-[#1C4672]">
              About Values
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              Manage the three value cards displayed below
              your About Us content.
            </p>
          </div>

          <div className="space-y-5">

            <ValueEditor
              number="01"
              section="about_value1"
            />

            <ValueEditor
              number="02"
              section="about_value2"
            />

            <ValueEditor
              number="03"
              section="about_value3"
            />

          </div>
        </section>

        {/* ======================================================
            PROMISE
        ====================================================== */}

        <section>
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-[#1C4672]">
              About Promise
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              Manage the promise statement shown at the bottom
              of the About section.
            </p>
          </div>

          <div className="border border-gray-200 rounded-2xl p-5 md:p-6 bg-white space-y-5">

            {/* Label */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Promise Label
              </label>

              <input
                type="text"
                value={
                  formData.about_promise_label
                }
                onChange={(e) =>
                  handleTopLevelChange(
                    "about_promise_label",
                    e.target.value
                  )
                }
                placeholder="Our Promise"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
              />
            </div>

            {/* Title */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Promise Title
              </label>

              <textarea
                value={
                  formData.about_promise_title
                }
                onChange={(e) =>
                  handleTopLevelChange(
                    "about_promise_title",
                    e.target.value
                  )
                }
                rows={3}
                placeholder="Everything Liquid, Delivered with Ease."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-[#4C86C4]/20 focus:border-[#4C86C4] transition"
              />
            </div>

            {/* Icon */}

            <IconSelector
              value={
                formData.about_promise_icon
              }
              onChange={(value) =>
                handleTopLevelChange(
                  "about_promise_icon",
                  value
                )
              }
              label="Promise Icon"
            />

          </div>
        </section>

      </div>

      {/* ========================================================
          SAVE BAR
      ======================================================== */}

      {canEdit && (
        <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t border-gray-200 px-6 md:px-8 py-4 rounded-b-2xl flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#1C4672] text-white font-semibold hover:bg-[#4C86C4] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={18} />

            {saving
              ? "Saving About Section..."
              : "Save About Section"}
          </button>
        </div>
      )}
    </div>
  );
};

export default AboutHeroInfo;
