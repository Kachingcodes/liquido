"use client";

import { useEffect, useRef, useState } from "react";
import {
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

export default function ProductActionMenu({
  product,
  onView,
  onEdit,
  onDelete,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  const handleAction = (action) => {
    action(product);
    setOpen(false);
  };

  return (
    <div
      ref={menuRef}
      className="relative inline-flex"
    >
      {/* Action Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Product actions"
        aria-expanded={open}
        className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-all duration-200 ${
          open
            ? "border-[#1C4672]/20 bg-[#1C4672]/10 text-[#1C4672]"
            : "border-transparent text-gray-500 hover:border-gray-200 hover:bg-gray-50 hover:text-gray-800"
        }`}
      >
        <MoreHorizontal size={19} strokeWidth={2} />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="
            absolute right-0 top-full z-50 mt-2
            w-48
            overflow-hidden
            rounded-xl
            border border-gray-100
            bg-white
            p-1.5
            shadow-[0_10px_35px_rgba(0,0,0,0.12)]
            animate-in fade-in slide-in-from-top-1
            duration-150
          "
        >
          {/* View */}
          <button
            type="button"
            onClick={() => handleAction(onView)}
            className="
              group flex w-full items-center gap-3
              rounded-lg px-3 py-2.5
              text-left text-sm font-medium text-gray-700
              transition-colors
              hover:bg-gray-50 hover:text-[#1C4672]
            "
          >
            <span
              className="
                flex h-8 w-8 items-center justify-center
                rounded-lg bg-gray-100
                text-gray-500
                transition-colors
                group-hover:bg-[#1C4672]/10
                group-hover:text-[#1C4672]
              "
            >
              <Eye size={16} />
            </span>

            <span>View Product</span>
          </button>

          {/* Edit */}
          {onEdit && (
            <button
              type="button"
              onClick={() => handleAction(onEdit)}
              className="
                group flex w-full items-center gap-3
                rounded-lg px-3 py-2.5
                text-left text-sm font-medium text-gray-700
                transition-colors
                hover:bg-gray-50 hover:text-[#1C4672]
              "
            >
              <span
                className="
                  flex h-8 w-8 items-center justify-center
                  rounded-lg bg-gray-100
                  text-gray-500
                  transition-colors
                  group-hover:bg-[#1C4672]/10
                  group-hover:text-[#1C4672]
                "
              >
                <Pencil size={16} />
              </span>

              <span>Edit Product</span>
            </button>
          )}

          {/* Delete */}
          {onDelete && (
            <>
              <div className="my-1.5 h-px bg-gray-100" />
              <button
                type="button"
                onClick={() => handleAction(onDelete)}
                className="
                  group flex w-full items-center gap-3
                  rounded-lg px-3 py-2.5
                  text-left text-sm font-medium text-red-600
                  transition-colors
                  hover:bg-red-50
                "
              >
                <span
                  className="
                    flex h-8 w-8 items-center justify-center
                    rounded-lg bg-red-50
                    text-red-500
                    transition-colors
                    group-hover:bg-red-100
                  "
                >
                  <Trash2 size={16} />
                </span>

                <span>Delete Product</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}