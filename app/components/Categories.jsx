"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Quicksand } from "next/font/google";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const Categories = () => {
  const router = useRouter();

  const [categories, setCategories] = useState([]);
  const [currentCategory, setCurrentCategory] = useState(0);
  const [optionImages, setOptionImages] = useState({});
  const [loading, setLoading] = useState(true);

  /*
   * ---------------------------------------------------------
   * FETCH CATEGORIES + OPTIONS + PRODUCT IMAGES
   * ---------------------------------------------------------
   */
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);

        // ---------------------------------------------------
        // 1. Get active categories
        // ---------------------------------------------------
        const categoriesRef = collection(db, "categories");

        const categoriesQuery = query(
          categoriesRef,
          where("active", "==", true)
        );

        const categoriesSnapshot = await getDocs(categoriesQuery);

        const categoryData = [];

        // ---------------------------------------------------
        // 2. Get options belonging to each category
        // ---------------------------------------------------
        for (const categoryDoc of categoriesSnapshot.docs) {
          const category = {
            id: categoryDoc.id,
            ...categoryDoc.data(),
            items: [],
          };

          const optionsRef = collection(
            db,
            "categories",
            categoryDoc.id,
            "options"
          );

          const optionsSnapshot = await getDocs(optionsRef);

          category.items = optionsSnapshot.docs
            .map((optionDoc) => ({
              id: optionDoc.id,
              ...optionDoc.data(),
            }))
            .filter((option) => option.isVisible !== false);

          categoryData.push(category);
        }

        // ---------------------------------------------------
        // 3. Get products
        // ---------------------------------------------------
        const productsSnapshot = await getDocs(
          collection(db, "products")
        );

        /*
         * We'll create:
         *
         * optionId -> product image
         *
         * Example:
         *
         * {
         *   "fJtffqlOpabjOd7ZEIZV": {
         *      secureUrl: "...",
         *      publicId: "..."
         *   }
         * }
         *
         * This means we only need ONE products query instead
         * of querying products separately for every option.
         */
        const imagesByOption = {};

        productsSnapshot.docs.forEach((productDoc) => {
          const product = productDoc.data();

          const optionId = product?.options?.id;

          if (!optionId) return;

          // Don't overwrite the first product image we find.
          if (imagesByOption[optionId]) return;

          const image = product?.image;

          if (!image) return;

          // New Cloudinary object format
          if (
            typeof image === "object" &&
            image.secureUrl
          ) {
            imagesByOption[optionId] = {
              secureUrl: image.secureUrl,
              publicId: image.publicId || null,
            };

            return;
          }

          // Older string image format
          if (typeof image === "string") {
            imagesByOption[optionId] = {
              secureUrl: image,
              publicId: null,
            };
          }
        });

        setCategories(categoryData);
        setOptionImages(imagesByOption);
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  /*
   * ---------------------------------------------------------
   * CATEGORY NAVIGATION
   * ---------------------------------------------------------
   */

  const handlePrev = () => {
    setCurrentCategory((prev) =>
      prev === 0 ? categories.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setCurrentCategory((prev) =>
      prev === categories.length - 1 ? 0 : prev + 1
    );
  };

  /*
   * ---------------------------------------------------------
   * OPTION CLICK
   * ---------------------------------------------------------
   */

  const handleOptionClick = (category, option) => {
    router.push(
      `/liquidostores?categoryId=${encodeURIComponent(
        category.id
      )}&optionId=${encodeURIComponent(option.id)}`
    );
  };

  /*
   * ---------------------------------------------------------
   * LOADING STATE
   * ---------------------------------------------------------
   */

  if (loading) {
    return (
      <section
        id="Categories"
        className="w-full bg-gray-100 px-4 py-12"
      >
        <h1
          className={`${quick.className} text-3xl md:text-4xl text-center font-extrabold text-[#1C4672]`}
        >
          CATEGORIES
        </h1>

        <div className="flex justify-center mt-10">
          <div className="w-8 h-8 border-4 border-[#4C86C4] border-t-transparent rounded-full animate-spin" />
        </div>
      </section>
    );
  }

  /*
   * ---------------------------------------------------------
   * EMPTY STATE
   * ---------------------------------------------------------
   */

  if (!categories.length) {
    return (
      <section
        id="Categories"
        className="w-full bg-gray-100 px-4 py-12"
      >
        <h1
          className={`${quick.className} text-3xl md:text-4xl text-center font-extrabold text-[#1C4672]`}
        >
          CATEGORIES
        </h1>

        <p className="text-center text-gray-500 mt-6">
          No categories available.
        </p>
      </section>
    );
  }

  const currentGroup = categories[currentCategory];

  return (
    <section
      id="Categories"
      className="w-full bg-gray-100 text-black relative overflow-hidden px-2 py-10 md:py-12"
    >
      {/* =====================================================
          TITLE
      ====================================================== */}
      <h1
        className={`${quick.className} text-3xl md:text-4xl text-center mb-8 md:mb-10 font-extrabold text-[#1C4672]`}
      >
        CATEGORIES
      </h1>

      {/* =====================================================
          CATEGORY HEADER / NAVIGATION
      ====================================================== */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between mb-7 md:mb-9 px-2 md:px-0">

        {/* Previous */}
        <button
          onClick={handlePrev}
          aria-label="Previous category"
          className="
            p-2.5
            md:p-3
            bg-white/80
            hover:bg-white
            backdrop-blur-md
            rounded-full
            shadow-md
            text-[#0a1d37]
            transition
            shrink-0
          "
        >
          <ChevronLeft size={22} />
        </button>

        {/* Category Name */}
        <AnimatePresence mode="wait">
          <motion.h2
            key={currentGroup.id}
            initial={{
              opacity: 0,
              y: 12,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -12,
            }}
            transition={{
              duration: 0.3,
            }}
            className={`
              ${quick.className}
              text-xl
              md:text-3xl
              font-bold
              text-[#0a1d37]
              text-center
              px-4
            `}
          >
            {currentGroup.name}
          </motion.h2>
        </AnimatePresence>

        {/* Next */}
        <button
          onClick={handleNext}
          aria-label="Next category"
          className="
            p-2.5
            md:p-3
            bg-white/80
            hover:bg-white
            backdrop-blur-md
            rounded-full
            shadow-md
            text-[#0a1d37]
            transition
            shrink-0
          "
        >
          <ChevronRight size={22} />
        </button>
      </div>

      {/* =====================================================
          OPTIONS
      ====================================================== */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentGroup.id}
          initial={{
            opacity: 0,
            x: 20,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          exit={{
            opacity: 0,
            x: -20,
          }}
          transition={{
            duration: 0.35,
          }}
          className="w-full max-w-6xl mx-auto"
        >

          {/* =================================================
              DESKTOP
          ================================================== */}
          <div className="
            hidden
            md:grid
            grid-cols-4
            lg:grid-cols-5
            xl:grid-cols-6
            gap-5
          ">
            {currentGroup.items.map((item, index) => {
              const image = optionImages[item.id];

              return (
                <motion.button
                  key={item.id}
                  onClick={() =>
                    handleOptionClick(currentGroup, item)
                  }
                  initial={{
                    opacity: 0,
                    scale: 0.9,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  transition={{
                    duration: 0.3,
                    delay: index * 0.04,
                  }}
                  className="
                    group
                    relative
                    h-[155px]
                    flex
                    flex-col
                    items-center
                    justify-center
                    rounded-2xl
                    bg-gradient-to-br
                    from-white/80
                    via-[#4C86C4]/10
                    to-[#1C4672]/5
                    backdrop-blur-lg
                    border
                    border-white/70
                    shadow-sm
                    hover:shadow-lg
                    hover:-translate-y-1
                    transition-all
                    cursor-pointer
                    overflow-hidden
                  "
                >
                  {/* Image */}
<div className="relative w-24 h-24 mb-2">
  {image?.secureUrl ? (
    <Image
      src={image.secureUrl}
      alt={item.name}
      fill
      sizes="96px"
      className="object-contain"
    />
  ) : (
    <div className="w-full h-full flex items-center justify-center text-[#4C86C4] text-xs text-center">
      No image
    </div>
  )}
</div>

{/* Option Name */}
<span className="text-sm font-semibold text-[#0A1D37] text-center leading-tight px-2">
  {item.name}
</span>
                </motion.button>
              );
            })}
          </div>

          {/* =================================================
              MOBILE
          ================================================== */}
          <div
            className="
              md:hidden
              flex
              gap-4
              overflow-x-auto
              px-4
              pb-4
              snap-x
              snap-mandatory
              scrollbar-hide
            "
          >
            {currentGroup.items.map((item, index) => {
              const image = optionImages[item.id];

              return (
                <motion.button
                  key={item.id}
                  onClick={() =>
                    handleOptionClick(currentGroup, item)
                  }
                  initial={{
                    opacity: 0,
                    scale: 0.9,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  transition={{
                    duration: 0.3,
                    delay: index * 0.04,
                  }}
                  className="
                    group
                    shrink-0
                    snap-start
                    w-[110px]
                    h-[130px]
                    rounded-2xl
                    bg-gradient-to-br
                    from-white/80
                    via-[#4C86C4]/10
                    to-[#1C4672]/5
                    backdrop-blur-lg
                    border
                    border-white/70
                    shadow-sm
                    flex
                    flex-col
                    items-center
                    justify-center
                    p-3
                    cursor-pointer
                    overflow-hidden
                  "
                >
{/* Image */}
<div className="relative w-24 h-24 mb-2">
  {image?.secureUrl ? (
    <Image
      src={image.secureUrl}
      alt={item.name}
      fill
      sizes="96px"
      className="object-contain"
    />
  ) : (
    <div className="w-full h-full flex items-center justify-center text-[#4C86C4] text-xs text-center">
      No image
    </div>
  )}
</div>

{/* Option Name */}
<span className="text-sm font-semibold text-[#0A1D37] text-center leading-tight px-2">
  {item.name}
</span>
                </motion.button>
              );
            })}
          </div>

        </motion.div>
      </AnimatePresence>

      {/* =====================================================
          VIEW MORE
      ====================================================== */}
      <div className="flex justify-center mt-8 md:mt-10">
        <button
          onClick={() => router.push("/shop")}
          className="
            bg-[#1C4672]
            px-4
            py-3
            flex
            items-center
            gap-2
            text-white
            text-sm
            md:text-base
            rounded-lg
            shadow-md
            hover:bg-[#4C86C4]
            transition
          "
        >
          View More
          <ArrowRight size={19} />
        </button>
      </div>
    </section>
  );
};

export default Categories;