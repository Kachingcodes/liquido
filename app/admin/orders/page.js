"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  Search,
  X,
  MoreVertical,
  Package,
  CreditCard,
  ShoppingBag,
  MapPin,
  CalendarDays,
  Truck,
  User,
  Trash2,
  CheckCircle2,
  Circle,
  ChevronRight,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import { Quicksand } from "next/font/google";
import DeleteOrderModal from "./DeleteOrderModal";
import toast, { Toaster } from "react-hot-toast";
import { RequirePagePermission } from "../components/AccessGuard";
import { useAdminAuth } from "../context/AdminAuthContext";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["600", "700"],
});

/* =========================================================
   HELPERS
========================================================= */

const formatDate = (value) => {
  if (!value) return "Unknown date";

  if (value?.seconds) {
    return new Date(value.seconds * 1000).toLocaleString();
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString();
};

const formatMoney = (value) => {
  return `₦${Number(value || 0).toLocaleString()}`;
};

/* =========================================================
   PAGE
========================================================= */

function AdminOrdersContent() {
  const { can } = useAdminAuth();
  const canEditOrder = can("orders", "edit");
  const canApproveOrder = can("orders", "approve");
  const canDeleteOrder = can("orders", "delete");

  /* =======================================================
     DATA
  ======================================================= */

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  /* =======================================================
     FILTERS / SEARCH
  ======================================================= */

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc");

  /* =======================================================
     DRAWER
  ======================================================= */

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  /* =======================================================
     DELETE
  ======================================================= */

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  /* =======================================================
     LOAD ORDERS & POLLING
  ======================================================= */

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to load orders");
      }
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (error) {
      console.error("Failed to load orders:", error);
      toast.error("Failed to load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const timer = setInterval(fetchOrders, 30000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  /* =======================================================
     LOCAL UPDATE
  ======================================================= */

  const updateLocalOrderField = (
    firestoreId,
    field,
    value
  ) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.firestoreId === firestoreId
          ? {
              ...order,
              [field]: value,
            }
          : order
      )
    );
  };

  /* =======================================================
     CLIENT NAME
  ======================================================= */

  const handleClientNameBlur = async (
    firestoreId,
    value
  ) => {
    try {
      const res = await fetch(`/api/admin/orders/${firestoreId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientName: value }),
      });

      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || "Failed to update customer name.");
      }

      updateLocalOrderField(firestoreId, "clientName", value);
      toast.success("Customer name updated.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update customer name.");
    }
  };

  /* =======================================================
     PAYMENT STATUS
  ======================================================= */

  const handlePaymentStatusChange = async (
    firestoreId,
    isPaid
  ) => {
    const order = orders.find(
      (item) => item.firestoreId === firestoreId
    );

    if (!order) return;

    const previousPaymentStatus =
      order.paymentStatus === true;

    const previousInventoryUpdated =
      order.inventoryUpdated === true;

    try {
      const res = await fetch(`/api/admin/orders/${firestoreId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: isPaid }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || "Failed to update payment status.");
      }

      const nextInventoryUpdated =
        payload.order?.inventoryUpdated ?? (isPaid || previousInventoryUpdated);

      updateLocalOrderField(
        firestoreId,
        "paymentStatus",
        isPaid
      );
      updateLocalOrderField(
        firestoreId,
        "inventoryUpdated",
        nextInventoryUpdated
      );

      if (selectedOrder?.firestoreId === firestoreId) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                paymentStatus: isPaid,
                inventoryUpdated: nextInventoryUpdated,
              }
            : prev
        );
      }

      toast.success(
        isPaid
          ? "Order marked as paid."
          : "Order marked as unpaid."
      );
    } catch (error) {
      console.error(error);

      /*
       * Restore the previous state if something fails.
       */
      updateLocalOrderField(
        firestoreId,
        "paymentStatus",
        previousPaymentStatus
      );
      updateLocalOrderField(
        firestoreId,
        "inventoryUpdated",
        previousInventoryUpdated
      );

      if (selectedOrder?.firestoreId === firestoreId) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                paymentStatus: previousPaymentStatus,
                inventoryUpdated: previousInventoryUpdated,
              }
            : prev
        );
      }

      toast.error(
        error.message || "Failed to update payment status."
      );
    }
  };

  /* =======================================================
     DELETE ORDER
  ======================================================= */

  const handleDeleteOrder = async () => {
    if (!orderToDelete) return;

    try {
      setDeleting(true);

      const res = await fetch(
        `/api/admin/orders/${orderToDelete.firestoreId}`,
        {
          method: "DELETE",
        }
      );

      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || "Failed to delete order.");
      }

      setOrders((prev) =>
        prev.filter((item) => item.firestoreId !== orderToDelete.firestoreId)
      );

      toast.success("Order deleted successfully.");

      setDeleteModalOpen(false);
      setOrderToDelete(null);
      setSelectedOrder(null);
      setDrawerOpen(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete order.");
    } finally {
      setDeleting(false);
    }
  };

  /* =======================================================
     OPEN ORDER
  ======================================================= */

  const openOrder = (order) => {
    setSelectedOrder(order);
    setDrawerOpen(true);
  };

  /* =======================================================
     SEARCH + FILTER + SORT
  ======================================================= */

  const processedOrders = useMemo(() => {
    const searchQuery = search
      .trim()
      .toLowerCase();

    let filtered = [...orders];

    /*
     * Payment filter
     */
    if (filter === "paid") {
      filtered = filtered.filter(
        (order) => order.paymentStatus === true
      );
    }

    if (filter === "unpaid") {
      filtered = filtered.filter(
        (order) => order.paymentStatus !== true
      );
    }

    /*
     * Search
     */
    if (searchQuery) {
      filtered = filtered.filter((order) => {
        const orderId = (
          order.id ||
          order.firestoreId ||
          ""
        )
          .toString()
          .toLowerCase();

        const customer = (
          order.clientName ||
          ""
        ).toLowerCase();

        const location = (
          order.location ||
          ""
        ).toLowerCase();

        const payment = (
          order.paymentStatus === true
            ? "paid"
            : "unpaid"
        ).toLowerCase();

        const items =
          Array.isArray(order.items)
            ? order.items
                .map((item) => item.name || "")
                .join(" ")
                .toLowerCase()
            : "";

        return (
          orderId.includes(searchQuery) ||
          customer.includes(searchQuery) ||
          location.includes(searchQuery) ||
          payment.includes(searchQuery) ||
          items.includes(searchQuery)
        );
      });
    }

    /*
     * Sort
     */
    filtered.sort((a, b) => {
      const dateA = a.date?.seconds
        ? a.date.seconds * 1000
        : new Date(a.date || 0).getTime();

      const dateB = b.date?.seconds
        ? b.date.seconds * 1000
        : new Date(b.date || 0).getTime();

      return sortOrder === "desc"
        ? dateB - dateA
        : dateA - dateB;
    });

    return filtered;
  }, [orders, search, filter, sortOrder]);

  /* =======================================================
     SUMMARY
  ======================================================= */

  const totalOrders = orders.length;

  const paidOrders = orders.filter(
    (order) => order.paymentStatus === true
  ).length;

  const unpaidOrders =
    totalOrders - paidOrders;

  const totalRevenue = orders
    .filter(
      (order) => order.paymentStatus === true
    )
    .reduce(
      (sum, order) =>
        sum + Number(order.total || 0),
      0
    );

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-[#1C4672] rounded-full animate-spin mx-auto mb-4" />

          <p className="text-gray-500 text-sm">
            Loading orders...
          </p>
        </div>
      </div>
    );
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster
        position="top-right"
        reverseOrder={false}
      />

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">

            <div>
              <p className="text-xs uppercase tracking-[0.18em] font-bold text-[#4C86C4] mb-2">
                Store Management
              </p>

              <h1
                className={`${quick.className} text-2xl md:text-3xl font-bold text-[#1C4672]`}
              >
                Orders
              </h1>

              <p className="text-gray-500 text-sm md:text-base mt-1">
                View, manage and track customer orders.
              </p>
            </div>

            {/* SUMMARY CARDS */}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full lg:w-auto">

              <div className="bg-gray-50 border rounded-2xl px-4 py-3 min-w-[120px]">
                <div className="flex items-center gap-2 text-gray-400">
                  <ShoppingBag size={15} />

                  <span className="text-[11px] uppercase font-semibold">
                    Orders
                  </span>
                </div>

                <p className="text-xl font-bold text-[#1C4672] mt-1">
                  {totalOrders}
                </p>
              </div>

              <div className="bg-green-50 border border-green-100 rounded-2xl px-4 py-3 min-w-[120px]">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 size={15} />

                  <span className="text-[11px] uppercase font-semibold">
                    Paid
                  </span>
                </div>

                <p className="text-xl font-bold text-green-700 mt-1">
                  {paidOrders}
                </p>
              </div>

              <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3 min-w-[120px]">
                <div className="flex items-center gap-2 text-red-500">
                  <Circle size={15} />

                  <span className="text-[11px] uppercase font-semibold">
                    Unpaid
                  </span>
                </div>

                <p className="text-xl font-bold text-red-600 mt-1">
                  {unpaidOrders}
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3 min-w-[150px]">
                <div className="flex items-center gap-2 text-[#1C4672]">
                  <CreditCard size={15} />

                  <span className="text-[11px] uppercase font-semibold">
                    Revenue
                  </span>
                </div>

                <p className="text-lg font-bold text-[#1C4672] mt-1">
                  {formatMoney(totalRevenue)}
                </p>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* ===================================================
          MAIN
      =================================================== */}

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-5">

        {/* =================================================
            FILTER BAR
        ================================================= */}

        <div className="bg-white border rounded-2xl shadow-sm p-4 mb-5">

          <div className="flex flex-col lg:flex-row gap-3">

            {/* SEARCH */}

            <div className="relative flex-1">

              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search customer, order ID, location or product..."
                className="w-full h-12 rounded-xl border border-gray-200 bg-gray-50 pl-11 pr-4 outline-none text-sm focus:bg-white focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition"
              />

            </div>

            {/* FILTER */}

            <select
              value={filter}
              onChange={(e) =>
                setFilter(e.target.value)
              }
              className="h-12 rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm outline-none focus:border-[#4C86C4] lg:w-44"
            >
              <option value="all">
                All Orders
              </option>

              <option value="paid">
                Paid Orders
              </option>

              <option value="unpaid">
                Unpaid Orders
              </option>
            </select>

            {/* SORT */}

            <select
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value)
              }
              className="h-12 rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm outline-none focus:border-[#4C86C4] lg:w-40"
            >
              <option value="desc">
                Newest First
              </option>

              <option value="asc">
                Oldest First
              </option>
            </select>

          </div>

          {/* RESULT COUNT */}

          <div className="mt-3 text-xs text-gray-400">
            Showing{" "}
            <span className="font-semibold text-gray-600">
              {processedOrders.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-600">
              {orders.length}
            </span>{" "}
            orders
          </div>
        </div>

        {/* =================================================
            MOBILE
        ================================================= */}

        <div className="md:hidden space-y-4">

          {processedOrders.length === 0 && (
            <div className="bg-white border rounded-2xl p-10 text-center">
              <Package
                size={38}
                className="mx-auto text-gray-300 mb-3"
              />

              <h3 className="font-semibold text-gray-700">
                No orders found
              </h3>

              <p className="text-sm text-gray-400 mt-1">
                Try changing your search or filter.
              </p>
            </div>
          )}

          <AnimatePresence>
            {processedOrders.map((order) => {
              const paid =
                order.paymentStatus === true;

              return (
                <motion.div
                  key={order.firestoreId}
                  initial={{
                    opacity: 0,
                    y: 12,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  exit={{
                    opacity: 0,
                    y: -8,
                  }}
                  className="bg-white border rounded-2xl shadow-sm overflow-hidden"
                >

                  {/* CARD HEADER */}

                  <div className="p-5 border-b">

                    <div className="flex items-start justify-between gap-3">

                      <div>
                        <p className="text-[11px] text-gray-400 uppercase font-semibold tracking-wide">
                          Order
                        </p>

                        <h2 className="font-bold text-lg text-[#1C4672]">
                          #
                          {order.id ||
                            order.firestoreId.slice(
                              0,
                              8
                            )}
                        </h2>

                        <p className="text-xs text-gray-400 mt-1">
                          {formatDate(order.date)}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold ${
                          paid
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {paid
                          ? "PAID"
                          : "UNPAID"}
                      </span>

                    </div>

                  </div>

                  {/* CARD BODY */}

                  <div className="p-5 space-y-3">

                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#1C4672]">
                        <User size={17} />
                      </div>

                      <div>
                        <p className="text-[11px] text-gray-400">
                          Customer
                        </p>

                        <p className="text-sm font-semibold">
                          {order.clientName ||
                            "Not Assigned"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#1C4672]">
                        <MapPin size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] text-gray-400">
                          Location
                        </p>

                        <p className="text-sm font-medium truncate">
                          {order.location ||
                            "Not provided"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#1C4672]">
                        <ShoppingBag size={17} />
                      </div>

                      <div>
                        <p className="text-[11px] text-gray-400">
                          Items
                        </p>

                        <p className="text-sm font-medium">
                          {order.items?.length || 0}{" "}
                          item
                          {order.items?.length ===
                          1
                            ? ""
                            : "s"}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t flex items-center justify-between">

                      <span className="text-sm text-gray-500">
                        Order Total
                      </span>

                      <span className="text-lg font-bold text-[#1C4672]">
                        {formatMoney(
                          order.total
                        )}
                      </span>

                    </div>

                  </div>

                  {/* CARD ACTION */}

                  <div className="px-5 pb-5">

                    <button
                      onClick={() =>
                        openOrder(order)
                      }
                      className="w-full h-11 rounded-xl bg-[#1C4672] hover:bg-[#16395d] text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
                    >
                      View Order

                      <ChevronRight size={17} />
                    </button>

                  </div>

                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* =================================================
            DESKTOP TABLE
        ================================================= */}

        <div className="hidden md:block bg-white border rounded-2xl shadow-sm overflow-hidden">

          <div className="overflow-x-auto">

            <table className="w-full">

              <thead className="bg-gray-50 border-b">

                <tr>

                  <th className="px-6 py-4 text-left text-xs uppercase tracking-wide text-gray-500 font-bold">
                    Order
                  </th>

                  <th className="px-6 py-4 text-left text-xs uppercase tracking-wide text-gray-500 font-bold">
                    Customer
                  </th>

                  <th className="px-6 py-4 text-left text-xs uppercase tracking-wide text-gray-500 font-bold">
                    Date
                  </th>

                  <th className="px-6 py-4 text-left text-xs uppercase tracking-wide text-gray-500 font-bold">
                    Location
                  </th>

                  <th className="px-6 py-4 text-left text-xs uppercase tracking-wide text-gray-500 font-bold">
                    Total
                  </th>

                  <th className="px-6 py-4 text-left text-xs uppercase tracking-wide text-gray-500 font-bold">
                    Payment
                  </th>

                  <th className="px-6 py-4 text-right"></th>

                </tr>

              </thead>

              <tbody>

                {processedOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-14 text-center"
                    >
                      <Package
                        size={40}
                        className="mx-auto text-gray-300 mb-3"
                      />

                      <p className="font-semibold text-gray-600">
                        No orders found
                      </p>

                      <p className="text-sm text-gray-400 mt-1">
                        Try changing your search
                        or filter.
                      </p>
                    </td>
                  </tr>
                )}

                <AnimatePresence>
                  {processedOrders.map((order) => {
                    const paid =
                      order.paymentStatus ===
                      true;

                    return (
                      <motion.tr
                        key={order.firestoreId}
                        initial={{
                          opacity: 0,
                        }}
                        animate={{
                          opacity: 1,
                        }}
                        exit={{
                          opacity: 0,
                        }}
                        className="border-b last:border-b-0 hover:bg-gray-50 transition"
                      >

                        {/* ORDER */}

                        <td className="px-6 py-5">

                          <p className="font-bold text-[#1C4672]">
                            #
                            {order.id ||
                              order.firestoreId.slice(
                                0,
                                8
                              )}
                          </p>

                          <p className="text-xs text-gray-400 mt-1">
                            {order.items?.length ||
                              0}{" "}
                            item
                            {order.items?.length ===
                            1
                              ? ""
                              : "s"}
                          </p>

                        </td>

                        {/* CUSTOMER */}

                        <td className="px-6 py-5">

                          <p className="font-semibold text-sm">
                            {order.clientName ||
                              "Not Assigned"}
                          </p>

                        </td>

                        {/* DATE */}

                        <td className="px-6 py-5">

                          <p className="text-sm">
                            {formatDate(
                              order.date
                            )}
                          </p>

                        </td>

                        {/* LOCATION */}

                        <td className="px-6 py-5 max-w-[220px]">

                          <div className="flex items-center gap-2">

                            <MapPin
                              size={15}
                              className="text-gray-400 shrink-0"
                            />

                            <span className="text-sm truncate">
                              {order.location ||
                                "Not provided"}
                            </span>

                          </div>

                        </td>

                        {/* TOTAL */}

                        <td className="px-6 py-5">

                          <span className="font-bold text-[#1C4672]">
                            {formatMoney(
                              order.total
                            )}
                          </span>

                        </td>

                        {/* PAYMENT */}

                        <td className="px-6 py-5">

                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold ${
                              paid
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {paid ? (
                              <CheckCircle2
                                size={13}
                              />
                            ) : (
                              <Circle
                                size={13}
                              />
                            )}

                            {paid
                              ? "PAID"
                              : "UNPAID"}
                          </span>

                        </td>

                        {/* ACTION */}

                        <td className="px-6 py-5 text-right">

                          <button
                            onClick={() =>
                              openOrder(order)
                            }
                            className="w-9 h-9 rounded-xl hover:bg-gray-100 flex items-center justify-center ml-auto transition"
                          >
                            <MoreVertical
                              size={18}
                              className="text-gray-500"
                            />
                          </button>

                        </td>

                      </motion.tr>
                    );
                  })}
                </AnimatePresence>

              </tbody>

            </table>

          </div>
        </div>
      </div>

      {/* ===================================================
          ORDER DRAWER
      =================================================== */}

      <AnimatePresence>
        {drawerOpen && selectedOrder && (
          <>
            {/* OVERLAY */}

            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              exit={{
                opacity: 0,
              }}
              onClick={() =>
                setDrawerOpen(false)
              }
              className="fixed inset-0 bg-[#071827]/60 backdrop-blur-sm z-40"
            />

            {/* DRAWER */}

            <motion.div
              initial={{
                x: "100%",
              }}
              animate={{
                x: 0,
              }}
              exit={{
                x: "100%",
              }}
              transition={{
                type: "spring",
                damping: 28,
                stiffness: 260,
              }}
              className="fixed right-0 top-0 h-screen w-full md:w-[470px] bg-white shadow-2xl z-50 flex flex-col"
            >

              {/* DRAWER HEADER */}

              <div className="relative bg-[#1C4672] text-white px-6 py-6 overflow-hidden">

                <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-[#4C86C4]/30" />

                <div className="absolute -bottom-20 -left-20 w-40 h-40 rounded-full bg-[#8FC0F4]/10" />

                <div className="relative z-10 flex items-start justify-between">

                  <div>

                    <p className="text-[#8FC0F4] text-[11px] uppercase tracking-[0.18em] font-bold mb-1">
                      Order Details
                    </p>

                    <h2 className="text-xl font-bold">
                      #
                      {selectedOrder.id ||
                        selectedOrder.firestoreId.slice(
                          0,
                          8
                        )}
                    </h2>

                    <p className="text-white/60 text-xs mt-1">
                      {formatDate(
                        selectedOrder.date
                      )}
                    </p>

                  </div>

                  <button
                    onClick={() =>
                      setDrawerOpen(false)
                    }
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
                  >
                    <X size={18} />
                  </button>

                </div>

              </div>

              {/* DRAWER CONTENT */}

              <div className="flex-1 overflow-y-auto">

                <div className="p-6 space-y-7">

                  {/* CUSTOMER */}

                  <section>

                    <div className="flex items-center justify-between mb-3">

                      <div>
                        <h3 className="font-bold text-[#1C4672]">
                          Customer
                        </h3>

                        <p className="text-xs text-gray-400 mt-1">
                          Customer information
                        </p>
                      </div>

                      <User
                        size={18}
                        className="text-gray-300"
                      />

                    </div>

                    <input
                      type="text"
                      disabled={!canEditOrder}
                      value={
                        selectedOrder.clientName ??
                        ""
                      }
                      onChange={(e) => {
                        if (!canEditOrder) return;
                        const value =
                          e.target.value;

                        updateLocalOrderField(
                          selectedOrder.firestoreId,
                          "clientName",
                          value
                        );

                        setSelectedOrder(
                          (prev) =>
                            prev
                              ? {
                                  ...prev,
                                  clientName:
                                    value,
                                }
                              : prev
                        );
                      }}
                      onBlur={(e) => {
                        if (!canEditOrder) return;
                        handleClientNameBlur(
                          selectedOrder.firestoreId,
                          e.target.value
                        );
                      }}
                      placeholder="Customer name"
                      className="w-full border border-gray-200 bg-gray-50 rounded-xl px-4 py-3 text-sm outline-none focus:bg-white focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    />

                  </section>

                  {/* PAYMENT */}

                  <section>

                    <div className="flex items-center justify-between mb-3">

                      <div>
                        <h3 className="font-bold text-[#1C4672]">
                          Payment Status
                        </h3>

                        <p className="text-xs text-gray-400 mt-1">
                          Update payment confirmation
                        </p>
                      </div>

                      <CreditCard
                        size={18}
                        className="text-gray-300"
                      />

                    </div>

                    <select
                      disabled={!canApproveOrder}
                      value={
                        selectedOrder.paymentStatus
                          ? "paid"
                          : "unpaid"
                      }
                      onChange={(e) => {
                        if (!canApproveOrder) return;
                        const isPaid =
                          e.target.value ===
                          "paid";

                        updateLocalOrderField(
                          selectedOrder.firestoreId,
                          "paymentStatus",
                          isPaid
                        );

                        setSelectedOrder(
                          (prev) =>
                            prev
                              ? {
                                  ...prev,
                                  paymentStatus:
                                    isPaid,
                                }
                              : prev
                        );

                        handlePaymentStatusChange(
                          selectedOrder.firestoreId,
                          isPaid
                        );
                      }}
                      className={`w-full border rounded-xl px-4 py-3 text-sm font-semibold outline-none transition disabled:opacity-60 disabled:cursor-not-allowed ${
                        selectedOrder.paymentStatus
                          ? "border-green-200 bg-green-50 text-green-700"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                    >
                      <option value="unpaid">
                        Unpaid
                      </option>

                      <option value="paid">
                        Paid
                      </option>
                    </select>

                  </section>

                  {/* ORDER INFORMATION */}

                  <section>

                    <h3 className="font-bold text-[#1C4672] mb-3">
                      Order Information
                    </h3>

                    <div className="rounded-2xl bg-gray-50 border border-gray-100 p-5 space-y-4">

                      <div className="flex items-start gap-3">

                        <CalendarDays
                          size={17}
                          className="text-[#4C86C4] mt-0.5"
                        />

                        <div>
                          <p className="text-[11px] text-gray-400 uppercase font-semibold">
                            Order Date
                          </p>

                          <p className="text-sm font-medium mt-1">
                            {formatDate(
                              selectedOrder.date
                            )}
                          </p>
                        </div>

                      </div>

                      <div className="flex items-start gap-3">

                        <MapPin
                          size={17}
                          className="text-[#4C86C4] mt-0.5"
                        />

                        <div>
                          <p className="text-[11px] text-gray-400 uppercase font-semibold">
                            Delivery Location
                          </p>

                          <p className="text-sm font-medium mt-1">
                            {selectedOrder.location ||
                              "Not provided"}
                          </p>
                        </div>

                      </div>

                      <div className="flex items-start gap-3">

                        <Truck
                          size={17}
                          className="text-[#4C86C4] mt-0.5"
                        />

                        <div>
                          <p className="text-[11px] text-gray-400 uppercase font-semibold">
                            Delivery
                          </p>

                          <p className="text-sm font-medium mt-1">
                            {selectedOrder.time
                              ? new Date(
                                  selectedOrder.time
                                ).toLocaleString()
                              : "--"}
                          </p>
                        </div>

                      </div>

                      <div className="flex items-start gap-3">

                        <CreditCard
                          size={17}
                          className="text-[#4C86C4] mt-0.5"
                        />

                        <div>
                          <p className="text-[11px] text-gray-400 uppercase font-semibold">
                            Payment Method
                          </p>

                          <p className="text-sm font-medium mt-1">
                            {selectedOrder.payment ||
                              "Not specified"}
                          </p>
                        </div>

                      </div>

                    </div>

                  </section>

                  {/* ITEMS */}

                  <section>

                    <div className="flex items-center justify-between mb-3">

                      <div>
                        <h3 className="font-bold text-[#1C4672]">
                          Ordered Items
                        </h3>

                        <p className="text-xs text-gray-400 mt-1">
                          {selectedOrder.items
                            ?.length || 0}{" "}
                          item
                          {selectedOrder.items
                            ?.length === 1
                            ? ""
                            : "s"}
                        </p>
                      </div>

                      <ShoppingBag
                        size={18}
                        className="text-gray-300"
                      />

                    </div>

                    <div className="space-y-3">

                      {selectedOrder.items
                        ?.length ? (
                        selectedOrder.items.map(
                          (item, index) => (
                            <div
                              key={
                                item.id ||
                                `${item.productId}-${index}`
                              }
                              className="border border-gray-100 rounded-2xl p-4 bg-white shadow-sm"
                            >

                              <div className="flex items-start justify-between gap-4">

                                <div className="min-w-0">

                                  <p className="font-semibold text-sm text-gray-800">
                                    {item.name ||
                                      "Unnamed Product"}
                                  </p>

                                  {(item.volume ||
                                    item.packSize) && (
                                    <p className="text-xs text-gray-400 mt-1">
                                      {item.volume &&
                                        `${item.volume}`}
                                      {item.volume &&
                                        item.packSize &&
                                        " • "}
                                      {item.packSize &&
                                        `${item.packSize}`}
                                    </p>
                                  )}

                                  <p className="text-xs text-gray-500 mt-2">
                                    Qty:{" "}
                                    {item.qty}
                                  </p>

                                </div>

                                <p className="font-bold text-sm text-[#1C4672] whitespace-nowrap">
                                  {formatMoney(
                                    Number(
                                      item.price ||
                                        0
                                    ) *
                                      Number(
                                        item.qty ||
                                          0
                                      )
                                  )}
                                </p>

                              </div>

                            </div>
                          )
                        )
                      ) : (
                        <div className="rounded-2xl bg-gray-50 p-5 text-center text-sm text-gray-400">
                          No items recorded.
                        </div>
                      )}

                    </div>

                  </section>

                  {/* TOTAL */}

                  <section>

                    <div className="rounded-2xl bg-[#F5F9FD] border border-[#8FC0F4]/20 p-5">

                      <div className="flex justify-between items-center">

                        <span className="text-sm text-gray-500">
                          Order Total
                        </span>

                        <span className="text-2xl font-bold text-[#1C4672]">
                          {formatMoney(
                            selectedOrder.total
                          )}
                        </span>

                      </div>

                    </div>

                  </section>

                </div>
              </div>

              {/* DRAWER FOOTER */}

              {canDeleteOrder && (
                <div className="border-t bg-white p-4">

                  <button
                    onClick={() => {
                      setOrderToDelete(
                        selectedOrder
                      );

                      setDeleteModalOpen(true);
                    }}
                    className="w-full h-11 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Trash2 size={17} />

                    Delete Order
                  </button>

                </div>
              )}

            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ===================================================
          DELETE MODAL
      =================================================== */}

      <DeleteOrderModal
        open={deleteModalOpen}
        loading={deleting}
        orderId={orderToDelete?.id}
        onClose={() => {
          if (deleting) return;

          setDeleteModalOpen(false);
          setOrderToDelete(null);
        }}
        onConfirm={handleDeleteOrder}
      />
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <RequirePagePermission
      moduleKey="orders"
      actionKey="view"
      moduleLabel="Regular Orders"
    >
      <AdminOrdersContent />
    </RequirePagePermission>
  );
}