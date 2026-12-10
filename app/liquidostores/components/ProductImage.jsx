"use client";

import { useEffect, useMemo, useState } from "react";
import { CldImage } from "next-cloudinary";

const LIQUIDO_CARD_BG = "#015385";
const COMPOSITE_SIZE = 600;
const normalizedImageCache = new Map();
let cachedLogoPromise = null;

function getLogoImage() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (cachedLogoPromise) return cachedLogoPromise;

  cachedLogoPromise = new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "/logo.png";
  });
  return cachedLogoPromise;
}

function isLiquidoBluePixel(r, g, b, a) {
  return a >= 210 && r <= 42 && g >= 48 && g <= 130 && b >= 90 && b <= 185;
}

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

function guessInitialBrandState(url) {
  const clean = String(url || "").split("?")[0].toLowerCase();
  if (clean.endsWith(".png") || clean.endsWith(".webp") || clean.endsWith(".avif")) {
    return "transparent";
  }
  return "prebranded";
}

function detectSubjectBounds(ctx, w, h, mode) {
  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      const isBg =
        mode === "transparent"
          ? a < 28
          : mode === "prebranded"
            ? a < 28 || isLiquidoBluePixel(r, g, b, a)
            : r > 242 && g > 242 && b > 242;

      if (!isBg) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, w, h };
  }

  const pad = 2;
  const x0 = Math.max(0, minX - pad);
  const y0 = Math.max(0, minY - pad);
  const x1 = Math.min(w, maxX + pad + 1);
  const y1 = Math.min(h, maxY + pad + 1);
  return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
}

