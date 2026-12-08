"use client";

import React, { useEffect, useState } from "react";
import { Quicksand } from "next/font/google";
import { motion } from "framer-motion";
import {
  Droplets,
  Truck,
  ShieldCheck,
  Sparkles,
  Package,
  Heart,
  Star,
  Clock,
  MapPin,
  Users,
  CheckCircle,
  ShoppingBag,
  Home,
  Zap,
  Box,
  Store,
  Award,
  Leaf,
} from "lucide-react";
import { CldImage } from "next-cloudinary";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["600", "700"],
});

/* ============================================================
   ICON MAP
   The admin stores the icon name as a string.
   This converts that string back into a Lucide component.
============================================================ */

const ICON_OPTIONS = {
  Droplets,
  Truck,
  ShieldCheck,
  Sparkles,
  Package,
  Heart,
  Star,
  Clock,
  MapPin,
  Users,
  CheckCircle,
  ShoppingBag,
  Home,
  Zap,
  Box,
  Store,
  Award,
  Leaf,
};

/* ============================================================
   FALLBACK DATA
   Used while Firestore is loading or if no data exists yet.
============================================================ */

const DEFAULT_DATA = {
  about_hero: {
    title: "About Us",

    image: null,

    paragraphOne:
      "At Liquido, we deliver everyday essentials from drinking water and beverages to liquid soaps, wines and perfumes. We bring the products you need together and make getting them easier.",

    paragraphTwo:
      "Our mission is simple: to bring hydration, hygiene, household necessities and lifestyle products right to your doorstep. Whether you're ordering a single pack or making a bulk request, we focus on convenience, competitive prices and consistent quality.",

    paragraphThree:
      "With Liquido, you're choosing convenience, reliability and care. We serve homes, offices and businesses with products designed to fit everyday needs.",
  },

  about_value1: {
    icon: "Droplets",
    title: "Everything Liquid",
    description:
      "From drinking water and beverages to perfumes, soaps and more, we bring liquid essentials together in one place.",
  },

  about_value2: {
    icon: "Truck",
    title: "Delivered With Ease",
    description:
      "We take the stress out of getting what you need by bringing your order directly to your doorstep.",
  },

  about_value3: {
    icon: "ShieldCheck",
    title: "Quality You Can Trust",
    description:
      "We work with trusted suppliers to provide products that meet our standards for quality and reliability.",
  },

  about_promise_label: "Our Promise",

  about_promise_title:
    "Everything Liquid, Delivered with Ease.",

  about_promise_icon: "Sparkles",
};

/* ============================================================
   ABOUT COMPONENT
============================================================ */

