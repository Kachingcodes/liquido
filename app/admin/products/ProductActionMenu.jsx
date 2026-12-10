"use client";

import { useEffect, useRef, useState } from "react";
import {
  MoreVertical,
  Eye,
  EyeOff,
  Pencil,
  Layers,
  Copy,
  Trash2,
} from "lucide-react";

export default function ProductActionMenu({
  product,
  onView,
  onEdit,
  onManageVariants,
  onDuplicate,
  onVisibilityChange,
  onDelete,
  openUpward = false,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isVisible = product?.isVisible !== false;

  const handleAction = (fn) => {
    if (typeof fn === "function") {
      fn(product);
    }
    setOpen(false);
  };

  return (
    <div ref={menuRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Actions for ${product?.name || "product"}`}
        aria-expanded={open}
        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-150 cursor-pointer ${
          open
            ? "border-[#1C4672]/25 bg-[#1C4672]/10 text-[#1C4672] dark:border-[#8FC0F4]/30 dark:bg-[#4C86C4]/20 dark:text-[#8FC0F4]"
            : "border-slate-200/80 dark:border-[#243958] bg-white dark:bg-[#111C2E] text-slate-500 dark:text-slate-300 hover:border-[#1C4672]/30 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white"
        }`}
      >
        <MoreVertical size={17} strokeWidth={2} />
      </button>

      {open && (
        <div
          role="menu"
          className={`
            absolute right-0 z-50 w-52 overflow-hidden rounded-xl
            border border-slate-200/90 dark:border-[#243958]
            bg-white dark:bg-[#111C2E] p-1.5
            shadow-[0_14px_38px_rgba(15,23,42,0.16)]
            ${openUpward ? "bottom-full mb-2" : "top-full mt-2"}
          `}
        >
          {onView && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(onView)}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Eye size={15} className="text-slate-400 group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] shrink-0" />
              <span>View Product</span>
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(onEdit)}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Pencil size={15} className="text-slate-400 group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] shrink-0" />
              <span>Edit Product</span>
            </button>
          )}

          {onManageVariants && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(onManageVariants)}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Layers size={15} className="text-slate-400 group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] shrink-0" />
              <span>Manage Variants</span>
            </button>
          )}

          {onDuplicate && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(onDuplicate)}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Copy size={15} className="text-slate-400 group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] shrink-0" />
              <span>Duplicate Product</span>
            </button>
          )}

          {onVisibilityChange && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onVisibilityChange(product.id, !isVisible);
                setOpen(false);
              }}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white transition-colors cursor-pointer"
            >
              {isVisible ? (
                <>
                  <EyeOff size={15} className="text-slate-400 group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] shrink-0" />
                  <span>Hide Product</span>
                </>
              ) : (
                <>
                  <Eye size={15} className="text-slate-400 group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] shrink-0" />
                  <span>Show Product</span>
                </>
              )}
            </button>
          )}

          {onDelete && (
            <>
              <div className="my-1.5 h-px bg-slate-100 dark:bg-[#1E304A]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => handleAction(onDelete)}
                className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <Trash2 size={15} className="text-red-500 dark:text-red-400 shrink-0" />
                <span>Delete Product</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
