"use client";

import { useEffect, useRef, useState } from "react";
import {
  MoreVertical,
  Eye,
  CheckCircle2,
  Clock,
  CheckCheck,
  XCircle,
  Trash2,
} from "lucide-react";

export default function OrderActionMenu({
  order,
  canApproveOrder = false,
  canEditOrder = false,
  canDeleteOrder = false,
  openUpward = false,
  onView,
  onPaymentToggle,
  onOrderStatusChange,
  onDelete,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isPaid = order?.paymentStatus === true;
  const orderStatus = order?.orderStatus || (isPaid ? "completed" : "processing");

  return (
    <div
      ref={menuRef}
      className="relative inline-flex"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Actions for order ${order?.id || order?.firestoreId || ""}`}
        aria-expanded={open}
        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-150 cursor-pointer ${
          open
            ? "border-[#1C4672]/25 bg-[#1C4672]/10 text-[#1C4672] dark:border-[#8FC0F4]/30 dark:bg-[#4C86C4]/20 dark:text-[#8FC0F4]"
            : "border-slate-200/80 dark:border-[#243958] bg-white dark:bg-[#111C2E] text-slate-500 dark:text-slate-300 hover:border-[#1C4672]/30 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white"
        }`}
      >
        <MoreVertical size={17} />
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
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onView?.(order);
              setOpen(false);
            }}
            className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Eye size={15} className="text-slate-400 group-hover:text-[#1C4672] dark:group-hover:text-[#8FC0F4] shrink-0" />
            <span>View Order Details</span>
          </button>

          {canApproveOrder && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onPaymentToggle?.(order.firestoreId, !isPaid);
                setOpen(false);
              }}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] hover:text-[#1C4672] dark:hover:text-white transition-colors cursor-pointer"
            >
              {isPaid ? (
                <>
                  <Clock size={15} className="text-amber-500 shrink-0" />
                  <span>Mark as Unpaid</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Mark as Paid</span>
                </>
              )}
            </button>
          )}

          {canEditOrder && (
            <>
              <div className="my-1.5 h-px bg-slate-100 dark:bg-[#1E304A]" />

              {orderStatus !== "processing" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOrderStatusChange?.(order.firestoreId, "processing");
                    setOpen(false);
                  }}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] transition-colors cursor-pointer"
                >
                  <Clock size={15} className="text-blue-500 shrink-0" />
                  <span>Mark Processing</span>
                </button>
              )}

              {orderStatus !== "completed" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOrderStatusChange?.(order.firestoreId, "completed");
                    setOpen(false);
                  }}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] transition-colors cursor-pointer"
                >
                  <CheckCheck size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Mark Completed</span>
                </button>
              )}

              {orderStatus !== "cancelled" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOrderStatusChange?.(order.firestoreId, "cancelled");
                    setOpen(false);
                  }}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F9FD] dark:hover:bg-[#18263E] transition-colors cursor-pointer"
                >
                  <XCircle size={15} className="text-slate-400 shrink-0" />
                  <span>Cancel Order</span>
                </button>
              )}
            </>
          )}

          {canDeleteOrder && (
            <>
              <div className="my-1.5 h-px bg-slate-100 dark:bg-[#1E304A]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDelete?.(order);
                  setOpen(false);
                }}
                className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <Trash2 size={15} className="text-red-500 dark:text-red-400 shrink-0" />
                <span>Delete Order</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
