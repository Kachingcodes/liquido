"use client";

import { useEffect, useMemo, useState } from "react";
import { CldImage } from "next-cloudinary";

const LIQUIDO_CARD_BG = "#015385";

function getStickerShadow(compact = false) {
  const s = compact ? 1.5 : 3;
  const d = compact ? 1.1 : 2.2;
  return [
    `drop-shadow(0 ${s}px 0 #ffffff)`,
    `drop-shadow(0 -${s}px 0 #ffffff)`,
    `drop-shadow(${s}px 0 0 #ffffff)`,
    `drop-shadow(-${s}px 0 0 #ffffff)`,
    `drop-shadow(${d}px ${d}px 0 #ffffff)`,
    `drop-shadow(-${d}px -${d}px 0 #ffffff)`,
    `drop-shadow(${d}px -${d}px 0 #ffffff)`,
    `drop-shadow(-${d}px ${d}px 0 #ffffff)`,
  ].join(" ");
}

function isLiquidoBluePixel(r, g, b, a) {
  return a >= 220 && r <= 40 && g >= 50 && g <= 125 && b >= 95 && b <= 175;
}

function guessInitialBrandState(url) {
  const clean = String(url || "").split("?")[0].toLowerCase();
  if (clean.endsWith(".png") || clean.endsWith(".webp") || clean.endsWith(".avif")) {
    return "transparent";
  }
  return "prebranded";
}

export default function ProductImage({
  image,
  alt = "Product Image",
  width = 80,
  height = 80,
  className = "",
  placeholder = true,
  brandedFrame = false,
  compactFrame = false,
}) {
  const hasPublicId = Boolean(
    image && typeof image === "object" && image.publicId
  );

  const fallbackUrl = useMemo(() => {
    if (typeof image === "string") return image.trim();
    if (image && typeof image === "object") {
      return String(image.secureUrl || image.url || "").trim();
    }
    return "";
  }, [image]);

  const probeUrl = useMemo(() => {
    if (fallbackUrl) return fallbackUrl;
    if (hasPublicId && process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) {
      return `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/${image.publicId}`;
    }
    return "";
  }, [fallbackUrl, hasPublicId, image]);

  const [detectedBrandState, setDetectedBrandState] = useState(null);

  useEffect(() => {
    if (!brandedFrame || !probeUrl) return undefined;

    let cancelled = false;
    const probe = new window.Image();
    probe.crossOrigin = "anonymous";

    probe.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(probe, 0, 0, 16, 16);
        const tl = ctx.getImageData(1, 1, 1, 1).data;
        const tr = ctx.getImageData(14, 1, 1, 1).data;

        if (
          isLiquidoBluePixel(tl[0], tl[1], tl[2], tl[3]) ||
          isLiquidoBluePixel(tr[0], tr[1], tr[2], tr[3])
        ) {
          setDetectedBrandState("prebranded");
        } else if (tl[3] < 210 && tr[3] < 210) {
          setDetectedBrandState("transparent");
        } else {
          setDetectedBrandState("opaque");
        }
      } catch {
        // Ignore cross-origin canvas errors; fallback guess still renders cleanly.
      }
    };

    probe.src = probeUrl;

    return () => {
      cancelled = true;
    };
  }, [brandedFrame, probeUrl]);

  const brandState = detectedBrandState || guessInitialBrandState(probeUrl);

  const renderRawImage = (imgClassName, styleObj) => {
    if (hasPublicId) {
      return (
        <CldImage
          src={image.publicId}
          alt={alt}
          width={width}
          height={height}
          className={imgClassName}
          style={styleObj}
        />
      );
    }

    if (fallbackUrl) {
      return (
        <img
          src={fallbackUrl}
          alt={alt}
          className={imgClassName}
          style={styleObj}
        />
      );
    }

    return null;
  };

  if (!hasPublicId && !fallbackUrl) {
    if (!placeholder) return null;

    if (brandedFrame) {
      return (
        <div
          className={`relative flex items-center justify-center w-full h-full overflow-hidden ${className}`}
          style={{ backgroundColor: LIQUIDO_CARD_BG }}
        >
          <img
            src="/logo.png"
            alt=""
            aria-hidden="true"
            className={`pointer-events-none select-none absolute ${
              compactFrame
                ? "top-1.5 left-1.5 w-8"
                : "top-[5%] left-[5%] w-[21%] max-w-[72px]"
            } h-auto object-contain opacity-90`}
          />
          <span className="text-xs font-medium text-white/75">No Image</span>
        </div>
      );
    }

    return (
      <div
        className={`flex items-center justify-center bg-gray-100 border text-gray-400 rounded-lg ${className}`}
      >
        No Image
      </div>
    );
  }

  if (!brandedFrame) {
    return renderRawImage(className);
  }

  // Already has dark Liquido #015385 card + logo baked into image
  if (brandState === "prebranded") {
    return (
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden"
        style={{ backgroundColor: LIQUIDO_CARD_BG }}
      >
        {renderRawImage(`w-full h-full object-contain ${className}`)}
      </div>
    );
  }

  // Transparent PNG cutout or unbranded photo: apply Liquido #015385 card + top-left logo + sticker halo
  const stickerStyle =
    brandState === "transparent"
      ? { filter: getStickerShadow(compactFrame) }
      : undefined;

  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{ backgroundColor: LIQUIDO_CARD_BG }}
    >
      <img
        src="/logo.png"
        alt=""
        aria-hidden="true"
        className={`pointer-events-none select-none absolute z-10 h-auto object-contain ${
          compactFrame
            ? "top-1.5 left-1.5 w-[34%]"
            : "top-[5%] left-[5%] w-[21%] max-w-[74px]"
        }`}
      />

      {brandState === "opaque" ? (
        <div
          className={`relative z-0 flex items-center justify-center bg-white shadow-sm overflow-hidden ${
            compactFrame
              ? "w-[68%] h-[68%] rounded-lg p-1"
              : "w-[74%] h-[74%] rounded-2xl p-2 mt-[4%]"
          }`}
        >
          {renderRawImage("w-full h-full object-contain")}
        </div>
      ) : (
        <div
          className={`relative z-0 flex items-center justify-center ${
            compactFrame
              ? "w-[76%] h-[76%] mt-[6%]"
              : "w-[76%] h-[78%] mt-[5%]"
          }`}
        >
          {renderRawImage("w-full h-full object-contain", stickerStyle)}
        </div>
      )}
    </div>
  );
}
