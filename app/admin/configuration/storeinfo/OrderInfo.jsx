"use client";

import { useEffect, useRef, useState } from "react";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../../../firebase/firebase";
import {
  ImagePlus,
  X,
  Loader2,
  Save,
  Plus,
  Trash2,
} from "lucide-react";

const CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

const UPLOAD_PRESET = "liquido_page";

const createStep = (id) => ({
  id,
  title: "",
  description: "",
});

export default function OrderInfo() {
  const [steps, setSteps] = useState([
    createStep(1),
    createStep(2),
    createStep(3),
    createStep(4),
  ]);

  const [existingImage, setExistingImage] =
    useState(null);

  const [selectedImage, setSelectedImage] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const fileInputRef = useRef(null);

  // ==========================================
  // FIRESTORE DOCUMENT
  // ==========================================

  const homeInfoRef = doc(
    db,
    "store_info",
    "home_info"
  );

  // ==========================================
  // FETCH EXISTING ORDER INFO
  // ==========================================

  useEffect(() => {
    const fetchOrderInfo = async () => {
      try {
        setLoading(true);

        const snapshot = await getDoc(
          homeInfoRef
        );

        if (snapshot.exists()) {
          const data = snapshot.data();

          const orderInfo = data.order_info;

          if (orderInfo) {
            // ------------------------------
            // Load steps
            // ------------------------------

            if (
              Array.isArray(orderInfo.steps) &&
              orderInfo.steps.length > 0
            ) {
              setSteps(orderInfo.steps);
            }

            // ------------------------------
            // Load image
            // ------------------------------

            if (orderInfo.image) {
              setExistingImage(
                orderInfo.image
              );
            }
          }
        }
      } catch (error) {
        console.error(
          "Error fetching Order information:",
          error
        );

        setMessage(
          "Unable to load existing Order information."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrderInfo();
  }, []);

  // ==========================================
  // UPDATE STEP
  // ==========================================

  const handleStepChange = (
    index,
    field,
    value
  ) => {
    setSteps((prev) => {
      const updated = [...prev];

      updated[index] = {
        ...updated[index],
        [field]: value,
      };

      return updated;
    });
  };

  // ==========================================
  // ADD STEP
  // ==========================================

  const addStep = () => {
    setSteps((prev) => {
      const nextId =
        prev.length > 0
          ? Math.max(
              ...prev.map((step) => step.id)
            ) + 1
          : 1;

      return [
        ...prev,
        createStep(nextId),
      ];
    });
  };

  // ==========================================
  // REMOVE STEP
  // ==========================================

  const removeStep = (index) => {
    setSteps((prev) =>
      prev.filter(
        (_, stepIndex) =>
          stepIndex !== index
      )
    );
  };

  // ==========================================
  // SELECT IMAGE
  // ==========================================

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage(
        "Please select an image file."
      );
      return;
    }

    if (selectedImage?.previewUrl) {
      URL.revokeObjectURL(
        selectedImage.previewUrl
      );
    }

    const previewUrl =
      URL.createObjectURL(file);

    setSelectedImage({
      file,
      previewUrl,
    });

    setMessage("");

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

  const uploadToCloudinary = async (
    file
  ) => {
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

      // ------------------------------
      // Upload new image only if selected
      // ------------------------------

      if (selectedImage) {
        const uploadedImage =
          await uploadToCloudinary(
            selectedImage.file
          );

        imageData = {
          publicId:
            uploadedImage.public_id,

          secureUrl:
            uploadedImage.secure_url,

          originalFilename:
            selectedImage.file.name,
        };
      }

      // ------------------------------
      // Save to Firestore
      // ------------------------------

      await setDoc(
        homeInfoRef,
        {
          order_info: {
            steps: steps,
            image: imageData || null,
          },

          updatedAt:
            serverTimestamp(),
        },
        {
          merge: true,
        }
      );

      // ------------------------------
      // Clean preview
      // ------------------------------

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
        "Order information saved successfully."
      );
    } catch (error) {
      console.error(
        "Error saving Order information:",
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
  // CLEAN UP PREVIEW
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
          STEPS
      ======================================== */}

      <div className="space-y-5">

        {steps.map((step, index) => (
          <div
            key={step.id}
            className="
              border
              border-gray-200
              rounded-xl
              p-5
              space-y-4
              bg-gray-50
            "
          >

            {/* STEP HEADER */}

            <div className="
              flex
              items-center
              justify-between
            ">

              <div className="
                flex
                items-center
                gap-2
              ">

                <div className="
                  w-8
                  h-8
                  rounded-full
                  bg-black
                  text-white
                  flex
                  items-center
                  justify-center
                  text-sm
                  font-medium
                ">
                  {step.id}
                </div>

                <h3 className="
                  text-sm
                  font-semibold
                  text-gray-800
                ">
                  Step {step.id}
                </h3>

              </div>

              {steps.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    removeStep(index)
                  }
                  disabled={saving}
                  className="
                    p-2
                    text-red-500
                    hover:bg-red-50
                    rounded-lg
                    transition
                  "
                  title="Remove step"
                >
                  <Trash2 size={17} />
                </button>
              )}

            </div>


            {/* TITLE */}

            <div>

              <label className="
                block
                text-sm
                font-medium
                text-gray-700
                mb-2
              ">
                Title
              </label>

              <input
                type="text"
                value={step.title}
                onChange={(e) =>
                  handleStepChange(
                    index,
                    "title",
                    e.target.value
                  )
                }
                placeholder="Enter step title"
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
                  bg-white
                "
              />

            </div>


            {/* DESCRIPTION */}

            <div>

              <label className="
                block
                text-sm
                font-medium
                text-gray-700
                mb-2
              ">
                Description
              </label>

              <textarea
                value={step.description}
                onChange={(e) =>
                  handleStepChange(
                    index,
                    "description",
                    e.target.value
                  )
                }
                placeholder="Enter step description"
                rows={3}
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
                  resize-none
                  bg-white
                "
              />

            </div>

          </div>
        ))}

      </div>


      {/* ========================================
          ADD STEP
      ======================================== */}

      <button
        type="button"
        onClick={addStep}
        disabled={saving}
        className="
          inline-flex
          items-center
          gap-2
          px-4
          py-2.5
          border
          border-gray-300
          rounded-lg
          text-sm
          font-medium
          text-gray-700
          hover:bg-gray-50
          transition
          disabled:opacity-50
        "
      >
        <Plus size={17} />
        Add Step
      </button>


      {/* ========================================
          IMAGE
      ======================================== */}

      <div>

        <label className="
          block
          text-sm
          font-medium
          text-gray-700
          mb-2
        ">
          Order Image
        </label>


        {/* EXISTING IMAGE */}

        {existingImage &&
          !selectedImage && (
            <div className="mb-4">

              <p className="
                text-xs
                text-gray-500
                mb-2
              ">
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
                  src={
                    existingImage.secureUrl
                  }
                  alt={
                    existingImage.originalFilename ||
                    "Order"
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


        {/* NEW IMAGE PREVIEW */}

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
              alt="New Order preview"
              className="
                w-full
                h-[200px]
                object-contain
              "
            />

            <button
              type="button"
              onClick={
                removeSelectedImage
              }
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


        {/* IMAGE SELECTOR */}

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

          <p className="
            text-sm
            font-medium
            text-gray-700
          ">
            {existingImage
              ? "Choose another image"
              : "Select an image"}
          </p>

          <p className="
            text-xs
            text-gray-500
            mt-1
          ">
            The image will only upload when
            you save.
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


      {/* ========================================
          MESSAGE
      ======================================== */}

      {message && (
        <p
          className={`text-sm ${
            message.includes(
              "successfully"
            )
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