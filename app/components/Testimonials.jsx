"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Quicksand } from "next/font/google";
import {
  ArrowBigLeft,
  ArrowBigRight,
  MessageCircle,
  Loader2,
  Star,
} from "lucide-react";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/firebase/firebase";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.4,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: 80 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.5 },
  },
  exit: {
    opacity: 0,
    x: -80,
    transition: { duration: 0.3 },
  },
};

const Testimonials = () => {
  const [testimonials, setTestimonials] = useState([]);
  const [currentReview, setCurrentReview] = useState(0);
  const [loading, setLoading] = useState(true);

  const visibleReviews = 3;

  /*
   * =========================================================
   * FETCH VISIBLE TESTIMONIALS
   * =========================================================
   */

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        setLoading(true);

        const testimonialsQuery = query(
          collection(db, "testimonials"),
          where("approved", "==", true),
          where("isVisible", "==", true)
        );

        const snapshot = await getDocs(testimonialsQuery);

        const testimonialData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        /*
         * Sort newest first.
         */
        testimonialData.sort((a, b) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;

          return dateB - dateA;
        });

        setTestimonials(testimonialData);
      } catch (error) {
        console.error(
          "Error fetching testimonials:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTestimonials();
  }, []);

  /*
   * =========================================================
   * NEXT
   * =========================================================
   */

  const nextReview = () => {
    if (testimonials.length <= visibleReviews) return;

    setCurrentReview((prev) => {
      const next = prev + visibleReviews;

      return next >= testimonials.length ? 0 : next;
    });
  };

  /*
   * =========================================================
   * PREVIOUS
   * =========================================================
   */

  const prevReview = () => {
    if (testimonials.length <= visibleReviews) return;

    setCurrentReview((prev) => {
      const previous = prev - visibleReviews;

      return previous < 0
        ? Math.max(
            0,
            testimonials.length - visibleReviews
          )
        : previous;
    });
  };

  /*
   * =========================================================
   * CURRENT TESTIMONIALS
   * =========================================================
   */

  const visibleTestimonials = testimonials.slice(
    currentReview,
    currentReview + visibleReviews
  );

  /*
   * =========================================================
   * LOADING
   * =========================================================
   */

  if (loading) {
    return (
      <section
        id="Testimonials"
        className="
          w-full
          flex
          justify-center
          items-center
          bg-white
          text-black
          px-8
          py-12
          md:py-16
        "
      >
        <Loader2
          size={30}
          className="animate-spin text-[#1C4672]"
        />
      </section>
    );
  }

  /*
   * =========================================================
   * NO VISIBLE TESTIMONIALS
   * =========================================================
   */

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section
      id="Testimonials"
      className="
        w-full
        flex
        justify-center
        items-start
        bg-white
        text-black
        relative
        overflow-hidden
        px-8
        py-8
        md:py-16
      "
    >
      <div
        className="
          flex
          w-full
          max-w-7xl
          flex-col
          md:flex-row
          items-start
          justify-between
          gap-6
          lg:gap-10
        "
      >

        {/* =====================================================
            LEFT SECTION
        ====================================================== */}

        <div
          className="
            w-full
            md:w-1/4
            flex
            flex-col
            gap-4
            md:items-start
            items-center
          "
        >
          <h1
            className={`
              ${quick.className}
              text-3xl
              md:text-4xl
              text-center
              md:text-left
            `}
          >
            What Our Customers Are Saying
          </h1>

          {/* Desktop Controls */}

          {testimonials.length > visibleReviews && (
            <div
              className="
                hidden
                md:flex
                flex-row
                gap-3
                text-black
                items-center
                justify-center
              "
            >
              <ArrowBigLeft
                onClick={prevReview}
                className="
                  cursor-pointer
                  hover:scale-110
                  transition
                  hover:text-[#1C4672]
                "
              />

              <MessageCircle />
              <MessageCircle />
              <MessageCircle />

              <ArrowBigRight
                onClick={nextReview}
                className="
                  cursor-pointer
                  hover:scale-110
                  transition
                  hover:text-[#1C4672]
                "
              />
            </div>
          )}
        </div>

        {/* =====================================================
            TESTIMONIALS GRID
        ====================================================== */}

        <motion.div
          className="
            grid
            grid-cols-1
            md:grid-cols-3
            gap-5
            md:gap-8
            lg:gap-12
            flex-1
          "
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          key={currentReview}
        >
          <AnimatePresence mode="wait">

            {visibleTestimonials.map((test) => {

              // Make sure rating is a valid number between 0 and 5
              const rating = Math.min(
                5,
                Math.max(0, Number(test.rating) || 0)
              );

              return (
                <motion.div
                  key={test.id}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="
                    flex
                    flex-col
                    rounded-2xl
                    overflow-hidden
                    shadow-md
                    shadow-[#000000]/40
                    min-h-[170px]
                    md:min-h-[240px]
                  "
                >

                  {/* =================================================
                      REVIEW
                  ================================================== */}

                  <div
                    className="
                      text-black
                      p-4
                      md:p-5
                      text-center
                      flex-grow
                      text-sm
                      md:text-md
                    "
                  >

                    {/* REVIEW TEXT */}

                    <p className="italic leading-relaxed">
                      {test.review}
                    </p>

                  </div>

                    {/* =================================================
                        CUSTOMER + RATING
                    ================================================= */}

                    <div
                    className="
                        bg-[#4C86C4]
                        text-black
                        flex
                        flex-row
                        items-center
                        justify-between
                        gap-3
                        p-3
                        md:p-4
                    "
                    >
                    {/* CUSTOMER NAME */}

                    <p className="font-semibold text-md">
                        {test.name}
                    </p>

                    {/* STARS */}

                    <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            size={15}
                            fill={
                            star <= (Number(test.rating) || 0)
                                ? "currentColor"
                                : "none"
                            }
                            className={
                            star <= (Number(test.rating) || 0)
                                ? "text-[#F5B301]"
                                : "text-white/40"
                            }
                        />
                        ))}
                    </div>
                    </div>

                </motion.div>
              );
            })}

          </AnimatePresence>
        </motion.div>

        {/* =====================================================
            MOBILE CONTROLS
        ====================================================== */}

        {testimonials.length > visibleReviews && (
          <div
            className="
              md:hidden
              flex
              flex-row
              w-full
              text-black
              items-center
              justify-evenly
              mb-10
            "
          >
            <ArrowBigLeft
              onClick={prevReview}
              className="
                cursor-pointer
                hover:scale-110
                transition
                hover:text-[#1C4672]
              "
            />

            <MessageCircle />
            <MessageCircle />
            <MessageCircle />

            <ArrowBigRight
              onClick={nextReview}
              className="
                cursor-pointer
                hover:scale-110
                transition
                hover:text-[#1C4672]
              "
            />

          </div>
        )}

      </div>
    </section>
  );
};

export default Testimonials;