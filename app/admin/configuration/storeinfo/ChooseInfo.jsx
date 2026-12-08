"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  X,
  Loader2,
  Save,
} from "lucide-react";
import { useAdminAuth } from "../../context/AdminAuthContext";

const CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

const UPLOAD_PRESET = "liquido_page";

export default function ChooseInfo() {
  const { can } = useAdminAuth();
  const canEdit = can("configuration", "edit");
  const [fields, setFields] = useState([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);

  const [existingImage, setExistingImage] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const fileInputRef = useRef(null);

  // ==========================================
  // FETCH EXISTING CHOOSE INFO
  // ==========================================

  useEffect(() => {
    const fetchChooseInfo = async () => {
      try {
        setLoading(true);

        const res = await fetch("/api/admin/store-info/home_info", {
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Failed to fetch Choose information");
        }

        const payload = await res.json();
        const data = payload.data || {};
        const chooseInfo = data.choose_info;

        if (chooseInfo) {
          setFields([
            chooseInfo.text1 || "",
            chooseInfo.text2 || "",
            chooseInfo.text3 || "",
            chooseInfo.text4 || "",
            chooseInfo.text5 || "",
            chooseInfo.text6 || "",
          ]);

          if (chooseInfo.image) {
            setExistingImage(chooseInfo.image);
          }
        }
      } catch (error) {
        console.error(
          "Error fetching Choose information:",
          error
        );

        setMessage(
          "Unable to load existing Choose information."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchChooseInfo();
  }, []);

  // ==========================================
  // HANDLE TEXT CHANGE
  // ==========================================

  const handleFieldChange = (index, value) => {
    setFields((prev) => {
      const updated = [...prev];

      updated[index] = value;

      return updated;
    });
  };

  // ==========================================
  // SELECT IMAGE
  // ==========================================

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image file.");
      return;
    }

    // Clean up previous preview if there was one
    if (selectedImage?.previewUrl) {
      URL.revokeObjectURL(
        selectedImage.previewUrl
      );
    }

    const previewUrl = URL.createObjectURL(file);

    setSelectedImage({
      file,
      previewUrl,
    });

    setMessage("");

    // Allow selecting the same image again
    e.target.value = "";
  };

  // ==========================================
  // REMOVE SELECTED IMAGE
  // ==========================================

  const removeSelectedImage = () => {
    if (selectedImage?.previewUrl) {
      URL.revokeObjectURL(
        selectedImage.previewUrl
      );
    }

    setSelectedImage(null);
  };

  // ==========================================
  // UPLOAD TO CLOUDINARY
  // ==========================================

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

  // ==========================================
  // SAVE
  // ==========================================

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");

      let imageData = existingImage;

      // ----------------------------------------
      // Upload only if a new image was selected
      // ----------------------------------------

      if (selectedImage) {
        const uploadedImage =
          await uploadToCloudinary(
            selectedImage.file
          );

        imageData = {
          publicId: uploadedImage.public_id,
          secureUrl: uploadedImage.secure_url,
          originalFilename:
            selectedImage.file.name,
        };
      }

      // ----------------------------------------
      // Save choose_info as a MAP
      // inside home_info document
      // ----------------------------------------

      const saveRes = await fetch("/api/admin/store-info/home_info", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          choose_info: {
            text1: fields[0],
            text2: fields[1],
            text3: fields[2],
            text4: fields[3],
            text5: fields[4],
            text6: fields[5],
            image: imageData || null,
          },
        }),
      });

      if (!saveRes.ok) {
        const errPayload = await saveRes.json().catch(() => ({}));
        throw new Error(errPayload.error || "Failed to save Choose information.");
      }

      // ----------------------------------------
      // Clean up local preview
      // ----------------------------------------

      if (selectedImage?.previewUrl) {
        URL.revokeObjectURL(
          selectedImage.previewUrl
        );
      }

      setSelectedImage(null);

      if (imageData) {
        setExistingImage(imageData);
      }

      setMessage(
        "Choose information saved successfully."
      );
    } catch (error) {
      console.error(
        "Error saving Choose information:",
        error
      );

      setMessage(
        error.message ||
          "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // CLEAN UP PREVIEW ON UNMOUNT
  // ==========================================

  useEffect(() => {
    return () => {
      if (selectedImage?.previewUrl) {
        URL.revokeObjectURL(
          selectedImage.previewUrl
        );
      }
    };
  }, [selectedImage]);

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2
          size={22}
          className="animate-spin text-gray-400"
        />
      </div>
    );
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="space-y-6">

      {/* ========================================
          TEXT FIELDS
      ======================================== */}

      <div className="space-y-4">

        {fields.map((value, index) => (
          <div key={index}>

            <label className="block text-sm font-medium text-gray-700 mb-2">
              Text {index + 1}
            </label>

            <input
              type="text"
              value={value}
              onChange={(e) =>
                handleFieldChange(
                  index,
                  e.target.value
                )
              }
              placeholder={`Enter text ${index + 1}`}
              className="
                w-full
                rounded-lg
                border
                border-gray-300
                px-4
                py-2.5
                text-sm
                outline-none
                focus:border-gray-500
                transition
              "
            />

          </div>
        ))}

      </div>

      {/* ========================================
          IMAGE
      ======================================== */}

      <div>

        <label className="block text-sm font-medium text-gray-700 mb-2">
          Choose Image
        </label>

        {/* Existing image */}

        {existingImage && !selectedImage && (
          <div className="mb-4">

            <p className="text-xs text-gray-500 mb-2">
              Current image
            </p>

            <div className="
              relative
              w-full
              max-w-sm
              rounded-xl
              overflow-hidden
              border
              border-gray-200
              bg-gray-50
            ">
              <img
                src={existingImage.secureUrl}
                alt={
                  existingImage.originalFilename ||
                  "Choose Us"
                }
                className="
                  w-full
                  h-[200px]
                  object-contain
                "
              />
            </div>

          </div>
        )}

        {/* New image preview */}

        {selectedImage && (
          <div className="
            relative
            w-full
            max-w-sm
            rounded-xl
            overflow-hidden
            border
            border-gray-200
            bg-gray-50
            mb-4
          ">

            <img
              src={selectedImage.previewUrl}
              alt="New Choose Us preview"
              className="
                w-full
                h-[200px]
                object-contain
              "
            />

            <button
              type="button"
              onClick={removeSelectedImage}
              disabled={saving}
              className="
                absolute
                top-2
                right-2
                w-8
                h-8
                rounded-full
                bg-black/70
                text-white
                flex
                items-center
                justify-center
                hover:bg-black
                disabled:opacity-50
              "
            >
              <X size={16} />
            </button>

          </div>
        )}

        {/* Image selector */}

        <div
          onClick={() =>
            !saving &&
            fileInputRef.current?.click()
          }
          className="
            border-2
            border-dashed
            border-gray-300
            rounded-xl
            p-7
            flex
            flex-col
            items-center
            justify-center
            text-center
            cursor-pointer
            hover:border-gray-400
            hover:bg-gray-50
            transition
          "
        >

          <div className="
            w-11
            h-11
            rounded-full
            bg-gray-100
            flex
            items-center
            justify-center
            mb-3
          ">
            <ImagePlus
              size={21}
              className="text-gray-500"
            />
          </div>

          <p className="text-sm font-medium text-gray-700">
            {existingImage
              ? "Choose another image"
              : "Select an image"}
          </p>

          <p className="text-xs text-gray-500 mt-1">
            The image will only upload when you save.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            disabled={saving}
            className="hidden"
          />

        </div>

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
              hover:bg-gray-800
              transition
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
                <Save size={16} />
                Save Changes
              </>
            )}

          </button>

        </div>
      )}

      {/* ========================================
          MESSAGE
      ======================================== */}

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