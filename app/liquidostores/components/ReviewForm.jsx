"use client";

import React, { useState } from "react";

import { toast } from "react-hot-toast";
import { Star } from "lucide-react";

const ReviewForm = ({ onClose }) => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    if (!phone.trim()) {
      toast.error("Please enter your phone number.");
      return;
    }

    if (!rating) {
      toast.error("Please enter a rating.");
      return;
    }

    if (!review.trim()) {
      toast.error("Please write a review.");
      return;
    }

    try {
      setSubmitting(true);

      const res = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          rating,
          review: review.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to submit review");
      }

      toast.success("Thank you! Your review has been submitted.");

      // Reset form
      setName("");
      setReview("");
      setPhone("");
      setEmail("");
      setRating(0);

      // Close drawer/modal
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error("Error submitting review:", error);
      toast.error("Unable to submit your review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl p-5 md:p-6 shadow-lg">

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Name */}
        <div>
          <label
            htmlFor="review-name"
            className="block text-sm font-semibold text-[#0A1D37] mb-2"
          >
            Your Name
          </label>

          <input
            id="review-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            className="
              w-full
              border
              border-gray-200
              rounded-xl
              px-4
              py-3
              text-sm
              text-black
              outline-none
              focus:border-[#4C86C4]
              focus:ring-2
              focus:ring-[#4C86C4]/20
              transition
            "
          />
        </div>


        {/* Phone */}
        <div>
          <label
            htmlFor="review-phone"
            className="block text-sm font-semibold text-[#0A1D37] mb-2"
          >
            Your Phone
          </label>

          <input
            id="review-phone"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter your phone number"
            className="
              w-full
              border
              border-gray-200
              rounded-xl
              px-4
              py-3
              text-sm
              text-black
              outline-none
              focus:border-[#4C86C4]
              focus:ring-2
              focus:ring-[#4C86C4]/20
              transition
            "
          />
        </div>


        {/* Email */}
        <div>
          <label
            htmlFor="review-email"
            className="block text-sm font-semibold text-[#0A1D37] mb-2"
          >
            Your Email
          </label>

          <input
            id="review-email"
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="
              w-full
              border
              border-gray-200
              rounded-xl
              px-4
              py-3
              text-sm
              text-black
              outline-none
              focus:border-[#4C86C4]
              focus:ring-2
              focus:ring-[#4C86C4]/20
              transition
            "
          />
        </div>


        {/* Review */}
        <div>
          <label
            htmlFor="review-text"
            className="block text-sm font-semibold text-[#0A1D37] mb-2"
          >
            Your Review
          </label>

          <textarea
            id="review-text"
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="Tell us about your experience..."
            rows={5}
            maxLength={500}
            className="
              w-full
              border
              border-gray-200
              rounded-xl
              px-4
              py-3
              text-sm
              text-black
              resize-none
              outline-none
              focus:border-[#4C86C4]
              focus:ring-2
              focus:ring-[#4C86C4]/20
              transition
            "
          />

          <div className="flex justify-end mt-1">
            <span className="text-xs text-gray-400">
              {review.length}/500
            </span>
          </div>
        </div>

        {/* Rating decoration */}
        <div className="flex items-center gap-1 text-[#F5B301]">
         
          <div>

          <label className="block text-sm font-semibold text-[#0A1D37] mb-3">
            Your Rating
          </label>

          <div className="flex items-center gap-2">

            {[1, 2, 3, 4, 5].map((star) => (

              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Give ${star} star${
                  star > 1 ? "s" : ""
                }`}
                className="
                  transition
                  hover:scale-110
                  focus:outline-none
                "
              >

                <Star
                  size={28}
                  fill={
                    star <= rating
                      ? "currentColor"
                      : "none"
                  }
                  className={
                    star <= rating
                      ? "text-[#F5B301]"
                      : "text-gray-300 hover:text-[#F5B301]"
                  }
                />

              </button>

            ))}

            <span className="text-sm text-gray-500 ml-2">
              {rating > 0
                ? `${rating}/5`
                : "Select a rating"}
            </span>

          </div>

        </div>

        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="
            w-full
            bg-[#1C4672]
            hover:bg-[#4C86C4]
            disabled:bg-gray-400
            disabled:cursor-not-allowed
            text-white
            font-semibold
            py-3
            rounded-xl
            shadow-md
            transition
          "
        >
          {submitting ? "Submitting..." : "Submit Review"}
        </button>

      </form>
    </div>
  );
};

export default ReviewForm;