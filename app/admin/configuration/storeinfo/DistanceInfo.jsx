"use client";

import React, { useEffect, useState } from "react";
import { useAdminAuth } from "../../context/AdminAuthContext";

const DistanceInfo = () => {
  const { can } = useAdminAuth();
  const canEdit = can("configuration", "edit");
  const [description, setDescription] = useState("");

  // Existing Cloudinary images
  const [existingImages, setExistingImages] = useState({
    image1: null,
    image2: null,
  });

  // Newly selected local files
  const [selectedImages, setSelectedImages] = useState({
    image1: null,
    image2: null,
  });

  // Preview URLs
  const [previews, setPreviews] = useState({
    image1: null,
    image2: null,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  // ==========================================
  // FETCH EXISTING INFORMATION
  // ==========================================

  useEffect(() => {
    const fetchDistanceInfo = async () => {
      try {
        const res = await fetch("/api/admin/store-info/home_info", {
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Failed to fetch Distance information");
        }

        const payload = await res.json();
        const data = payload.data || {};
        const distanceInfo = data.distance_info || {};

        setDescription(distanceInfo.description || "");

        setExistingImages({
          image1: distanceInfo.image1 || null,
          image2: distanceInfo.image2 || null,
        });

        setPreviews({
          image1: distanceInfo.image1?.secureUrl || null,
          image2: distanceInfo.image2?.secureUrl || null,
        });
      } catch (error) {
        console.error(
          "Error fetching Distance information:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDistanceInfo();
  }, []);

  // ==========================================
  // SELECT IMAGE
  // ==========================================

  const handleImageSelect = (event, imageKey) => {
    const file = event.target.files?.[0];

    if (!file) return;

    // Create local preview only.
    const previewUrl = URL.createObjectURL(file);

    setSelectedImages((prev) => ({
      ...prev,
      [imageKey]: file,
    }));

    setPreviews((prev) => ({
      ...prev,
      [imageKey]: previewUrl,
    }));
  };

  // ==========================================
  // REMOVE IMAGE
  // ==========================================

  const removeImage = (imageKey) => {
    setSelectedImages((prev) => ({
      ...prev,
      [imageKey]: null,
    }));

    setExistingImages((prev) => ({
      ...prev,
      [imageKey]: null,
    }));

    setPreviews((prev) => ({
      ...prev,
      [imageKey]: null,
    }));
  };

  // ==========================================
  // UPLOAD TO CLOUDINARY
  // ONLY CALLED WHEN SAVE IS CLICKED
  // ==========================================

  const uploadToCloudinary = async (file) => {
    const formData = new FormData();

    formData.append("file", file);

    formData.append(
      "upload_preset",
      process.env
        .NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
    );

    formData.append(
      "folder",
      "liquido_page"
    );

    const cloudName =
      process.env
        .NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error(
        "Cloudinary upload failed"
      );
    }

    const data = await response.json();

    return {
      publicId: data.public_id,
      secureUrl: data.secure_url,
      originalFilename:
        data.original_filename || "",
    };
  };

  // ==========================================
  // SAVE
  // ==========================================

  const handleSave = async () => {
    try {
      setSaving(true);

      let image1 = existingImages.image1;
      let image2 = existingImages.image2;

      // ----------------------------------------
      // Upload IMAGE 1 only if a new file exists
      // ----------------------------------------

      if (selectedImages.image1) {
        image1 = await uploadToCloudinary(
          selectedImages.image1
        );
      }

      // ----------------------------------------
      // Upload IMAGE 2 only if a new file exists
      // ----------------------------------------

      if (selectedImages.image2) {
        image2 = await uploadToCloudinary(
          selectedImages.image2
        );
      }

      // ----------------------------------------
      // Save to PostgreSQL
      // ----------------------------------------

      const saveRes = await fetch("/api/admin/store-info/home_info", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          distance_info: {
            description: description.trim(),
            image1: image1 || null,
            image2: image2 || null,
          },
        }),
      });

      if (!saveRes.ok) {
        const errPayload = await saveRes.json().catch(() => ({}));
        throw new Error(errPayload.error || "Failed to save Distance information.");
      }

      // ----------------------------------------
      // Update existing images after save
      // ----------------------------------------

      setExistingImages({
        image1,
        image2,
      });

      setSelectedImages({
        image1: null,
        image2: null,
      });

      setPreviews({
        image1: image1?.secureUrl || null,
        image2: image2?.secureUrl || null,
      });

        setMessage(
        "Distance information saved successfully!"
        );

        setTimeout(() => {
        setMessage("");
        }, 3000);

    } catch (error) {
      console.error(
        "Error saving Distance information:",
        error
      );

        setMessage(
        "Failed to save Distance information."
        );

        setTimeout(() => {
        setMessage("");
        }, 3000);
        
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-gray-500">
        Loading...
      </div>
    );
  }

  const ImageInput = ({
    imageKey,
    label,
  }) => {
    const preview = previews[imageKey];

    return (
      <div>
        <label className="
          block
          text-sm
          font-semibold
          text-gray-700
          mb-2
        ">
          {label}
        </label>

        <div className="
          border
          border-dashed
          border-gray-300
          rounded-xl
          p-4
        ">

          {preview ? (
            <div className="space-y-3">

              <div className="
                relative
                w-full
                h-48
                rounded-lg
                overflow-hidden
                bg-gray-100
              ">
                <img
                  src={preview}
                  alt={label}
                  className="
                    w-full
                    h-full
                    object-contain
                  "
                />
              </div>

              <div className="
                flex
                items-center
                justify-between
              ">

                <label className="
                  cursor-pointer
                  text-sm
                  text-[#4C86C4]
                  hover:text-[#1C4672]
                  font-medium
                ">
                  Change Image

                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageSelect(
                        e,
                        imageKey
                      )
                    }
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    removeImage(imageKey)
                  }
                  className="
                    text-sm
                    text-red-500
                    hover:text-red-700
                  "
                >
                  Remove
                </button>

              </div>

            </div>
          ) : (
            <label className="
              w-full
              h-48
              flex
              items-center
              justify-center
              border
              border-gray-200
              rounded-lg
              bg-gray-50
              hover:bg-gray-100
              text-gray-500
              text-sm
              cursor-pointer
            ">

              Select {label}

              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleImageSelect(
                    e,
                    imageKey
                  )
                }
              />

            </label>
          )}

        </div>
      </div>
    );
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="space-y-6">

      {/* ========================================
          DESCRIPTION
      ======================================== */}

      <div>

        <label className="
          block
          text-sm
          font-semibold
          text-gray-700
          mb-2
        ">
          Distance Information
        </label>

        <textarea
          rows={3}
          value={description}
          onChange={(e) =>
            setDescription(e.target.value)
          }
          placeholder="No Distance Too Far..."
          className="
            w-full
            border
            border-gray-300
            rounded-lg
            px-4
            py-3
            text-sm
            text-gray-800
            outline-none
            focus:ring-2
            focus:ring-[#4C86C4]
            resize-none
          "
        />

      </div>


      {/* ========================================
          IMAGES
      ======================================== */}

      <div className="
        grid
        grid-cols-1
        md:grid-cols-2
        gap-6
      ">

        <ImageInput
          imageKey="image1"
          label="Image 1"
        />

        <ImageInput
          imageKey="image2"
          label="Image 2"
        />

      </div>


      {/* ========================================
          SAVE
      ======================================== */}

      {canEdit && (
        <div className="flex justify-end">

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="
              px-6
              py-3
              rounded-lg
              bg-[#4C86C4]
              hover:bg-[#1C4672]
              text-white
              font-semibold
              transition
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            {saving
              ? "Saving..."
              : "Save Distance Information"}
          </button>

        </div>
      )}

    </div>
  );
};

export default DistanceInfo;