async function normalizeToUniformCard(url) {
  if (normalizedImageCache.has(url)) {
    return normalizedImageCache.get(url);
  }

  const [probe, logoImg] = await Promise.all([
    new Promise((resolve) => {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    }),
    getLogoImage(),
  ]);

  if (!probe || !probe.naturalWidth || !probe.naturalHeight) {
    return null;
  }

  try {
    const sw = probe.naturalWidth;
    const sh = probe.naturalHeight;

    // Work on downscaled source copy (max 640px) for fast exact bounding box scan
    const workScale = Math.min(1, 640 / Math.max(sw, sh));
    const ww = Math.max(1, Math.round(sw * workScale));
    const wh = Math.max(1, Math.round(sh * workScale));

    const workCanvas = document.createElement("canvas");
    workCanvas.width = ww;
    workCanvas.height = wh;
    const wctx = workCanvas.getContext("2d");
    if (!wctx) return null;

    wctx.drawImage(probe, 0, 0, ww, wh);

    // Sample corner pixels to classify image type
    const tl = wctx.getImageData(Math.min(4, ww - 1), Math.min(4, wh - 1), 1, 1).data;
    const tr = wctx.getImageData(Math.max(0, ww - 5), Math.min(4, wh - 1), 1, 1).data;

    let mode = "opaque";
    if (
      isLiquidoBluePixel(tl[0], tl[1], tl[2], tl[3]) ||
      isLiquidoBluePixel(tr[0], tr[1], tr[2], tr[3])
    ) {
      mode = "prebranded";
      // Clear baked-in top-left Liquido watermark so all cards stamp an identical logo size/position
      const eraseW = ww >= wh ? Math.round(ww * 0.275) : Math.round(ww * 0.305);
      const eraseH = Math.round(wh * 0.145);
      wctx.fillStyle = LIQUIDO_CARD_BG;
      wctx.fillRect(0, 0, eraseW, eraseH);
    } else if (tl[3] < 210 && tr[3] < 210) {
      mode = "transparent";
    }

    const bounds = detectSubjectBounds(wctx, ww, wh, mode);

    // Standardize onto uniform 600x600 square canvas with identical padding & logo geometry
    const outCanvas = document.createElement("canvas");
    outCanvas.width = COMPOSITE_SIZE;
    outCanvas.height = COMPOSITE_SIZE;
    const octx = outCanvas.getContext("2d");
    if (!octx) return null;

    octx.fillStyle = LIQUIDO_CARD_BG;
    octx.fillRect(0, 0, COMPOSITE_SIZE, COMPOSITE_SIZE);

    // Standardized subject content box (12% side margins, 16% top clearance below logo, 6% bottom padding)
    const boxX = Math.round(COMPOSITE_SIZE * 0.12);
    const boxY = Math.round(COMPOSITE_SIZE * 0.16);
    const boxW = Math.round(COMPOSITE_SIZE * 0.76);
    const boxH = Math.round(COMPOSITE_SIZE * 0.78);

    const fitScale = Math.min(boxW / bounds.w, boxH / bounds.h);
    const drawW = Math.max(1, Math.round(bounds.w * fitScale));
    const drawH = Math.max(1, Math.round(bounds.h * fitScale));
    const drawX = boxX + Math.round((boxW - drawW) / 2);
    const drawY = boxY + Math.round((boxH - drawH) / 2);

    if (mode === "transparent") {
      // Smooth 12-direction white sticker outline around cutout
      const silCanvas = document.createElement("canvas");
      silCanvas.width = drawW;
      silCanvas.height = drawH;
      const sctx = silCanvas.getContext("2d");
      if (sctx) {
        sctx.drawImage(
          workCanvas,
          bounds.x,
          bounds.y,
          bounds.w,
          bounds.h,
          0,
          0,
          drawW,
          drawH
        );
        sctx.globalCompositeOperation = "source-in";
        sctx.fillStyle = "#ffffff";
        sctx.fillRect(0, 0, drawW, drawH);

        const outlineRadius = 7;
        for (let step = 0; step < 12; step += 1) {
          const angle = (step * Math.PI * 2) / 12;
          octx.drawImage(
            silCanvas,
            drawX + Math.cos(angle) * outlineRadius,
            drawY + Math.sin(angle) * outlineRadius
          );
        }
      }

      octx.drawImage(
        workCanvas,
        bounds.x,
        bounds.y,
        bounds.w,
        bounds.h,
        drawX,
        drawY,
        drawW,
        drawH
      );
    } else if (mode === "opaque") {
      const cardPad = 14;
      const rx = drawX - cardPad;
      const ry = drawY - cardPad;
      const rw = drawW + cardPad * 2;
      const rh = drawH + cardPad * 2;
      octx.fillStyle = "#ffffff";
      octx.beginPath();
      if (typeof octx.roundRect === "function") {
        octx.roundRect(rx, ry, rw, rh, 18);
      } else {
        octx.rect(rx, ry, rw, rh);
      }
      octx.fill();
      octx.drawImage(
        workCanvas,
        bounds.x,
        bounds.y,
        bounds.w,
        bounds.h,
        drawX,
        drawY,
        drawW,
        drawH
      );
    } else {
      octx.drawImage(
        workCanvas,
        bounds.x,
        bounds.y,
        bounds.w,
        bounds.h,
        drawX,
        drawY,
        drawW,
        drawH
      );
    }

    // Stamp uniform top-left Liquido logo on every standardized card
    if (logoImg && logoImg.naturalWidth && logoImg.naturalHeight) {
      const logoW = Math.round(COMPOSITE_SIZE * 0.2);
      const logoH = Math.round(
        logoW * (logoImg.naturalHeight / logoImg.naturalWidth)
      );
      const logoMargin = Math.round(COMPOSITE_SIZE * 0.045);
      octx.drawImage(logoImg, logoMargin, logoMargin, logoW, logoH);
    }

    const result = { dataUrl: outCanvas.toDataURL("image/png"), mode };
    normalizedImageCache.set(url, result);
    return result;
  } catch {
    return null;
  }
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

  const [normalized, setNormalized] = useState(() =>
    probeUrl && normalizedImageCache.has(probeUrl)
      ? { url: probeUrl, ...normalizedImageCache.get(probeUrl) }
      : null
  );

  useEffect(() => {
    if (!brandedFrame || !probeUrl) return undefined;

    if (normalizedImageCache.has(probeUrl)) {
      return undefined;
    }

    let cancelled = false;
    normalizeToUniformCard(probeUrl).then((res) => {
      if (!cancelled && res?.dataUrl) {
        setNormalized({ url: probeUrl, ...res });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [brandedFrame, probeUrl]);

  const activeNormalized =
    normalized?.url === probeUrl
      ? normalized
      : probeUrl && normalizedImageCache.has(probeUrl)
        ? { url: probeUrl, ...normalizedImageCache.get(probeUrl) }
        : null;

  const brandState = guessInitialBrandState(probeUrl);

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
                : "top-[4.5%] left-[4.5%] w-[20%] max-w-[72px]"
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

  // Standardized 600x600 square image matching width, length & padding across all products
  if (activeNormalized?.dataUrl) {
    return (
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden"
        style={{ backgroundColor: LIQUIDO_CARD_BG }}
      >
        <img
          src={activeNormalized.dataUrl}
          alt={alt}
          className="w-full h-full object-contain block"
        />
      </div>
    );
  }

  // Pre-canvas immediate fallback before 2ms normalizer finishes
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

  const stickerStyle = { filter: getStickerShadow(compactFrame) };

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
            : "top-[4.5%] left-[4.5%] w-[20%] max-w-[72px]"
        }`}
      />
      <div
        className={`relative z-0 flex items-center justify-center ${
          compactFrame
            ? "w-[76%] h-[76%] mt-[6%]"
            : "w-[76%] h-[78%] mt-[5%]"
        }`}
      >
        {renderRawImage("w-full h-full object-contain", stickerStyle)}
      </div>
    </div>
  );
}
