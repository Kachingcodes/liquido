"use client";

import { useEffect, useRef, useState } from "react";
import { X, ImagePlus, Loader2, Upload, Trash2 } from "lucide-react";
import { useAdminAuth } from "../../context/AdminAuthContext";

const CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

const UPLOAD_PRESET = "liquido_trusted";

export default function TrustedAdvert() {
  const { can, canAny } = useAdminAuth();
  const canCreate = canAny([
    ["trusted_adverts", "create"],
    ["configuration", "create"],
  ]);
  const canDelete = can("trusted_adverts", "delete");
  const [existingImages, setExistingImages] = useState([]);
  const [selectedImages, setSelectedImages] = useState([]);

  const [loadingImages, setLoadingImages] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteImage, setConfirmDeleteImage] = useState(null);
  const [message, setMessage] = useState("");

  const fileInputRef = useRef(null);

  // --------------------------------------------------
  // GET EXISTING TRUSTED IMAGES
  // --------------------------------------------------

  const fetchExistingImages = async () => {
    try {
      setLoadingImages(true);

      const res = await fetch("/api/admin/adverts/trusted", {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Failed to load trusted advert images");
      }

      const data = await res.json();
      setExistingImages(Array.isArray(data.images) ? data.images : []);
    } catch (error) {
      console.error(
        "Error fetching trusted advert images:",
        error
      );

      setMessage(
        "Unable to load existing trusted advert images."
      );
    } finally {
      setLoadingImages(false);
    }
  };

  useEffect(() => {
    fetchExistingImages();
  }, []);

  // --------------------------------------------------
  // SELECT NEW IMAGES
  // --------------------------------------------------

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);

    const imageFiles = files.filter((file) =>
      file.type.startsWith("image/")
    );

    if (imageFiles.length === 0) return;

    const newImages = imageFiles.map((file) => {
      const previewUrl = URL.createObjectURL(file);

      return {
        id: `${file.name}-${file.lastModified}-${Math.random()}`,
        file,
        previewUrl,
      };
    });

    setSelectedImages((prev) => [...prev, ...newImages]);

    // Allows selecting the same file again later
    e.target.value = "";
  };

  // --------------------------------------------------
  // REMOVE NEW IMAGE
  // --------------------------------------------------

  const removeImage = (id) => {
    setSelectedImages((prev) => {
      const imageToRemove = prev.find(
        (image) => image.id === id
      );

      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.previewUrl);
      }

      return prev.filter((image) => image.id !== id);
    });
  };

  // --------------------------------------------------
  // UPLOAD TO CLOUDINARY
  // --------------------------------------------------

  const uploadToCloudinary = async (file) => {
    if (!CLOUD_NAME) {
      throw new Error(
        "Cloudinary cloud name is not configured."
      );
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append(
      "upload_preset",
      UPLOAD_PRESET
    );

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data?.error?.message ||
          "Cloudinary upload failed."
      );
    }

    return data;
  };

  // --------------------------------------------------
  // SAVE NEW IMAGES
  // --------------------------------------------------

  const handleSave = async () => {
    if (selectedImages.length === 0) {
      setMessage("Please select at least one image.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      for (const image of selectedImages) {
        // Upload to Cloudinary
        const uploadedImage =
          await uploadToCloudinary(image.file);

        // Save to PostgreSQL
        const saveRes = await fetch("/api/admin/adverts/trusted", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            publicId: uploadedImage.public_id,
            secureUrl: uploadedImage.secure_url,
            originalFilename: image.file.name,
          }),
        });

        if (!saveRes.ok) {
          const errPayload = await saveRes.json().catch(() => ({}));
          throw new Error(errPayload.error || "Failed to save trusted image.");
        }
      }

      // Clean up local previews
      selectedImages.forEach((image) => {
        URL.revokeObjectURL(image.previewUrl);
      });

      setSelectedImages([]);

      // Refresh existing images
      await fetchExistingImages();

      setMessage(
        "Trusted advert images saved successfully."
      );
    } catch (error) {
      console.error(
        "Error saving trusted advert:",
        error
      );

      setMessage(
        error.message ||
          "Something went wrong while saving the images."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // DELETE EXISTING IMAGE
  // --------------------------------------------------

  const handleDeleteExisting = async (image) => {
    if (!image?.id || !canDelete) return;

    try {
      setDeletingId(image.id);
      setMessage("");

      const res = await fetch(
        `/api/admin/adverts/trusted?id=${encodeURIComponent(image.id)}`,
        {
          method: "DELETE",
        }
      );

      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || "Failed to delete trusted advert image.");
      }

      setExistingImages((prev) => prev.filter((item) => item.id !== image.id));
      setConfirmDeleteImage(null);
      setMessage("Trusted advert image deleted successfully.");
    } catch (error) {
      console.error("Error deleting trusted advert image:", error);
      setMessage(
        error.message || "Something went wrong while deleting the image."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // --------------------------------------------------
  // CLEAN UP PREVIEWS
  // --------------------------------------------------

  useEffect(() => {
    return () => {
      selectedImages.forEach((image) => {
        URL.revokeObjectURL(image.previewUrl);
      });
    };
  }, []);

  return (
    <div className="space-y-8">

      {/* ==========================================
          EXISTING IMAGES
      ========================================== */}

      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-medium text-gray-700">
              Existing Images
            </p>

            <p className="text-xs text-gray-500 mt-1">
              These images have already been added.
            </p>
          </div>

          {!loadingImages && (
            <span className="text-xs text-gray-500">
              {existingImages.length}{" "}
              {existingImages.length === 1
                ? "image"
                : "images"}
            </span>
          )}
        </div>

        {loadingImages ? (
          <div className="flex items-center justify-center py-10">
            <Loader2
              size={20}
              className="animate-spin text-gray-400"
            />
          </div>
        ) : existingImages.length === 0 ? (
          <div className="border border-dashed border-gray-300 rounded-xl py-10 text-center">
            <p className="text-sm text-gray-400">
              No trusted advert images have been added yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {existingImages.map((image) => {
              const isDeleting = deletingId === image.id;
              return (
                <div
                  key={image.id}
                  className="
                    rounded-xl
                    overflow-hidden
                    border
                    border-gray-200
                    bg-gray-50
                    flex
                    flex-col
                  "
                >
                  <div className="w-full h-[150px] p-2 bg-white dark:bg-white">
                    <img
                      src={image.secureUrl}
                      alt={
                        image.originalFilename ||
                        "Trusted advert"
                      }
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="px-3 py-2 bg-white border-t border-gray-100 flex items-center justify-between gap-2">
                    <p
                      title={image.originalFilename || "Trusted advert"}
                      className="text-xs text-gray-500 truncate min-w-0"
                    >
                      {image.originalFilename || "Trusted advert"}
                    </p>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteImage(image)}
                        disabled={Boolean(deletingId)}
                        aria-label={`Delete ${image.originalFilename || "trusted image"}`}
                        title="Delete image"
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition disabled:opacity-50 shrink-0 cursor-pointer"
                      >
                        {isDeleting ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>


      {/* ==========================================
          ADD NEW IMAGES
      ========================================== */}

      {canCreate && (
      <div className="border-t border-gray-200 pt-6">

        <div className="mb-3">
          <p className="text-sm font-medium text-gray-700">
            Add New Images
          </p>

          <p className="text-xs text-gray-500 mt-1">
            Select images you want to add to the Trusted By
            section.
          </p>
        </div>

        {/* IMAGE SELECTOR */}

        <div
          onClick={() =>
            !saving &&
            fileInputRef.current?.click()
          }
          className={`
            border-2 border-dashed
            border-gray-300
            rounded-xl
            p-8
            flex flex-col
            items-center
            justify-center
            text-center
            transition
            ${
              saving
                ? "opacity-50 cursor-not-allowed"
                : "cursor-pointer hover:border-gray-400 hover:bg-gray-50"
            }
          `}
        >
          <div className="
            w-12 h-12
            rounded-full
            bg-gray-100
            flex items-center
            justify-center
            mb-3
          ">
            <ImagePlus
              size={22}
              className="text-gray-500"
            />
          </div>

          <p className="text-sm font-medium text-gray-700">
            Click to select images
          </p>

          <p className="text-xs text-gray-500 mt-1">
            You can select multiple images
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageChange}
            className="hidden"
            disabled={saving}
          />
        </div>


        {/* NEW IMAGE PREVIEWS */}

        {selectedImages.length > 0 && (
          <div className="mt-5">

            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-700">
                New Images
              </p>

              <p className="text-xs text-gray-500">
                {selectedImages.length}{" "}
                {selectedImages.length === 1
                  ? "image"
                  : "images"}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">

              {selectedImages.map((image) => (
                <div
                  key={image.id}
                  className="
                    relative
                    group
                    rounded-xl
                    overflow-hidden
                    border
                    border-gray-200
                    bg-gray-50
                  "
                >

                  <div className="w-full h-[150px]">
                    <img
                      src={image.previewUrl}
                      alt={image.file.name}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {/* REMOVE */}

                  <button
                    type="button"
                    onClick={() =>
                      removeImage(image.id)
                    }
                    disabled={saving}
                    className="
                      absolute
                      top-2
                      right-2
                      w-7
                      h-7
                      rounded-full
                      bg-black/70
                      text-white
                      flex
                      items-center
                      justify-center
                      opacity-0
                      group-hover:opacity-100
                      transition
                      hover:bg-black
                    "
                  >
                    <X size={15} />
                  </button>

                  <div className="px-3 py-2 bg-white">
                    <p className="text-xs text-gray-500 truncate">
                      {image.file.name}
                    </p>
                  </div>

                </div>
              ))}

            </div>
          </div>
        )}


        {/* SAVE */}

        {canCreate && (
          <div className="flex justify-end mt-5">

            <button
              type="button"
              onClick={handleSave}
              disabled={
                saving ||
                selectedImages.length === 0
              }
              className="
                inline-flex
                items-center
                gap-2
                px-5
                py-2.5
                rounded-lg
                bg-black
                text-white
                text-sm
                font-medium
                transition
                hover:bg-gray-800
                disabled:opacity-50
                disabled:cursor-not-allowed
              "
            >
              {saving ? (
                <>
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Save Images
                </>
              )}
            </button>

          </div>
        )}

      </div>
      )}


      {/* DELETE CONFIRMATION MODAL */}

      {confirmDeleteImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-trusted-image-title"
        >
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="delete-trusted-image-title"
                  className="text-base font-bold text-gray-900"
                >
                  Delete Trusted Advert Image?
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  This logo will be removed from the storefront Trusted By section.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !deletingId && setConfirmDeleteImage(null)}
                disabled={Boolean(deletingId)}
                aria-label="Close confirmation dialog"
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 transition disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-200">
              <div className="w-16 h-12 rounded-lg bg-white dark:bg-white border border-gray-200 p-1 flex items-center justify-center shrink-0">
                <img
                  src={confirmDeleteImage.secureUrl}
                  alt={confirmDeleteImage.originalFilename || "Trusted advert"}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <p className="text-xs font-medium text-gray-700 truncate">
                {confirmDeleteImage.originalFilename || confirmDeleteImage.publicId}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteImage(null)}
                disabled={Boolean(deletingId)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteExisting(confirmDeleteImage)}
                disabled={Boolean(deletingId)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                {deletingId === confirmDeleteImage.id ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    Delete Image
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}


      {/* MESSAGE */}

      {message && (
        <p
          className={`text-sm ${
            message.includes("successfully")
              ? "text-green-600"
              : "text-red-500"
          }`}
        >
          {message}
        </p>
      )}

    </div>
  );
}