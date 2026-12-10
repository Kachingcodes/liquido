"use client";

import React, { useEffect, useRef, useState } from "react";

import {
  MoreVertical,
  Pencil,
  Trash2,
  X,
  Check,
  Ban,
  Loader2,
  User,
  Phone,
  Mail,
  MessageSquare,
  CalendarDays,
  Star,
} from "lucide-react";

import toast from "react-hot-toast";
import { RequirePagePermission } from "../components/AccessGuard";
import { useAdminAuth } from "../context/AdminAuthContext";
import { useBodyScrollLock } from "@/app/hooks/useBodyScrollLock";

const TestimonialsContent = () => {
  const { can } = useAdminAuth();
  const canApprove = can("testimonials", "approve");
  const canManageVisibility = can("testimonials", "manage");
  const canDelete = can("testimonials", "delete");

  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [testimonialToDelete, setTestimonialToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedTestimonial, setSelectedTestimonial] =
    useState(null);

  useBodyScrollLock(Boolean(selectedTestimonial));

  const [menuOpen, setMenuOpen] = useState(null);

  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
    openUp: false,
  });

  const [updating, setUpdating] = useState(false);

  const menuRef = useRef(null);

  /*
   * =========================================================
   * FETCH TESTIMONIALS
   * =========================================================
   */

  const fetchTestimonials = async () => {
    try {
      setLoading(true);

      const res = await fetch("/api/admin/testimonials", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to fetch testimonials");
      }

      const data = await res.json();
      setTestimonials(Array.isArray(data.testimonials) ? data.testimonials : []);
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      toast.error("Unable to load testimonials.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  /*
   * =========================================================
   * CLOSE MENU WHEN CLICKING OUTSIDE
   * =========================================================
   */

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(null);
      }
    };

    if (menuOpen) {
      document.addEventListener(
        "mousedown",
        handleClickOutside
      );
    }

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, [menuOpen]);

  /*
   * =========================================================
   * CLOSE MENU ON SCROLL / RESIZE
   * =========================================================
   */

  useEffect(() => {
    if (!menuOpen) return;

    const closeMenu = () => {
      setMenuOpen(null);
    };

    window.addEventListener("scroll", closeMenu, true);
    window.addEventListener("resize", closeMenu);

    return () => {
      window.removeEventListener("scroll", closeMenu, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [menuOpen]);

  /*
   * =========================================================
   * OPEN FLOATING MENU
   * =========================================================
   */

  const handleMenuOpen = (event, testimonialId) => {
    event.stopPropagation();

    const buttonRect =
      event.currentTarget.getBoundingClientRect();

    const menuWidth = 160;
    const menuHeight = 95;
    const spacing = 8;

    const spaceBelow =
      window.innerHeight - buttonRect.bottom;

    const openUp =
      spaceBelow < menuHeight + spacing;

    let left =
      buttonRect.right - menuWidth;

    if (left < 8) {
      left = 8;
    }

    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8;
    }

    const top = openUp
      ? buttonRect.top - menuHeight - spacing
      : buttonRect.bottom + spacing;

    setMenuPosition({
      top,
      left,
      openUp,
    });

    setMenuOpen((current) =>
      current === testimonialId
        ? null
        : testimonialId
    );
  };

  /*
   * =========================================================
   * TOGGLE VISIBILITY
   * =========================================================
   */

  const handleVisibilityToggle = async (testimonial) => {
    /*
     * A testimonial MUST be approved before its
     * visibility can be changed.
     */

    if (!testimonial.approved) {
      toast.error(
        "This testimonial must be accepted before it can be made visible."
      );
      return;
    }

    try {
      const newVisibility = !testimonial.isVisible;

      const res = await fetch(`/api/admin/testimonials/${testimonial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: newVisibility }),
      });
      if (!res.ok) {
        throw new Error("Unable to update visibility");
      }

      setTestimonials((prev) =>
        prev.map((item) =>
          item.id === testimonial.id
            ? {
                ...item,
                isVisible: newVisibility,
              }
            : item
        )
      );

      /*
       * Also update the drawer if the same testimonial
       * is currently open.
       */

      setSelectedTestimonial((current) =>
        current?.id === testimonial.id
          ? {
              ...current,
              isVisible: newVisibility,
            }
          : current
      );

      toast.success(
        newVisibility
          ? "Testimonial is now visible."
          : "Testimonial has been hidden."
      );
    } catch (error) {
      console.error(
        "Error updating visibility:",
        error
      );

      toast.error("Unable to update visibility.");
    }
  };

  /*
   * =========================================================
   * APPROVE TESTIMONIAL
   * =========================================================
   */

  const handleApprove = async () => {
    if (!selectedTestimonial) return;

    try {
      setUpdating(true);

      const res = await fetch(`/api/admin/testimonials/${selectedTestimonial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true, isVisible: true }),
      });
      if (!res.ok) {
        throw new Error("Unable to approve testimonial");
      }

      const updatedTestimonial = {
        ...selectedTestimonial,
        approved: true,
        isVisible: true,
      };

      setTestimonials((prev) =>
        prev.map((item) =>
          item.id === selectedTestimonial.id
            ? updatedTestimonial
            : item
        )
      );

      setSelectedTestimonial(null);

      toast.success("Testimonial approved.");
    } catch (error) {
      console.error(
        "Error approving testimonial:",
        error
      );

      toast.error("Unable to approve testimonial.");
    } finally {
      setUpdating(false);
    }
  };

  /*
   * =========================================================
   * REJECT TESTIMONIAL
   * =========================================================
   */

  const handleReject = async () => {
    if (!selectedTestimonial) return;

    try {
      setUpdating(true);

      const res = await fetch(`/api/admin/testimonials/${selectedTestimonial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: false, isVisible: false }),
      });
      if (!res.ok) {
        throw new Error("Unable to reject testimonial");
      }

      setTestimonials((prev) =>
        prev.map((item) =>
          item.id === selectedTestimonial.id
            ? {
                ...item,
                approved: false,
                isVisible: false,
              }
            : item
        )
      );

      setSelectedTestimonial(null);

      toast.success("Testimonial rejected.");
    } catch (error) {
      console.error(
        "Error rejecting testimonial:",
        error
      );

      toast.error("Unable to reject testimonial.");
    } finally {
      setUpdating(false);
    }
  };

  /*
   * =========================================================
   * DELETE TESTIMONIAL
   * =========================================================
   */

  const handleDelete = async () => {
  if (!testimonialToDelete) return;

  try {
    setDeleting(true);

    const res = await fetch(`/api/admin/testimonials/${testimonialToDelete.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw new Error("Unable to delete testimonial");
    }

    setTestimonials((prev) =>
      prev.filter(
        (item) =>
          item.id !== testimonialToDelete.id
      )
    );

    setTestimonialToDelete(null);
    setMenuOpen(null);

    toast.success("Testimonial deleted.");
  } catch (error) {
    console.error(
      "Error deleting testimonial:",
      error
    );

    toast.error("Unable to delete testimonial.");
  } finally {
    setDeleting(false);
  }
};

  /*
   * =========================================================
   * FORMAT DATE
   * =========================================================
   */

  const formatDate = (timestamp) => {
    if (!timestamp) return "—";
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString(
      "en-NG",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    );
  };

  /*
   * =========================================================
   * STAR DISPLAY
   * =========================================================
   */

  const StarRating = ({
    rating = 0,
    size = 15,
  }) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            fill={
              star <= rating
                ? "currentColor"
                : "none"
            }
            className={
              star <= rating
                ? "text-[#F5B301]"
                : "text-gray-300"
            }
          />
        ))}
      </div>
    );
  };

  /*
   * =========================================================
   * LOADING
   * =========================================================
   */

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] px-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2
            size={30}
            className="animate-spin text-[#1C4672]"
          />

          <p className="text-sm text-gray-500 text-center">
            Loading testimonials...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">

      {/* =====================================================
          PAGE HEADER
      ====================================================== */}

      <div className="mb-5 sm:mb-6">

        <h1 className="text-xl sm:text-2xl font-bold text-[#1C4672]">
          Testimonials
        </h1>

        <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-2xl">
          Manage customer testimonials and control which
          ones appear on the website.
        </p>

      </div>

      {/* =====================================================
          DESKTOP TABLE
      ====================================================== */}

      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-100">

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px]">

            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">

                <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase">
                  Name
                </th>

                <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase">
                  Phone
                </th>

                <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase">
                  Email
                </th>

                <th className="text-center px-5 py-4 text-xs font-semibold text-gray-500 uppercase">
                  Stars
                </th>

                <th className="text-center px-5 py-4 text-xs font-semibold text-gray-500 uppercase">
                  Visible
                </th>

                <th className="text-center px-5 py-4 text-xs font-semibold text-gray-500 uppercase">
                  Actions
                </th>

              </tr>
            </thead>

            <tbody>

              {testimonials.length === 0 ? (

                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-12 text-center"
                  >
                    <MessageSquare
                      size={35}
                      className="mx-auto text-gray-300 mb-3"
                    />

                    <p className="text-gray-500">
                      No testimonials yet.
                    </p>
                  </td>
                </tr>

              ) : (

                testimonials.map((testimonial) => (

                  <tr
                    key={testimonial.id}
                    className="
                      border-b
                      border-gray-100
                      last:border-b-0
                      hover:bg-gray-50/50
                      transition
                    "
                  >

                    {/* NAME */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div
                          className="
                            w-9
                            h-9
                            rounded-full
                            bg-[#8FC0F4]/20
                            flex
                            items-center
                            justify-center
                            shrink-0
                          "
                        >
                          <User
                            size={17}
                            className="text-[#1C4672]"
                          />
                        </div>

                        <div className="min-w-0">

                          <p className="font-semibold text-sm text-[#1C4672] truncate max-w-[180px]">
                            {testimonial.name || "—"}
                          </p>

                          <p className="text-xs text-gray-400">
                            {formatDate(
                              testimonial.createdAt
                            )}
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* PHONE */}

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {testimonial.phone || "—"}
                    </td>

                    {/* EMAIL */}

                    <td className="px-5 py-4 text-sm text-gray-600 max-w-[220px]">
                      <span className="block truncate">
                        {testimonial.email || "—"}
                      </span>
                    </td>

                    {/* STARS */}

                    <td className="px-5 py-4">

                      <div className="flex justify-center">
                        <StarRating
                          rating={testimonial.rating || 0}
                        />
                      </div>

                    </td>

                    {/* VISIBILITY */}

                    <td className="px-5 py-4">

                      <div className="flex justify-center">

                        <button
                          type="button"
                          disabled={!testimonial.approved || !canManageVisibility}
                          onClick={() => {
                            if (!canManageVisibility) return;
                            handleVisibilityToggle(
                              testimonial
                            );
                          }}
                          className={`
                            relative
                            w-12
                            h-6
                            rounded-full
                            transition-all
                            duration-200
                            ${
                              testimonial.approved && canManageVisibility
                                ? testimonial.isVisible
                                  ? "bg-[#1C4672] cursor-pointer"
                                  : "bg-gray-300 cursor-pointer"
                                : "bg-gray-200 cursor-not-allowed opacity-60"
                            }
                          `}
                          aria-label={
                            !testimonial.approved
                              ? "Testimonial must be accepted first"
                              : testimonial.isVisible
                              ? "Hide testimonial"
                              : "Show testimonial"
                          }
                        >

                          <span
                            className={`
                              absolute
                              top-1
                              w-4
                              h-4
                              bg-white
                              rounded-full
                              shadow-sm
                              transition-transform
                              duration-200
                              ${
                                testimonial.approved &&
                                testimonial.isVisible
                                  ? "-translate-x-5"
                                  : "translate-x-1"
                              }
                            `}
                          />

                        </button>

                      </div>

                    </td>

                    {/* ACTIONS */}

                    <td className="px-5 py-4">

                      <div className="flex justify-center">

                        <button
                          type="button"
                          onClick={(event) =>
                            handleMenuOpen(
                              event,
                              testimonial.id
                            )
                          }
                          className="
                            p-2
                            rounded-lg
                            hover:bg-gray-100
                            text-gray-500
                            transition
                          "
                          aria-label="Open testimonial actions"
                        >
                          <MoreVertical size={19} />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))
              )}

            </tbody>

          </table>

        </div>

      </div>

      {/* =====================================================
          MOBILE CARDS
      ====================================================== */}

      <div className="md:hidden space-y-4">

        {testimonials.length === 0 ? (

          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">

            <MessageSquare
              size={35}
              className="mx-auto text-gray-300 mb-3"
            />

            <p className="text-sm text-gray-500">
              No testimonials yet.
            </p>

          </div>

        ) : (

          testimonials.map((testimonial) => (

            <div
              key={testimonial.id}
              className="
                bg-white
                rounded-2xl
                border
                border-gray-100
                shadow-sm
                p-4
              "
            >

              {/* TOP */}

              <div className="flex items-start justify-between gap-3">

                <div className="flex items-center gap-3 min-w-0">

                  <div
                    className="
                      w-10
                      h-10
                      rounded-full
                      bg-[#8FC0F4]/20
                      flex
                      items-center
                      justify-center
                      shrink-0
                    "
                  >
                    <User
                      size={18}
                      className="text-[#1C4672]"
                    />
                  </div>

                  <div className="min-w-0">

                    <p className="font-semibold text-sm text-[#1C4672] truncate">
                      {testimonial.name || "—"}
                    </p>

                    <p className="text-xs text-gray-400">
                      {formatDate(
                        testimonial.createdAt
                      )}
                    </p>

                  </div>

                </div>

                {/* MENU BUTTON */}

                <button
                  type="button"
                  onClick={(event) =>
                    handleMenuOpen(
                      event,
                      testimonial.id
                    )
                  }
                  className="
                    p-2
                    rounded-lg
                    hover:bg-gray-100
                    text-gray-500
                    transition
                    shrink-0
                  "
                  aria-label="Open testimonial actions"
                >
                  <MoreVertical size={19} />
                </button>

              </div>

              {/* STAR + STATUS */}

              <div className="mt-4 flex items-center justify-between gap-3">

                <StarRating
                  rating={testimonial.rating || 0}
                />

                <span
                  className={`
                    text-[11px]
                    font-semibold
                    px-2.5
                    py-1
                    rounded-full
                    whitespace-nowrap
                    ${
                      testimonial.approved
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                    }
                  `}
                >
                  {testimonial.approved
                    ? "Approved"
                    : "Pending"}
                </span>

              </div>

              {/* CONTACT DETAILS */}

              <div className="mt-4 space-y-2">

                <div className="flex items-center gap-2 text-xs text-gray-500 min-w-0">
                  <Phone
                    size={14}
                    className="shrink-0"
                  />

                  <span className="truncate">
                    {testimonial.phone || "—"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-500 min-w-0">
                  <Mail
                    size={14}
                    className="shrink-0"
                  />

                  <span className="truncate">
                    {testimonial.email || "—"}
                  </span>
                </div>

              </div>

              {/* REVIEW PREVIEW */}

              <div className="mt-4">

                <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">
                  {testimonial.review || "—"}
                </p>

              </div>

              {/* BOTTOM */}

              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">

                <div>

                  <p className="text-[10px] uppercase font-semibold text-gray-400 mb-1">
                    Visibility
                  </p>

                  <button
                    type="button"
                    disabled={!testimonial.approved || !canManageVisibility}
                    onClick={() => {
                      if (!canManageVisibility) return;
                      handleVisibilityToggle(
                        testimonial
                      );
                    }}
                    className={`
                      relative
                      w-12
                      h-6
                      rounded-full
                      transition-all
                      duration-200
                      ${
                        testimonial.approved && canManageVisibility
                          ? testimonial.isVisible
                            ? "bg-[#1C4672]"
                            : "bg-gray-300"
                          : "bg-gray-200 opacity-60 cursor-not-allowed"
                      }
                    `}
                    aria-label={
                      !testimonial.approved
                        ? "Testimonial must be accepted first"
                        : testimonial.isVisible
                        ? "Hide testimonial"
                        : "Show testimonial"
                    }
                  >

                    <span
                      className={`
                        absolute
                        top-1
                        w-4
                        h-4
                        bg-white
                        rounded-full
                        shadow-sm
                        transition-transform
                        duration-200
                        ${
                          testimonial.approved &&
                          testimonial.isVisible
                            ? "-translate-x-5"
                            : "translate-x-1"
                        }
                      `}
                    />

                  </button>

                </div>

                <div className="text-right">

                  <p className="text-[10px] uppercase font-semibold text-gray-400 mb-1">
                    Status
                  </p>

                  <p
                    className={`
                      text-xs
                      font-semibold
                      ${
                        testimonial.isVisible
                          ? "text-[#1C4672]"
                          : "text-gray-400"
                      }
                    `}
                  >
                    {testimonial.isVisible
                      ? "Visible"
                      : "Hidden"}
                  </p>

                </div>

              </div>

            </div>

          ))
        )}

      </div>

      {/* =====================================================
          FLOATING 3-DOT MENU
      ====================================================== */}

      {menuOpen && (

        <div
          ref={menuRef}
          className="
            fixed
            z-[9999]
            w-40
            bg-white
            rounded-xl
            shadow-2xl
            border
            border-gray-100
            py-1
          "
          style={{
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
          }}
        >

          {/* VIEW / EDIT */}

          <button
            type="button"
            onClick={() => {

              const testimonial =
                testimonials.find(
                  (item) => item.id === menuOpen
                );

              if (testimonial) {
                setSelectedTestimonial(testimonial);
              }

              setMenuOpen(null);
            }}
            className="
              w-full
              flex
              items-center
              gap-3
              px-4
              py-2.5
              text-sm
              text-gray-700
              hover:bg-gray-50
              transition
            "
          >
            <Pencil size={15} />

            View / Edit
          </button>

          {/* DELETE */}

          {canDelete && (
            <button
              type="button"
              onClick={() => {
              const testimonial = testimonials.find(
                  (item) => item.id === menuOpen
              );

              if (testimonial) {
                  setTestimonialToDelete(testimonial);
              }

              setMenuOpen(null);
              }}
              className="
                w-full
                flex
                items-center
                gap-3
                px-4
                py-2.5
                text-sm
                text-red-600
                hover:bg-red-50
                transition
              "
            >
              <Trash2 size={15} />

              Delete
            </button>
          )}

        </div>

      )}

      {/* =====================================================
          TESTIMONIAL DETAILS DRAWER
      ====================================================== */}

      {selectedTestimonial && (

        <div className="fixed inset-0 z-[100]">

          {/* BACKDROP */}

          <div
            className="
              absolute
              inset-0
              bg-black/40
              backdrop-blur-sm
            "
            onClick={() =>
              setSelectedTestimonial(null)
            }
          />

          {/* DRAWER */}

          <div
            className="
              absolute
              top-0
              right-0
              h-full
              w-full
              sm:max-w-lg
              bg-white
              shadow-2xl
              flex
              flex-col
            "
          >

            {/* HEADER */}

            <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b shrink-0">

              <div className="min-w-0 pr-3">

                <h2 className="text-lg sm:text-xl font-bold text-[#1C4672]">
                  Testimonial Details
                </h2>

                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Review the customer&apos;s submission.
                </p>

              </div>

              <button
                onClick={() =>
                  setSelectedTestimonial(null)
                }
                className="
                  p-2
                  rounded-full
                  hover:bg-gray-100
                  text-gray-600
                  shrink-0
                "
                aria-label="Close testimonial"
              >
                <X size={21} />
              </button>

            </div>

            {/* CONTENT */}

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">

              {/* NAME */}

              <div>

                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-gray-400 uppercase mb-2">
                  <User size={14} />
                  Name
                </div>

                <p className="text-sm font-semibold text-[#1C4672] break-words">
                  {selectedTestimonial.name || "—"}
                </p>

              </div>

              {/* PHONE */}

              <div>

                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-gray-400 uppercase mb-2">
                  <Phone size={14} />
                  Phone
                </div>

                <p className="text-sm text-gray-700 break-words">
                  {selectedTestimonial.phone || "—"}
                </p>

              </div>

              {/* EMAIL */}

              <div>

                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-gray-400 uppercase mb-2">
                  <Mail size={14} />
                  Email
                </div>

                <p className="text-sm text-gray-700 break-all">
                  {selectedTestimonial.email || "—"}
                </p>

              </div>

              {/* RATING */}

              <div>

                <p className="text-[11px] sm:text-xs font-semibold text-gray-400 uppercase mb-2">
                  Rating
                </p>

                <div className="flex items-center gap-1">

                  <StarRating
                    rating={
                      selectedTestimonial.rating || 0
                    }
                    size={20}
                  />

                  <span className="text-sm text-gray-500 ml-2">
                    {selectedTestimonial.rating || 0}/5
                  </span>

                </div>

              </div>

              {/* DATE */}

              <div>

                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-gray-400 uppercase mb-2">
                  <CalendarDays size={14} />
                  Submitted
                </div>

                <p className="text-sm text-gray-700">
                  {formatDate(
                    selectedTestimonial.createdAt
                  )}
                </p>

              </div>

              {/* STATUS */}

              <div>

                <p className="text-[11px] sm:text-xs font-semibold text-gray-400 uppercase mb-2">
                  Status
                </p>

                <div className="flex items-center gap-2 flex-wrap">

                  <span
                    className={`
                      px-3
                      py-1
                      rounded-full
                      text-xs
                      font-semibold
                      ${
                        selectedTestimonial.approved
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }
                    `}
                  >
                    {selectedTestimonial.approved
                      ? "Approved"
                      : "Pending"}
                  </span>

                  <span
                    className={`
                      px-3
                      py-1
                      rounded-full
                      text-xs
                      font-semibold
                      ${
                        selectedTestimonial.isVisible
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-600"
                      }
                    `}
                  >
                    {selectedTestimonial.isVisible
                      ? "Visible"
                      : "Hidden"}
                  </span>

                </div>

              </div>

              {/* REVIEW */}

              <div>

                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-gray-400 uppercase mb-2">
                  <MessageSquare size={14} />
                  Review
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">

                  <p className="text-sm text-gray-700 leading-relaxed break-words">
                    {selectedTestimonial.review || "—"}
                  </p>

                </div>

              </div>

            </div>

            {/* ACTIONS */}

            {canApprove && (
              <div className="border-t p-4 sm:p-5 shrink-0">

                <div className="flex flex-col sm:flex-row gap-3">

                  {/* REJECT */}

                  <button
                    type="button"
                    onClick={handleReject}
                    disabled={updating}
                    className="
                      w-full
                      sm:flex-1
                      flex
                      items-center
                      justify-center
                      gap-2
                      border
                      border-red-200
                      text-red-600
                      hover:bg-red-50
                      disabled:opacity-50
                      disabled:cursor-not-allowed
                      font-semibold
                      py-3
                      rounded-xl
                      transition
                    "
                  >
                    <Ban size={17} />

                    Reject
                  </button>

                  {/* ACCEPT */}

                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={updating}
                    className="
                      w-full
                      sm:flex-1
                      flex
                      items-center
                      justify-center
                      gap-2
                      bg-[#1C4672]
                      hover:bg-[#4C86C4]
                      disabled:bg-gray-400
                      disabled:cursor-not-allowed
                      text-white
                      font-semibold
                      py-3
                      rounded-xl
                      transition
                    "
                  >

                    {updating ? (
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                    ) : (
                      <Check size={17} />
                    )}

                    Accept
                  </button>

                </div>

              </div>
            )}

          </div>

        </div>

      )}

      {/* =====================================================
    DELETE CONFIRMATION MODAL
====================================================== */}

{testimonialToDelete && (
  <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">

    {/* BACKDROP */}

    <div
      className="
        absolute
        inset-0
        bg-black/40
        backdrop-blur-sm
      "
      onClick={() => {
        if (!deleting) {
          setTestimonialToDelete(null);
        }
      }}
    />

    {/* MODAL */}

    <div
      className="
        relative
        w-full
        max-w-md
        bg-white
        rounded-2xl
        shadow-2xl
        p-6
        z-10
      "
    >

      {/* ICON */}

      <div
        className="
          w-12
          h-12
          rounded-full
          bg-red-100
          flex
          items-center
          justify-center
          mb-4
        "
      >
        <Trash2
          size={22}
          className="text-red-600"
        />
      </div>

      {/* TITLE */}

      <h2 className="text-lg font-bold text-[#1C4672]">
        Delete Testimonial?
      </h2>

      {/* MESSAGE */}

      <p className="text-sm text-gray-500 mt-2 leading-relaxed">
        Are you sure you want to delete{" "}
        <span className="font-semibold text-gray-700">
          {testimonialToDelete.name}
        </span>
        &apos;s testimonial?
      </p>

      <p className="text-xs text-red-500 mt-2">
        This action cannot be undone.
      </p>

      {/* BUTTONS */}

      <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6">

        {/* CANCEL */}

        <button
          type="button"
          disabled={deleting}
          onClick={() =>
            setTestimonialToDelete(null)
          }
          className="
            flex-1
            py-3
            rounded-xl
            border
            border-gray-200
            text-gray-600
            font-semibold
            hover:bg-gray-50
            disabled:opacity-50
            disabled:cursor-not-allowed
            transition
          "
        >
          Cancel
        </button>

        {/* DELETE */}

        <button
          type="button"
          disabled={deleting}
          onClick={handleDelete}
          className="
            flex-1
            py-3
            rounded-xl
            bg-red-600
            hover:bg-red-700
            text-white
            font-semibold
            flex
            items-center
            justify-center
            gap-2
            disabled:bg-red-300
            disabled:cursor-not-allowed
            transition
          "
        >

          {deleting ? (
            <>
              <Loader2
                size={17}
                className="animate-spin"
              />

              Deleting...
            </>
          ) : (
            <>
              <Trash2 size={17} />

              Delete
            </>
          )}

        </button>

      </div>

    </div>

  </div>
)}

    </div>
  );
};

export default function TestimonialsPage() {
  return (
    <RequirePagePermission
      moduleKey="testimonials"
      actionKey="view"
      moduleLabel="Testimonials"
    >
      <TestimonialsContent />
    </RequirePagePermission>
  );
}