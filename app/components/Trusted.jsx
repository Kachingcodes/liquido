"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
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

        {loading ? (
          <div className="mt-10 md:mt-12 flex flex-wrap justify-center gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="w-[calc(50%-0.5rem)] sm:w-[200px] lg:w-[215px] h-24 sm:h-28 rounded-2xl bg-white/10 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="mt-10 md:mt-12 flex flex-wrap items-center justify-center gap-4 sm:gap-6"
          >
            {images.map((image, i) => (
              <div
                key={`${image.id}-${i}`}
                className="group w-[calc(50%-0.5rem)] sm:w-[200px] lg:w-[215px] h-24 sm:h-28 rounded-2xl bg-white dark:bg-white border border-white/80 dark:border-slate-200/80 shadow-md px-5 py-4 flex items-center justify-center transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-[#8FC0F4]"
              >
                <img
                  src={image.secureUrl}
                  alt={image.originalFilename || `Partner company ${i + 1}`}
                  className="max-h-14 sm:max-h-16 w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}
