"use client";

import { X, Trash2, AlertTriangle } from "lucide-react";

export default function DeleteConfirm({
  open,
  onClose,
  onConfirm,
  loading = false,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#071827]/70 backdrop-blur-sm"
        onClick={loading ? undefined : onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md bg-white rounded-[1.5rem] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="relative bg-[#1C4672] px-6 py-5 text-white overflow-hidden">
          <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#4C86C4]/30" />

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <div className="relative z-10 pr-10">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-300/20 flex items-center justify-center mb-3">
              <Trash2 size={20} className="text-red-200" />
            </div>

            <h2 className="text-lg font-bold">
              Delete Bulk Order
            </h2>

            <p className="text-sm text-white/70 mt-1">
              Permanently remove this booking from your records.
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="flex gap-3 p-4 rounded-xl bg-red-50 border border-red-100">
            <AlertTriangle
              size={20}
              className="text-red-600 shrink-0 mt-0.5"
            />

            <div>
              <p className="text-sm font-semibold text-red-800">
                This action cannot be undone.
              </p>

              <p className="text-xs text-red-600 mt-1 leading-5">
                The bulk order and all the information submitted with it
                will be permanently deleted.
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 h-11 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 h-11 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Trash2 size={16} />

              {loading ? "Deleting..." : "Delete Order"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}