"use client";

import { CldImage } from "next-cloudinary";

export default function ProductImage({
  image,
  alt = "Product Image",
  width = 80,
  height = 80,
  className = "",
  placeholder = true,
}) {
  // New Cloudinary images
  if (
    image &&
    typeof image === "object" &&
    image.publicId
  ) {
    return (
      <CldImage
        src={image.publicId}
        alt={alt}
        width={width}
        height={height}
        className={className}
      />
    );
  }

  // Object image with url / secureUrl fallback when publicId is empty
  const fallbackUrl =
    typeof image === "string"
      ? image.trim()
      : image && typeof image === "object"
      ? String(image.secureUrl || image.url || "").trim()
      : "";

  if (fallbackUrl) {
    return (
      <img
        src={fallbackUrl}
        alt={alt}
        className={className}
      />
    );
  }

  // Placeholder
  if (placeholder) {
    return (
      <div
        className={`flex items-center justify-center bg-gray-100 border text-gray-400 rounded-lg ${className}`}
      >
        No Image
      </div>
    );
  }

  return null;
}