"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Quicksand } from "next/font/google";
import { ChevronLeft, ChevronRight, Loader2, Quote, Star } from "lucide-react";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const VISIBLE_REVIEWS = 3;

const Testimonials = () => {
  const [testimonials, setTestimonials] = useState([]);
  const [currentReview, setCurrentReview] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/testimonials");
        if (res.ok) {
          const json = await res.json();
          setTestimonials(json.testimonials || []);
        }
      } catch (error) {
        console.error("Error fetching testimonials:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTestimonials();
  }, []);

  const totalPages = Math.max(1, Math.ceil(testimonials.length / VISIBLE_REVIEWS));
  const currentPage = Math.floor(currentReview / VISIBLE_REVIEWS);

  const nextReview = () => {
    if (testimonials.length <= VISIBLE_REVIEWS) return;
    setCurrentReview((prev) => {
      const next = prev + VISIBLE_REVIEWS;
      return next >= testimonials.length ? 0 : next;
    });
  };

  const prevReview = () => {
    if (testimonials.length <= VISIBLE_REVIEWS) return;
    setCurrentReview((prev) => {
      const previous = prev - VISIBLE_REVIEWS;
      return previous < 0
        ? Math.max(0, (totalPages - 1) * VISIBLE_REVIEWS)
        : previous;
    });
  };

  const visibleTestimonials = testimonials.slice(
    currentReview,
    currentReview + VISIBLE_REVIEWS
  );

  if (loading) {
    return (
      <section
        id="Testimonials"
        className="w-full flex justify-center items-center bg-white dark:bg-[#111C2E] px-6 py-16 md:py-24 transition-colors"
      >
        <Loader2
          size={30}
          className="animate-spin text-[#1C4672] dark:text-[#8FC0F4]"
        />
      </section>
    );
  }

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section
      id="Testimonials"
      className="w-full bg-white dark:bg-[#111C2E] text-[#0A1D37] dark:text-white py-16 md:py-24 overflow-hidden transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="text-center md:text-left max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4C86C4] dark:text-[#8FC0F4]">
              Customer Reviews
            </p>
            <h2
              className={`${quick.className} mt-2.5 text-3xl sm:text-4xl font-bold text-[#0A1D37] dark:text-white leading-tight`}
            >
              What Our Customers Are Saying
            </h2>
          </div>

          {testimonials.length > VISIBLE_REVIEWS && (
            <div className="flex items-center justify-center gap-3 shrink-0">
              <button
                type="button"
                onClick={prevReview}
                aria-label="Previous testimonials"
                className="w-11 h-11 rounded-full bg-[#F4F8FC] hover:bg-[#1C4672] text-[#1C4672] hover:text-white dark:bg-[#18263E] dark:text-white dark:hover:bg-[#4C86C4] border border-slate-200/80 dark:border-[#243958] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={nextReview}
                aria-label="Next testimonials"
                className="w-11 h-11 rounded-full bg-[#F4F8FC] hover:bg-[#1C4672] text-[#1C4672] hover:text-white dark:bg-[#18263E] dark:text-white dark:hover:bg-[#4C86C4] border border-slate-200/80 dark:border-[#243958] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </div>

        {/* Three Responsive Testimonial Cards */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentReview}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.3 }}
            className="mt-10 md:mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8"
          >
            {visibleTestimonials.map((test) => {
              const rating = Math.min(5, Math.max(0, Number(test.rating) || 0));
              const initial = (test.name || "L").trim().charAt(0).toUpperCase();
              const companyLabel =
                test.company || test.organization || "Verified Customer";

              return (
                <article
                  key={test.id}
                  className="group rounded-2xl bg-[#F8FBFE] dark:bg-[#18263E] border border-slate-200/80 dark:border-[#243958] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-6 sm:p-8 flex flex-col justify-between min-w-0"
                >
                  {/* Rating + Quote Mark */}
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`${rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={16}
                          fill={star <= rating ? "currentColor" : "none"}
                          className={
                            star <= rating
                              ? "text-[#F5B301]"
                              : "text-slate-300 dark:text-slate-600"
                          }
                        />
                      ))}
                    </div>

                    <Quote
                      size={24}
                      aria-hidden="true"
                      className="text-[#4C86C4]/30 dark:text-[#8FC0F4]/25 shrink-0"
                    />
                  </div>

                  {/* Review Copy */}
                  <p className="mt-5 mb-7 flex-grow text-slate-700 dark:text-slate-200 text-[15px] sm:text-base leading-relaxed">
                    &ldquo;{test.review}&rdquo;
                  </p>

                  {/* Customer Name & Company */}
                  <div className="pt-5 border-t border-slate-200/80 dark:border-[#243958] flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-[#1C4672] dark:bg-[#4C86C4] text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[#0A1D37] dark:text-white text-sm sm:text-base truncate">
                        {test.name}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                        {companyLabel}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Pagination Dots */}
        {testimonials.length > VISIBLE_REVIEWS && (
          <div className="mt-8 flex items-center justify-center gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentReview(idx * VISIBLE_REVIEWS)}
                aria-label={`View testimonials page ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === currentPage
                    ? "w-8 bg-[#1C4672] dark:bg-[#8FC0F4]"
                    : "w-2.5 bg-slate-300 dark:bg-slate-600 hover:bg-[#4C86C4]"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Testimonials;
