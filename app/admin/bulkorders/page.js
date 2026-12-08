"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle,
  Circle,
  Trash2,
  ChevronDown,
  ChevronUp,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  Users,
  GlassWater,
  StickyNote,
  User,
  X,
} from "lucide-react";
import DeleteConfirm from "./deleteconfirm";
import { RequirePagePermission } from "../components/AccessGuard";
import { useAdminAuth } from "../context/AdminAuthContext";

const EmptyState = () => (
  <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center">
    <div className="w-14 h-14 mx-auto rounded-full bg-[#8FC0F4]/20 text-[#1C4672] flex items-center justify-center mb-4">
      <GlassWater size={25} />
    </div>

    <h3 className="font-semibold text-[#1C4672]">
      No bulk orders found
    </h3>

    <p className="text-sm text-gray-500 mt-1">
      There are no bookings matching this filter.
    </p>
  </div>
);

function BulkOrdersContent() {
  const { can } = useAdminAuth();
  const canEditBulk = can("bulk_orders", "edit");
  const canApproveBulk = can("bulk_orders", "approve");
  const canDeleteBulk = can("bulk_orders", "delete");

  const [bulkOrders, setBulkOrders] = useState([]);
  const [filter, setFilter] = useState("all");
  const [deleteModal, setDeleteModal] = useState({
    open: false,
    orderId: null,
  });

  const [expandedId, setExpandedId] = useState(null);

  // =========================================================
  // FETCH BULK ORDERS & POLLING
  // =========================================================

  const fetchBulkOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/bulk-orders", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to load bulk orders");
      }
      const data = await res.json();
      setBulkOrders(Array.isArray(data.bulkOrders) ? data.bulkOrders : []);
    } catch (error) {
      console.error("Failed to load bulk orders:", error);
    }
  }, []);

  useEffect(() => {
    fetchBulkOrders();
    const timer = setInterval(fetchBulkOrders, 30000);
    return () => clearInterval(timer);
  }, [fetchBulkOrders]);

  // =========================================================
  // FILTER
  // =========================================================

  const filteredOrders = bulkOrders.filter((order) => {
    if (filter === "all") return true;

    if (filter === "paid") {
      return order.paid === true;
    }

    if (filter === "unpaid") {
      return order.paid !== true;
    }

    if (filter === "pending") {
      return !order.status || order.status === "pending";
    }

    if (filter === "confirmed") {
      return order.status === "confirmed";
    }

    if (filter === "completed") {
      return order.status === "completed";
    }

    return true;
  });

  // =========================================================
  // TOGGLE PAID
  // =========================================================

  const togglePaid = async (id, value) => {
    setBulkOrders((prev) =>
      prev.map((order) =>
        order.id === id
          ? {
              ...order,
              paid: value,
            }
          : order
      )
    );

    try {
      const res = await fetch(`/api/admin/bulk-orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paid: value }),
      });
      if (!res.ok) throw new Error("Failed to update payment status");
    } catch (error) {
      console.error("Failed to update payment status:", error);
    }
  };

  // =========================================================
  // UPDATE PRICE
  // =========================================================

  const updatePrice = async (id, value) => {
    setBulkOrders((prev) =>
      prev.map((order) =>
        order.id === id
          ? {
              ...order,
              price: value,
            }
          : order
      )
    );

    try {
      const res = await fetch(`/api/admin/bulk-orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: value }),
      });
      if (!res.ok) throw new Error("Failed to update price");
    } catch (error) {
      console.error("Failed to update price:", error);
    }
  };

  // =========================================================
  // UPDATE BOOKING STATUS
  // =========================================================

  const updateStatus = async (id, value) => {
    setBulkOrders((prev) =>
      prev.map((order) =>
        order.id === id
          ? {
              ...order,
              status: value,
            }
          : order
      )
    );

    try {
      const res = await fetch(`/api/admin/bulk-orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: value }),
      });
      if (!res.ok) throw new Error("Failed to update booking status");
    } catch (error) {
      console.error("Failed to update booking status:", error);
    }
  };

  // =========================================================
  // DELETE
  // =========================================================

  const confirmDelete = async (id) => {
    try {
      const res = await fetch(`/api/admin/bulk-orders/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete bulk order");

      setBulkOrders((prev) => prev.filter((order) => order.id !== id));
      setDeleteModal({
        open: false,
        orderId: null,
      });
    } catch (error) {
      console.error("Failed to delete order:", error);
    }
  };

  // =========================================================
  // FORMAT DATE
  // =========================================================

  const formatCreatedDate = (timestamp) => {
    if (!timestamp) return "—";
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // =========================================================
  // STATUS STYLE
  // =========================================================

  const getStatusStyle = (status) => {
    switch (status) {
      case "confirmed":
        return "bg-blue-50 text-blue-700";

      case "completed":
        return "bg-green-50 text-green-700";

      case "cancelled":
        return "bg-red-50 text-red-700";

      default:
        return "bg-yellow-50 text-yellow-700";
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAFD]">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">

        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 mb-8">

          <div>
            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-[#1C4672] flex items-center justify-center text-white">
                <GlassWater size={22} />
              </div>

              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#1C4672]">
                  Bulk Orders
                </h1>

                <p className="text-sm text-gray-500 mt-1">
                  Manage bulk orders, event bookings and rep consultations.
                </p>
              </div>

            </div>
          </div>

          {/* FILTERS */}

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">

            {[
              ["all", "All"],
              ["pending", "Pending"],
              ["confirmed", "Confirmed"],
              ["completed", "Completed"],
              ["paid", "Paid"],
              ["unpaid", "Unpaid"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`h-10 px-4 rounded-xl text-sm font-medium transition ${
                  filter === value
                    ? "bg-[#1C4672] text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-[#8FC0F4]"
                }`}
              >
                {label}
              </button>
            ))}

          </div>

        </div>

        {/* =====================================================
            SUMMARY
        ===================================================== */}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">

          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wide text-gray-400">
              Total
            </p>

            <p className="text-2xl font-bold text-[#1C4672] mt-2">
              {bulkOrders.length}
            </p>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wide text-gray-400">
              Pending
            </p>

            <p className="text-2xl font-bold text-yellow-600 mt-2">
              {
                bulkOrders.filter(
                  (order) =>
                    !order.status ||
                    order.status === "pending"
                ).length
              }
            </p>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wide text-gray-400">
              Confirmed
            </p>

            <p className="text-2xl font-bold text-blue-600 mt-2">
              {
                bulkOrders.filter(
                  (order) => order.status === "confirmed"
                ).length
              }
            </p>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wide text-gray-400">
              Paid
            </p>

            <p className="text-2xl font-bold text-green-600 mt-2">
              {
                bulkOrders.filter(
                  (order) => order.paid === true
                ).length
              }
            </p>
          </div>

        </div>

        {/* =====================================================
            MOBILE
        ===================================================== */}

        <div className="md:hidden space-y-4">

          {filteredOrders.length === 0 ? (
            <EmptyState />
          ) : (
            filteredOrders.map((order) => {

              const expanded = expandedId === order.id;

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
                >

                  {/* CARD HEADER */}

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(
                        expanded ? null : order.id
                      )
                    }
                    className="w-full text-left p-5"
                  >

                    <div className="flex items-start justify-between gap-4">

                      <div className="min-w-0">

                        <div className="flex items-center gap-2 mb-2">

                          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#8FC0F4]/20 text-[#1C4672]">
                            {order.eventType || "Bulk Order"}
                          </span>

                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                              getStatusStyle(order.status)
                            }`}
                          >
                            {order.status || "pending"}
                          </span>

                        </div>

                        <h2 className="font-bold text-lg text-[#1C4672] truncate">
                          {order.name || "Unnamed Client"}
                        </h2>

                        <p className="text-sm text-gray-500 mt-1">
                          {order.eventDate || "No event date"}
                        </p>

                      </div>

                      <div className="shrink-0 text-gray-400">
                        {expanded ? (
                          <ChevronUp size={20} />
                        ) : (
                          <ChevronDown size={20} />
                        )}
                      </div>

                    </div>

                  </button>

                  {/* QUICK INFO */}

                  <div className="px-5 pb-5 grid grid-cols-2 gap-3">

                    <div className="bg-[#F7FAFD] rounded-xl p-3">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <MapPin size={14} />
                        <span className="text-[11px]">
                          Location
                        </span>
                      </div>

                      <p className="text-sm font-medium text-[#1C4672] line-clamp-2">
                        {order.location || "—"}
                      </p>
                    </div>

                    <div className="bg-[#F7FAFD] rounded-xl p-3">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <Users size={14} />
                        <span className="text-[11px]">
                          Guests
                        </span>
                      </div>

                      <p className="text-sm font-medium text-[#1C4672]">
                        {order.guests || "—"}
                      </p>
                    </div>

                  </div>

                  {/* EXPANDED */}

                  {expanded && (
                    <div className="border-t border-gray-100 bg-[#FAFCFE] p-5 space-y-5">

                      {/* CONTACT */}

                      <div>

                        <p className="text-xs font-bold uppercase tracking-wider text-[#4C86C4] mb-3">
                          Customer Details
                        </p>

                        <div className="grid grid-cols-1 gap-3">

                          <div className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-3">
                            <User size={17} className="text-[#4C86C4]" />

                            <div>
                              <p className="text-[11px] text-gray-400">
                                Full Name
                              </p>

                              <p className="text-sm font-medium text-[#1C4672]">
                                {order.name || "—"}
                              </p>
                            </div>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-3">
                            <Phone size={17} className="text-[#4C86C4]" />

                            <div>
                              <p className="text-[11px] text-gray-400">
                                Phone
                              </p>

                              <p className="text-sm font-medium text-[#1C4672]">
                                {order.phone || "Not provided"}
                              </p>
                            </div>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-3">
                            <Mail size={17} className="text-[#4C86C4]" />

                            <div>
                              <p className="text-[11px] text-gray-400">
                                Email
                              </p>

                              <p className="text-sm font-medium text-[#1C4672] break-all">
                                {order.email || "Not provided"}
                              </p>
                            </div>
                          </div>

                        </div>

                      </div>

                      {/* EVENT DETAILS */}

                      <div>

                        <p className="text-xs font-bold uppercase tracking-wider text-[#4C86C4] mb-3">
                          Event Details
                        </p>

                        <div className="grid grid-cols-2 gap-3">

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <Calendar
                              size={17}
                              className="text-[#4C86C4] mb-2"
                            />

                            <p className="text-[11px] text-gray-400">
                              Event Date
                            </p>

                            <p className="text-sm font-medium text-[#1C4672]">
                              {order.eventDate || "—"}
                            </p>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <Clock
                              size={17}
                              className="text-[#4C86C4] mb-2"
                            />

                            <p className="text-[11px] text-gray-400">
                              Setup / Arrival
                            </p>

                            <p className="text-sm font-medium text-[#1C4672]">
                              {order.setupTime || "Not specified"}
                            </p>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4 col-span-2">
                            <MapPin
                              size={17}
                              className="text-[#4C86C4] mb-2"
                            />

                            <p className="text-[11px] text-gray-400">
                              Location
                            </p>

                            <p className="text-sm font-medium text-[#1C4672]">
                              {order.location || "—"}
                            </p>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <Users
                              size={17}
                              className="text-[#4C86C4] mb-2"
                            />

                            <p className="text-[11px] text-gray-400">
                              Guests
                            </p>

                            <p className="text-sm font-medium text-[#1C4672]">
                              {order.guests || "Not specified"}
                            </p>
                          </div>

                          <div className="bg-white border border-gray-100 rounded-xl p-4">
                            <GlassWater
                              size={17}
                              className="text-[#4C86C4] mb-2"
                            />

                            <p className="text-[11px] text-gray-400">
                              Chilled
                            </p>

                            <p className="text-sm font-medium text-[#1C4672]">
                              {order.chilledDrinks
                                ? "Yes"
                                : "No"}
                            </p>
                          </div>

                        </div>

                      </div>

                      {/* DRINKS */}

                      <div>

                        <p className="text-xs font-bold uppercase tracking-wider text-[#4C86C4] mb-2">
                          Drinks & Quantities
                        </p>

                        <div className="bg-white border border-gray-100 rounded-xl p-4">

                          <p className="text-sm text-gray-600 whitespace-pre-wrap leading-6">
                            {order.drinks || "—"}
                          </p>

                        </div>

                      </div>

                      {/* NOTES */}

                      {order.notes && (
                        <div>

                          <p className="text-xs font-bold uppercase tracking-wider text-[#4C86C4] mb-2">
                            Special Requests
                          </p>

                          <div className="bg-white border border-gray-100 rounded-xl p-4 flex gap-3">

                            <StickyNote
                              size={17}
                              className="text-[#4C86C4] shrink-0 mt-1"
                            />

                            <p className="text-sm text-gray-600 leading-6 whitespace-pre-wrap">
                              {order.notes}
                            </p>

                          </div>

                        </div>
                      )}

                      {/* ADMIN CONTROLS */}

                      <div className="border-t border-gray-200 pt-5">

                        <p className="text-xs font-bold uppercase tracking-wider text-[#4C86C4] mb-3">
                          Manage Booking
                        </p>

                        <div className="grid grid-cols-1 gap-3">

                          <select
                            disabled={!canApproveBulk}
                            value={order.status || "pending"}
                            onChange={(e) => {
                              if (!canApproveBulk) return;
                              updateStatus(
                                order.id,
                                e.target.value
                              );
                            }}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-[#4C86C4] disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <option value="pending">
                              Pending
                            </option>

                            <option value="confirmed">
                              Confirmed
                            </option>

                            <option value="completed">
                              Completed
                            </option>

                            <option value="cancelled">
                              Cancelled
                            </option>
                          </select>

                          <div className="flex gap-3">

                            <div className="flex-1">

                              <label className="block text-xs text-gray-400 mb-1">
                                Price
                              </label>

                              <input
                                type="number"
                                disabled={!canEditBulk}
                                value={order.price || ""}
                                onChange={(e) => {
                                  if (!canEditBulk) return;
                                  updatePrice(
                                    order.id,
                                    Number(e.target.value)
                                  );
                                }}
                                placeholder="₦0"
                                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#4C86C4] disabled:opacity-60 disabled:cursor-not-allowed"
                              />

                            </div>

                            {canApproveBulk && (
                              <button
                                onClick={() =>
                                  togglePaid(
                                    order.id,
                                    !order.paid
                                  )
                                }
                                className={`flex-1 mt-5 rounded-xl font-semibold text-sm ${
                                  order.paid
                                    ? "bg-green-600 text-white"
                                    : "bg-white border border-gray-200 text-gray-600"
                                }`}
                              >
                                {order.paid
                                  ? "✓ Paid"
                                  : "Mark Paid"}
                              </button>
                            )}

                          </div>

                        </div>

                        {canDeleteBulk && (
                          <button
                            onClick={() =>
                              setDeleteModal({
                                open: true,
                                orderId: order.id,
                              })
                            }
                            className="w-full mt-3 py-3 rounded-xl bg-red-50 text-red-600 font-semibold text-sm flex items-center justify-center gap-2"
                          >
                            <Trash2 size={16} />
                            Delete Booking
                          </button>
                        )}

                      </div>

                      {/* CREATED */}

                      <p className="text-[11px] text-gray-400 text-center">
                        Submitted {formatCreatedDate(order.createdAt)}
                      </p>

                    </div>
                  )}

                </div>
              );
            })
          )}

        </div>

        {/* =====================================================
            DESKTOP
        ===================================================== */}

        <div className="hidden md:block">

          {filteredOrders.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-3">

              {filteredOrders.map((order) => {

                const expanded = expandedId === order.id;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
                  >

                    {/* TABLE-LIKE ROW */}

                    <div className="grid grid-cols-[1.2fr_1fr_1fr_1.3fr_100px_120px_50px] gap-4 items-center p-5">

                      <div>
                        <p className="font-semibold text-[#1C4672]">
                          {order.name || "Unnamed Client"}
                        </p>

                        <p className="text-xs text-gray-400 mt-1">
                          {order.phone || "No phone"}
                        </p>
                      </div>

                      <div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#8FC0F4]/20 text-[#1C4672]">
                          {order.eventType || "Bulk Order"}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar size={15} className="text-[#4C86C4]" />
                          {order.eventDate || "—"}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                          <Clock size={13} />
                          Setup: {order.setupTime || "—"}
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <MapPin size={15} className="text-[#4C86C4]" />

                          <span className="truncate">
                            {order.location || "—"}
                          </span>
                        </div>

                        <p className="text-xs text-gray-400 mt-1">
                          {order.guests || "—"} guests
                        </p>
                      </div>

                      <div>
                        <span
                          className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full ${
                            getStatusStyle(order.status)
                          }`}
                        >
                          {order.status || "pending"}
                        </span>
                      </div>

                      <div className="text-center">

                        <input
                          type="number"
                          disabled={!canEditBulk}
                          value={order.price || ""}
                          onChange={(e) => {
                            if (!canEditBulk) return;
                            updatePrice(
                              order.id,
                              Number(e.target.value)
                            );
                          }}
                          placeholder="₦"
                          className="w-24 border border-gray-200 rounded-lg p-2 text-center text-sm outline-none focus:border-[#4C86C4] disabled:opacity-60 disabled:cursor-not-allowed"
                        />

                        {canApproveBulk ? (
                          <button
                            onClick={() =>
                              togglePaid(
                                order.id,
                                !order.paid
                              )
                            }
                            className={`block mx-auto mt-2 text-[11px] font-semibold ${
                              order.paid
                                ? "text-green-600"
                                : "text-gray-400"
                            }`}
                          >
                            {order.paid
                              ? "Paid"
                              : "Unpaid"}
                          </button>
                        ) : (
                          <span
                            className={`block mx-auto mt-2 text-[11px] font-semibold ${
                              order.paid
                                ? "text-green-600"
                                : "text-gray-400"
                            }`}
                          >
                            {order.paid ? "Paid" : "Unpaid"}
                          </span>
                        )}

                      </div>

                      <div className="flex justify-end">

                        <button
                          onClick={() =>
                            setExpandedId(
                              expanded
                                ? null
                                : order.id
                            )
                          }
                          className="w-9 h-9 rounded-lg bg-gray-50 text-gray-500 flex items-center justify-center hover:bg-[#8FC0F4]/20 hover:text-[#1C4672]"
                        >
                          {expanded ? (
                            <ChevronUp size={18} />
                          ) : (
                            <ChevronDown size={18} />
                          )}
                        </button>

                      </div>

                    </div>

                    {/* EXPANDED DESKTOP */}

                    {expanded && (
                      <div className="border-t border-gray-100 bg-[#FAFCFE] p-6">

                        <div className="grid grid-cols-3 gap-5">

                          {/* CUSTOMER */}

                          <div className="bg-white border border-gray-100 rounded-2xl p-5">

                            <h3 className="font-semibold text-[#1C4672] mb-4">
                              Customer
                            </h3>

                            <div className="space-y-4">

                              <div className="flex gap-3">
                                <User size={17} className="text-[#4C86C4]" />

                                <div>
                                  <p className="text-xs text-gray-400">
                                    Name
                                  </p>

                                  <p className="text-sm font-medium">
                                    {order.name || "—"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex gap-3">
                                <Phone size={17} className="text-[#4C86C4]" />

                                <div>
                                  <p className="text-xs text-gray-400">
                                    Phone
                                  </p>

                                  <p className="text-sm font-medium">
                                    {order.phone || "Not provided"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex gap-3">
                                <Mail size={17} className="text-[#4C86C4]" />

                                <div>
                                  <p className="text-xs text-gray-400">
                                    Email
                                  </p>

                                  <p className="text-sm font-medium break-all">
                                    {order.email || "Not provided"}
                                  </p>
                                </div>
                              </div>

                            </div>

                          </div>

                          {/* EVENT */}

                          <div className="bg-white border border-gray-100 rounded-2xl p-5">

                            <h3 className="font-semibold text-[#1C4672] mb-4">
                              Event Details
                            </h3>

                            <div className="space-y-4">

                              <div className="flex gap-3">
                                <Calendar
                                  size={17}
                                  className="text-[#4C86C4]"
                                />

                                <div>
                                  <p className="text-xs text-gray-400">
                                    Event Date
                                  </p>

                                  <p className="text-sm font-medium">
                                    {order.eventDate || "—"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex gap-3">
                                <Clock
                                  size={17}
                                  className="text-[#4C86C4]"
                                />

                                <div>
                                  <p className="text-xs text-gray-400">
                                    Setup / Arrival
                                  </p>

                                  <p className="text-sm font-medium">
                                    {order.setupTime || "Not specified"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex gap-3">
                                <Users
                                  size={17}
                                  className="text-[#4C86C4]"
                                />

                                <div>
                                  <p className="text-xs text-gray-400">
                                    Guests
                                  </p>

                                  <p className="text-sm font-medium">
                                    {order.guests || "Not specified"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex gap-3">
                                <MapPin
                                  size={17}
                                  className="text-[#4C86C4]"
                                />

                                <div>
                                  <p className="text-xs text-gray-400">
                                    Location
                                  </p>

                                  <p className="text-sm font-medium">
                                    {order.location || "—"}
                                  </p>
                                </div>
                              </div>

                            </div>

                          </div>

                          {/* DRINKS */}

                          <div className="bg-white border border-gray-100 rounded-2xl p-5">

                            <h3 className="font-semibold text-[#1C4672] mb-4">
                              Order Details
                            </h3>

                            <p className="text-xs text-gray-400 mb-2">
                              Drinks & Quantities
                            </p>

                            <p className="text-sm text-gray-600 whitespace-pre-wrap leading-6">
                              {order.drinks || "—"}
                            </p>

                            <div className="mt-5 pt-4 border-t border-gray-100">

                              <p className="text-xs text-gray-400">
                                Chilled Drinks
                              </p>

                              <p className="text-sm font-medium mt-1">
                                {order.chilledDrinks
                                  ? "Yes"
                                  : "No"}
                              </p>

                            </div>

                            {order.notes && (
                              <div className="mt-5 pt-4 border-t border-gray-100">

                                <p className="text-xs text-gray-400 mb-2">
                                  Special Requests
                                </p>

                                <p className="text-sm text-gray-600 whitespace-pre-wrap leading-6">
                                  {order.notes}
                                </p>

                              </div>
                            )}

                          </div>

                        </div>

                        {/* CONTROLS */}

                        <div className="mt-5 bg-white border border-gray-100 rounded-2xl p-5">

                          <div className="flex flex-col lg:flex-row lg:items-end gap-4">

                            <div className="flex-1">

                              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                                Booking Status
                              </label>

                              <select
                                disabled={!canApproveBulk}
                                value={
                                  order.status || "pending"
                                }
                                onChange={(e) => {
                                  if (!canApproveBulk) return;
                                  updateStatus(
                                    order.id,
                                    e.target.value
                                  );
                                }}
                                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-[#4C86C4] disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                <option value="pending">
                                  Pending
                                </option>

                                <option value="confirmed">
                                  Confirmed
                                </option>

                                <option value="completed">
                                  Completed
                                </option>

                                <option value="cancelled">
                                  Cancelled
                                </option>
                              </select>

                            </div>

                            <div className="w-full lg:w-40">

                              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                                Price
                              </label>

                              <input
                                type="number"
                                disabled={!canEditBulk}
                                value={order.price || ""}
                                onChange={(e) => {
                                  if (!canEditBulk) return;
                                  updatePrice(
                                    order.id,
                                    Number(e.target.value)
                                  );
                                }}
                                placeholder="₦0"
                                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#4C86C4] disabled:opacity-60 disabled:cursor-not-allowed"
                              />

                            </div>

                            {canApproveBulk && (
                              <button
                                onClick={() =>
                                  togglePaid(
                                    order.id,
                                    !order.paid
                                  )
                                }
                                className={`lg:w-36 py-3 rounded-xl text-sm font-semibold ${
                                  order.paid
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-700"
                                }`}
                              >
                                {order.paid
                                  ? "✓ Paid"
                                  : "Mark Paid"}
                              </button>
                            )}

                            {canDeleteBulk && (
                              <button
                                onClick={() =>
                                  setDeleteModal({
                                    open: true,
                                    orderId: order.id,
                                  })
                                }
                                className="lg:w-36 py-3 rounded-xl bg-red-50 text-red-600 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-100"
                              >
                                <Trash2 size={16} />
                                Delete
                              </button>
                            )}

                          </div>

                          <p className="text-[11px] text-gray-400 mt-4">
                            Submitted{" "}
                            {formatCreatedDate(order.createdAt)}
                          </p>

                        </div>

                      </div>
                    )}

                  </div>
                );
              })}

            </div>
          )}

        </div>

        {/* DELETE MODAL */}

        <DeleteConfirm
          open={deleteModal.open}
          onClose={() =>
            setDeleteModal({
              open: false,
              orderId: null,
            })
          }
          onConfirm={() =>
            confirmDelete(deleteModal.orderId)
          }
        />

      </div>
    </div>
  );
}

export default function BulkOrdersPage() {
  return (
    <RequirePagePermission
      moduleKey="bulk_orders"
      actionKey="view"
      moduleLabel="Bulk Orders"
    >
      <BulkOrdersContent />
    </RequirePagePermission>
  );
}