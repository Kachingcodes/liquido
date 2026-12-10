"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Trash2, X, Loader2 } from "lucide-react";

export default function DeleteOrderModal({
  open,
  onClose,
  onConfirm,
  orderId,
  loading = false,
}) {
  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-[#1E304A]">
            <div className="flex items-center gap-3">
              <div className="bg-red-100 dark:bg-red-500/15 p-3 rounded-xl">
                <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Delete Order
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#18263E] transition"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 py-5">
            <p className="text-slate-700 dark:text-slate-200 text-sm leading-relaxed">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-slate-900 dark:text-white">
                Order #{orderId}
              </span>
              ?
            </p>

            <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-400/20 p-3.5">
              <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200 leading-relaxed">
                Deleting an order <strong>does not restore inventory.</strong>{" "}
                Stock remains unchanged because inventory is deducted when an
                order is marked as <strong>Paid</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-[#1E304A] bg-slate-50 dark:bg-[#18263E]">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 h-10 rounded-xl border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#111C2E] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E304A] transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 h-10 rounded-xl text-sm font-semibold transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Order</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
