"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  User,
  CreditCard,
  CalendarDays,
  MapPin,
  Truck,
  ShoppingBag,
  Trash2,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import ProductImage from "../../liquidostores/components/ProductImage";
import { BackgroundScrollLock } from "@/app/hooks/useBodyScrollLock";

function formatDeliveryTime(value) {
  if (!value) return "—";
  const str = String(value).trim();
  if (!str) return "—";
  const parsed = Date.parse(str);
  // Only convert to locale string if it looks like an ISO timestamp, not free text like "Morning"
  if (!Number.isNaN(parsed) && (/^\d{4}-\d{2}-\d{2}/.test(str) || str.includes("T"))) {
    return new Date(parsed).toLocaleString();
  }
  return str;
}

const ORDER_STATUS_BADGE = {
  processing: {
    label: "Processing",
    className:
      "bg-blue-500/20 text-blue-100 border border-blue-300/30",
    icon: Clock,
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-500/25 text-emerald-100 border border-emerald-300/30",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    className:
      "bg-red-500/25 text-red-100 border border-red-300/30",
    icon: XCircle,
  },
};

export default function OrderDetailsDrawer({
  open,
  order,
  canEditOrder,
  canApproveOrder,
  canDeleteOrder,
  formatDate,
  formatMoney,
  onClose,
  onClientNameChange,
  onClientNameBlur,
  onPaymentStatusChange,
  onOrderStatusChange,
  onDeleteClick,
}) {
  const isPaid = order?.paymentStatus === true;
  const orderStatus =
    order?.orderStatus || (isPaid ? "completed" : "processing");
  const statusMeta =
    ORDER_STATUS_BADGE[orderStatus] || ORDER_STATUS_BADGE.processing;
  const StatusIcon = statusMeta.icon;

  const items = Array.isArray(order?.items) ? order.items : [];
  const itemsSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
    0
  );
  const orderTotal = Number(order?.total || 0);
  const deliveryFee =
    itemsSubtotal > 0 && orderTotal > itemsSubtotal
      ? orderTotal - itemsSubtotal
      : 0;

  return (
    <AnimatePresence>
      {open && order && (
        <div key={order.firestoreId} className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#071827]/60 backdrop-blur-sm z-40"
          />

        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 260 }}
          aria-label="Order details panel"
          className="fixed right-0 top-0 h-dvh w-full md:w-[500px] bg-white dark:bg-[#111C2E] shadow-2xl z-50 flex flex-col border-l border-slate-200/80 dark:border-[#1E304A]"
        >
          <BackgroundScrollLock />
          {/* Header */}
          <div className="relative bg-[#1C4672] text-white px-6 py-5 overflow-hidden shrink-0">
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[#8FC0F4] text-[11px] uppercase tracking-[0.18em] font-bold">
                  Order Details
                </p>

                <h2 className="text-xl font-bold mt-1 tracking-tight truncate">
                  #{order.id || order.firestoreId?.slice(0, 8)}
                </h2>

                <p className="text-blue-100/80 text-xs mt-1">
                  {formatDate(order.date)}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isPaid
                        ? "bg-emerald-500/25 text-emerald-100 border border-emerald-300/30"
                        : "bg-red-500/25 text-red-100 border border-red-300/30"
                    }`}
                  >
                    {isPaid ? "PAID" : "UNPAID"}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusMeta.className}`}
                  >
                    <StatusIcon size={12} />
                    <span>{statusMeta.label}</span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close order details"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition shrink-0 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-slate-50/50 dark:bg-[#0B1220]/40">
            {/* Customer */}
            <section className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#1C4672] dark:text-white">
                    Customer Information
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Recipient name for this order
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#F0F6FC] dark:bg-[#18263E] flex items-center justify-center text-[#1C4672] dark:text-[#8FC0F4]">
                  <User size={16} />
                </div>
              </div>

              <input
                type="text"
                disabled={!canEditOrder}
                value={order.clientName ?? ""}
                onChange={(e) =>
                  onClientNameChange?.(order.firestoreId, e.target.value)
                }
                onBlur={(e) =>
                  onClientNameBlur?.(order.firestoreId, e.target.value)
                }
                placeholder="Enter customer name"
                className="w-full h-11 border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] rounded-xl px-4 text-sm text-slate-800 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-[#111C2E] focus:border-[#1C4672] transition disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </section>

            {/* Payment & Order Status Controls */}
            <section className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] p-4 sm:p-5 shadow-xs space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Payment Status
                  </label>
                  <select
                    disabled={!canApproveOrder}
                    value={isPaid ? "paid" : "unpaid"}
                    onChange={(e) =>
                      onPaymentStatusChange?.(
                        order.firestoreId,
                        e.target.value === "paid"
                      )
                    }
                    className={`w-full py-2.5 leading-5 border rounded-xl px-3.5 text-sm font-semibold outline-none transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                      isPaid
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300"
                    }`}
                  >
                    <option value="unpaid">Unpaid</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Order Status
                  </label>
                  <select
                    disabled={!canEditOrder}
                    value={orderStatus}
                    onChange={(e) =>
                      onOrderStatusChange?.(order.firestoreId, e.target.value)
                    }
                    className="w-full py-2.5 leading-5 border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] text-slate-800 dark:text-slate-100 rounded-xl px-3.5 text-sm font-semibold outline-none transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Delivery & Payment Details */}
            <section className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] p-4 sm:p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#1C4672] dark:text-white mb-4">
                Delivery &amp; Payment Details
              </h3>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CalendarDays size={16} className="text-[#4C86C4] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400 uppercase font-semibold tracking-wide">
                      Order Date
                    </p>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                      {formatDate(order.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin size={16} className="text-[#4C86C4] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400 uppercase font-semibold tracking-wide">
                      Delivery Location
                    </p>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5 break-words">
                      {order.location || "Not provided"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Truck size={16} className="text-[#4C86C4] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400 uppercase font-semibold tracking-wide">
                      Delivery Window
                    </p>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                      {formatDeliveryTime(order.time)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CreditCard size={16} className="text-[#4C86C4] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400 uppercase font-semibold tracking-wide">
                      Payment Method
                    </p>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                      {order.payment || "Not specified"}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Purchased Products */}
            <section className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1E304A] p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#1C4672] dark:text-white">
                    Purchased Products
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {items.length} {items.length === 1 ? "line item" : "line items"}
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#F0F6FC] dark:bg-[#18263E] flex items-center justify-center text-[#1C4672] dark:text-[#8FC0F4]">
                  <ShoppingBag size={16} />
                </div>
              </div>

              {items.length > 0 ? (
                <div className="space-y-3">
                  {items.map((item, index) => {
                    const lineTotal =
                      Number(item.price || 0) * Number(item.qty || 0);
                    return (
                      <div
                        key={item.id || `${item.productId}-${index}`}
                        className="border border-slate-100 dark:border-[#243958] rounded-xl p-3 bg-slate-50/70 dark:bg-[#18263E] flex items-center gap-3.5"
                      >
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#015385] shrink-0">
                          <ProductImage
                            image={item.image}
                            alt={item.name || "Product"}
                            width={64}
                            height={64}
                            brandedFrame
                            compactFrame
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                            {item.name || "Unnamed Product"}
                          </p>

                          {(item.volume || item.packSize) && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {[item.volume, item.packSize]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          )}

                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {formatMoney(item.price)} × {item.qty}
                          </p>
                        </div>

                        <p className="font-bold text-sm text-[#1C4672] dark:text-[#8FC0F4] whitespace-nowrap shrink-0">
                          {formatMoney(lineTotal)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 dark:bg-[#18263E] p-5 text-center text-sm text-slate-400">
                  No items recorded.
                </div>
              )}
            </section>

            {/* Order Summary */}
            <section className="rounded-2xl bg-[#F0F6FC] dark:bg-[#18263E] border border-[#1C4672]/15 dark:border-[#243958] p-5 space-y-2.5">
              <div className="flex justify-between items-center text-sm text-slate-600 dark:text-slate-300">
                <span>Items Subtotal</span>
                <span className="font-semibold">
                  {formatMoney(itemsSubtotal > 0 ? itemsSubtotal : orderTotal)}
                </span>
              </div>

              {deliveryFee > 0 && (
                <div className="flex justify-between items-center text-sm text-slate-600 dark:text-slate-300">
                  <span>Delivery Fee</span>
                  <span className="font-semibold">
                    {formatMoney(deliveryFee)}
                  </span>
                </div>
              )}

              <div className="pt-2.5 border-t border-[#1C4672]/15 dark:border-[#243958] flex justify-between items-center">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Order Total
                </span>
                <span className="text-2xl font-bold text-[#1C4672] dark:text-white">
                  {formatMoney(orderTotal)}
                </span>
              </div>
            </section>
          </div>

          {/* Footer */}
          {canDeleteOrder && (
            <div className="border-t border-slate-200/80 dark:border-[#1E304A] bg-white dark:bg-[#111C2E] p-4 shrink-0">
              <button
                type="button"
                onClick={() => onDeleteClick?.(order)}
                className="w-full h-11 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200/80 dark:border-red-500/25 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Trash2 size={16} />
                <span>Delete Order</span>
              </button>
            </div>
          )}
        </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
