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

  // Legacy string images
  if (
    typeof image === "string" &&
    image.trim() !== ""
  ) {
    return (
      <img
        src={image}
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