const About = () => {
  const [aboutData, setAboutData] = useState(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);

  /* ==========================================================
     FETCH ABOUT DATA
  ========================================================== */

  useEffect(() => {
    let active = true;

    async function fetchAboutInfo() {
      try {
        const res = await fetch("/api/store-info/about_info");
        if (!active) return;

        if (res.ok) {
          const json = await res.json();
          const data = json?.data || {};
          if (Object.keys(data).length > 0) {
            setAboutData({
              about_hero: {
                ...DEFAULT_DATA.about_hero,
                ...(data.about_hero || {}),
              },
              about_value1: {
                ...DEFAULT_DATA.about_value1,
                ...(data.about_value1 || {}),
              },
              about_value2: {
                ...DEFAULT_DATA.about_value2,
                ...(data.about_value2 || {}),
              },
              about_value3: {
                ...DEFAULT_DATA.about_value3,
                ...(data.about_value3 || {}),
              },
              about_promise_label:
                data.about_promise_label ||
                DEFAULT_DATA.about_promise_label,
              about_promise_title:
                data.about_promise_title ||
                DEFAULT_DATA.about_promise_title,
              about_promise_icon:
                data.about_promise_icon ||
                DEFAULT_DATA.about_promise_icon,
            });
          } else {
            setAboutData(DEFAULT_DATA);
          }
        } else {
          setAboutData(DEFAULT_DATA);
        }
      } catch (error) {
        console.error("Error loading About section:", error);
        if (active) setAboutData(DEFAULT_DATA);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchAboutInfo();
    return () => {
      active = false;
    };
  }, []);

  /* ==========================================================
     VALUES
  ========================================================== */

  const values = [
    aboutData.about_value1,
    aboutData.about_value2,
    aboutData.about_value3,
  ];

  /* ==========================================================
     HERO IMAGE
  ========================================================== */

  const heroImage =
    aboutData.about_hero?.image;

  /* ==========================================================
     PROMISE ICON
  ========================================================== */

  const PromiseIcon =
    ICON_OPTIONS[
      aboutData.about_promise_icon
    ] || Sparkles;

  /* ==========================================================
     LOADING SKELETON
  ========================================================== */

  if (loading) {
    return (
      <section
        id="About"
        className="relative bg-white text-black overflow-hidden scroll-mt-20"
      >
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-16 md:py-24">

          <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-8 lg:gap-16">

            <div className="w-full min-h-[300px] md:min-h-[420px] lg:min-h-[400px] rounded-[2rem] bg-gray-100 animate-pulse" />

            <div className="space-y-5">
              <div className="h-5 bg-gray-100 rounded animate-pulse" />
              <div className="h-5 bg-gray-100 rounded animate-pulse" />
              <div className="h-5 bg-gray-100 rounded animate-pulse" />
              <div className="h-5 bg-gray-100 rounded animate-pulse" />
              <div className="h-5 bg-gray-100 rounded animate-pulse" />
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-10">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-56 rounded-2xl bg-gray-100 animate-pulse"
              />
            ))}
          </div>

        </div>
      </section>
    );
  }

  return (
    <section
      id="About"
      className="relative bg-white text-black overflow-hidden scroll-mt-20"
    >
      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-16 md:py-24">

        {/* =====================================================
            INTRO
        ===================================================== */}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-8 lg:gap-16 items-start"
        >

          {/* ===================================================
              HERO IMAGE
          =================================================== */}

          <div className="relative w-full min-h-[300px] md:min-h-[420px] lg:min-h-[400px] rounded-[2rem] overflow-hidden">

            <h2
              className={`
                ${quick.className}
                text-3xl
                md:text-5xl
                relative
                z-10
                md:mt-0
                mt-30
                text-black
                font-bold
                text-center
              `}
            >
              {aboutData.about_hero.title}
            </h2>

            {heroImage?.publicId ? (
              <CldImage
                src={heroImage.publicId}
                alt={
                  aboutData.about_hero.title ||
                  "About Liquido"
                }
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-contain"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                <p className="text-sm">
                  About image coming soon
                </p>
              </div>
            )}

          </div>

          {/* ===================================================
              MAIN COPY
          =================================================== */}

          <div className="text-gray-600 text-sm md:text-base leading-7 md:leading-8">

            <p className="mb-5">
              {aboutData.about_hero.paragraphOne}
            </p>

            <p className="mb-5">
              {aboutData.about_hero.paragraphTwo}
            </p>

            <p>
              {aboutData.about_hero.paragraphThree}
            </p>

          </div>

        </motion.div>

        {/* =====================================================
            VALUES
        ===================================================== */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 md:mt-10">

          {values.map((value, index) => {

            const Icon =
              ICON_OPTIONS[value.icon] ||
              Sparkles;

            return (
              <motion.div
                key={`${value.title}-${index}`}
                initial={{
                  opacity: 0,
                  y: 30,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.1,
                }}
                className="group rounded-2xl bg-[#F5F9FD] border border-transparent hover:border-[#8FC0F4] p-6 md:p-7 transition-all duration-300"
              >

                {/* Icon */}

                <div className="w-12 h-12 rounded-xl bg-[#8FC0F4]/25 text-[#1C4672] flex items-center justify-center mb-5 group-hover:bg-[#1C4672] group-hover:text-white transition-colors duration-300">
                  <Icon size={22} />
                </div>

                {/* Title */}

                <h3
                  className={`${quick.className} text-lg text-[#1C4672] mb-2`}
                >
                  {value.title}
                </h3>

                {/* Description */}

                <p className="text-sm text-gray-500 leading-6">
                  {value.description}
                </p>

              </motion.div>
            );
          })}

        </div>

        {/* =====================================================
            BRAND STATEMENT / PROMISE
        ===================================================== */}

        <motion.div
          initial={{
            opacity: 0,
            scale: 0.97,
          }}
          whileInView={{
            opacity: 1,
            scale: 1,
          }}
          viewport={{
            once: true,
          }}
          transition={{
            duration: 0.7,
          }}
          className="relative overflow-hidden mt-6 md:mt-8 rounded-[2rem] bg-[#1C4672] px-7 py-10 md:px-12 md:py-12"
        >

          {/* Decorative circles */}

          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#4C86C4]/30" />

          <div className="absolute -bottom-28 -left-20 w-72 h-72 rounded-full bg-[#8FC0F4]/10" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-7">

            <div>

              {/* Promise Label */}

              <p
                className={`${quick.className} text-[#8FC0F4] text-xs uppercase tracking-[0.25em] mb-3`}
              >
                {aboutData.about_promise_label}
              </p>

              {/* Promise Title */}

              <h3
                className={`${quick.className} text-2xl md:text-4xl font-bold text-white leading-tight`}
              >
                {aboutData.about_promise_title}
              </h3>

            </div>

            {/* Promise Icon */}

            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0">
              <PromiseIcon size={21} />
            </div>

          </div>

        </motion.div>

      </div>
    </section>
  );
};

export default About;