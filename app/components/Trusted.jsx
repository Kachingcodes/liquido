"use client";

import { useEffect, useState } from "react";
import { Quicksand } from "next/font/google";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

export default function Trusted() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrustedImages = async () => {
      try {
        const res = await fetch("/api/adverts/trusted");
        if (res.ok) {
          const json = await res.json();
          setImages(json.images || []);
        }
      } catch (error) {
        console.error("Error fetching trusted images:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrustedImages();
  }, []);

  if (!loading && images.length === 0) {
    return null;
  }

  // Ensure each half of the marquee track is wide enough to avoid gaps on wide screens
  const baseTrack =
    images.length > 0 && images.length < 6 ? [...images, ...images] : images;
  const marqueeItems = [...baseTrack, ...baseTrack];

  return (
    <section
      aria-label="Trusted partners"
      className="relative w-full bg-[#1C4672] dark:bg-[#132238] text-white overflow-hidden py-16 md:py-20 transition-colors"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 w-96 h-96 rounded-full bg-[#8FC0F4]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-1/4 w-80 h-80 rounded-full bg-[#4C86C4]/20 blur-3xl"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8FC0F4]">
            Our Partnerships
          </p>
          <h2
            className={`${quick.className} mt-3 text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight`}
          >
            Trusted by Businesses Across Nigeria
          </h2>
          <div className="w-14 h-1 rounded-full bg-[#8FC0F4] mx-auto mt-4" />
        </div>
      </div>

      <div className="relative z-10 mt-10 md:mt-12 w-full overflow-hidden">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 flex justify-center gap-5 overflow-hidden">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="w-[180px] sm:w-[210px] h-24 sm:h-28 shrink-0 rounded-2xl bg-white/10 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="relative">
            {/* Soft edge fade overlays */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 z-10 bg-gradient-to-r from-[#1C4672] dark:from-[#132238] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 z-10 bg-gradient-to-l from-[#1C4672] dark:from-[#132238] to-transparent"
            />

            <div className="trusted-marquee-track flex items-center gap-5 sm:gap-6 w-max px-2.5 sm:px-3">
              {marqueeItems.map((image, i) => (
                <div
                  key={`${image.id}-${i}`}
                  className="group w-[180px] sm:w-[210px] h-24 sm:h-28 shrink-0 rounded-2xl bg-white dark:bg-white border border-white/80 dark:border-slate-200/80 shadow-md px-5 py-4 flex items-center justify-center transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-[#8FC0F4]"
                >
                  <img
                    src={image.secureUrl}
                    alt={image.originalFilename || `Partner company ${i + 1}`}
                    className="max-h-14 sm:max-h-16 w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
