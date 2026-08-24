"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Star,
  ArrowLeft,
  Plus,
  Loader2,
} from "lucide-react";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/firebase/firebase";
import ReviewForm from "./ReviewForm";

const Reviews = ({ open, onClose }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Controls whether the portal exists
  const [mounted, setMounted] = useState(false);

  // Controls the drawer animation
  const [isVisible, setIsVisible] = useState(false);

  /*
   * =========================================================
   * MOUNT PORTAL
   * =========================================================
   */

  useEffect(() => {
    if (open) {
      setMounted(true);

      // Allow the browser to render the drawer
      // in its initial position before animating it in.
      requestAnimationFrame(() => {
        setIsVisible(true);
      });
    } else {
      // Start closing animation
      setIsVisible(false);

      // Remove from DOM after animation finishes
      const timer = setTimeout(() => {
        setMounted(false);
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [open]);

  /*
   * =========================================================
   * FETCH REVIEWS
   * =========================================================
   */

  const fetchReviews = async () => {
    try {
      setLoading(true);

      const reviewsQuery = query(
        collection(db, "testimonials"),
        where("approved", "==", true),
        where("isVisible", "==", true)
      );

      const snapshot = await getDocs(reviewsQuery);

      const reviewData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      /*
       * Sort newest first.
       *
       * Done here instead of using orderBy()
       * so Firestore does not require a composite index.
       */
      reviewData.sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;

        return dateB - dateA;
      });

      setReviews(reviewData);
    } catch (error) {
      console.error("Error fetching reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  /*
   * =========================================================
   * LOAD REVIEWS WHEN DRAWER OPENS
   * =========================================================
   */

  useEffect(() => {
    if (!open) return;

    fetchReviews();
  }, [open]);

  /*
   * =========================================================
   * AFTER REVIEW SUBMISSION
   * =========================================================
   */

  const handleReviewSubmitted = async () => {
    setShowForm(false);

    await fetchReviews();
  };

  /*
   * =========================================================
   * CLOSE DRAWER
   * =========================================================
   */

  const handleClose = () => {
    setShowForm(false);
    onClose();
  };

  /*
   * =========================================================
   * DON'T RENDER UNTIL PORTAL IS READY
   * =========================================================
   */

  if (!mounted) return null;

  return createPortal(
    <>
      {/* =====================================================
          BACKDROP
      ====================================================== */}

      <div
        onClick={handleClose}
        className={`
          fixed
          inset-0
          w-screen
          h-screen
          bg-black/50
          backdrop-blur-sm
          z-[999]
          transition-opacity
          duration-300
          ease-out
          ${isVisible ? "opacity-100" : "opacity-0"}
        `}
      />

      {/* =====================================================
          DRAWER
      ====================================================== */}

      <div
        className={`
          fixed
          top-0
          right-0
          bottom-0
          h-screen
          w-full
          sm:w-[420px]
          bg-white
          z-[1000]
          shadow-2xl
          flex
          flex-col
          transform
          transition-transform
          duration-300
          ease-out
          ${isVisible ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {/* ===================================================
            HEADER
        ==================================================== */}

        <div className="flex items-center justify-between px-5 py-5 border-b">

          <div className="flex items-center gap-3">

            {showForm && (
              <button
                onClick={() => setShowForm(false)}
                className="
                  p-2
                  rounded-full
                  hover:bg-gray-100
                  transition
                  text-gray-600
                "
                aria-label="Back to reviews"
              >
                <ArrowLeft size={20} />
              </button>
            )}

            <div>

              <h2 className="text-xl font-bold text-[#1C4672]">
                {showForm ? "Leave a Review" : "Reviews"}
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                {showForm
                  ? "Tell us about your experience with Liquido Stores"
                  : "See what our customers have to say"}
              </p>

            </div>

          </div>

          <button
            onClick={handleClose}
            className="
              p-2
              rounded-full
              hover:bg-gray-100
              transition
              text-gray-600
            "
            aria-label="Close reviews"
          >
            <X size={22} />
          </button>

        </div>

        {/* ===================================================
            ADD REVIEW FORM
        ==================================================== */}

        {showForm ? (

          <div className="flex-1 overflow-y-auto p-5">

            <ReviewForm
              onClose={handleReviewSubmitted}
            />

          </div>

        ) : (

          <>
            {/* =================================================
                ADD REVIEW BUTTON
            ================================================== */}

            <div className="px-5 pt-5">

              <button
                onClick={() => setShowForm(true)}
                className="
                  w-full
                  flex
                  items-center
                  justify-center
                  gap-2
                  bg-[#1C4672]
                  hover:bg-[#4C86C4]
                  text-white
                  font-semibold
                  py-3
                  rounded-xl
                  shadow-md
                  transition
                "
              >
                <Plus size={19} />

                Add Your Own Review
              </button>

            </div>

            {/* =================================================
                REVIEWS
            ================================================== */}

            <div className="flex-1 overflow-y-auto p-5">

              {loading ? (

                <div className="flex flex-col items-center justify-center h-full">

                  <Loader2
                    size={30}
                    className="animate-spin text-[#4C86C4]"
                  />

                  <p className="text-sm text-gray-500 mt-3">
                    Loading reviews...
                  </p>

                </div>

              ) : reviews.length === 0 ? (

                /* =============================================
                    EMPTY STATE
                ============================================== */

                <div className="flex flex-col items-center justify-center text-center h-full">

                  <div
                    className="
                      w-16
                      h-16
                      rounded-full
                      bg-[#8FC0F4]/20
                      flex
                      items-center
                      justify-center
                      mb-4
                    "
                  >
                    <Star
                      size={30}
                      className="text-[#4C86C4]"
                    />
                  </div>

                  <h3 className="text-lg font-semibold text-[#1C4672]">
                    No Reviews Yet
                  </h3>

                  <p className="text-sm text-gray-500 mt-2 max-w-[280px]">
                    Be the first to share your experience
                    with Liquido Stores.
                  </p>

                </div>

              ) : (

                /* =============================================
                    REVIEW LIST
                ============================================== */

                <div className="space-y-4">

                  {reviews.map((review) => (

                    <div
                      key={review.id}
                      className="
                        bg-gray-50
                        border
                        border-gray-100
                        rounded-2xl
                        p-4
                        shadow-sm
                      "
                    >

                      {/* Reviewer */}

                      <div>

                        <h3 className="text-sm font-bold text-[#1C4672]">
                          {review.name}
                        </h3>

                        {/* Rating */}

                    <div className="flex items-center gap-0.5 mt-1">

                    {[1, 2, 3, 4, 5].map((star) => (

                        <Star
                        key={star}
                        size={13}
                        fill={
                            star <= (review.rating || 0)
                            ? "currentColor"
                            : "none"
                        }
                        className={
                            star <= (review.rating || 0)
                            ? "text-[#F5B301]"
                            : "text-gray-300"
                        }
                        />

                    ))}

                    </div>

                      </div>

                      {/* Review Text */}

                      <p className="text-sm text-gray-600 leading-relaxed mt-4">
                        {review.review}
                      </p>

                      {/* Date */}

                      {review.createdAt?.toDate && (

                        <p className="text-xs text-gray-400 mt-3">

                          {review.createdAt
                            .toDate()
                            .toLocaleDateString("en-NG", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}

                        </p>

                      )}

                    </div>

                  ))}

                </div>

              )}

            </div>
          </>

        )}

      </div>
    </>,
    document.body
  );
};

export default Reviews;