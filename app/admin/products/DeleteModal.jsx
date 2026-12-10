"use client";

import { X, Trash2, Loader2 } from "lucide-react";

const DeleteModal = ({ product, deleting = false, onClose, onConfirm }) => {
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-product-title"
    >
      <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-2xl w-full max-w-md relative overflow-hidden">
        <button
          type="button"
          onClick={() => !deleting && onClose()}
          disabled={deleting}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#18263E] transition disabled:opacity-50"
        >
          <X size={18} />
        </button>

        <div className="p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-500/15 border border-red-100 dark:border-red-500/20 flex items-center justify-center mx-auto mb-4">
            <Trash2 size={26} className="text-red-600 dark:text-red-400" />
          </div>

          <h2
            id="delete-product-title"
            className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white"
          >
            Delete Product
          </h2>

          <p className="text-slate-600 dark:text-slate-300 text-sm mt-2">
            Are you sure you want to permanently delete{" "}
            <span className="font-semibold text-slate-900 dark:text-white">
              {product.name}
            </span>
            ?
          </p>

          <p className="text-xs text-slate-400 dark:text-slate-400 mt-2">
            All variants associated with this product will be removed. This action
            cannot be undone.
          </p>

          <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-[#1E304A]">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="flex-1 h-10 px-4 rounded-xl border border-slate-200 dark:border-[#243958] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#18263E] transition disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={deleting}
              className="flex-1 h-10 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 size={15} />
                  <span>Delete Product</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteModal;
