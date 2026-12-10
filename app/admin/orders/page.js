"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Package,
  CreditCard,
  ShoppingBag,
  MapPin,
  CheckCircle2,
  Circle,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  Clock,
  XCircle,
} from "lucide-react";
import { Quicksand } from "next/font/google";
import DeleteOrderModal from "./DeleteOrderModal";
import OrderDetailsDrawer from "./OrderDetailsDrawer";
import OrderActionMenu from "./OrderActionMenu";
import toast, { Toaster } from "react-hot-toast";
import { RequirePagePermission } from "../components/AccessGuard";
import { useAdminAuth } from "../context/AdminAuthContext";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["600", "700"],
});

const PAGE_SIZE = 10;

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

function getOrderTimestamp(order) {
  if (order?.date?.seconds) return order.date.seconds * 1000;
  const ms = new Date(order?.date || 0).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

const ORDER_STATUS_PILL = {
  processing: {
    label: "Processing",
    className:
      "bg-[#F0F6FC] dark:bg-[#18263E] text-[#1C4672] dark:text-[#8FC0F4] border-[#1C4672]/15 dark:border-[#243958]",
    icon: Clock,
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-400/20",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    className:
      "bg-slate-100 dark:bg-slate-700/40 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600/40",
    icon: XCircle,
  },
};

function AdminOrdersContent() {
  const { can } = useAdminAuth();
  const canEditOrder = can("orders", "edit");
  const canApproveOrder = can("orders", "approve");
  const canDeleteOrder = can("orders", "delete");

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Navigation, search & filters
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // Drawer & Delete modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const updateLocalOrderField = (firestoreId, field, value) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.firestoreId === firestoreId ? { ...order, [field]: value } : order
      )
    );
  };

  const handleClientNameChange = (firestoreId, value) => {
    if (!canEditOrder) return;
    updateLocalOrderField(firestoreId, "clientName", value);
    setSelectedOrder((prev) =>
      prev?.firestoreId === firestoreId ? { ...prev, clientName: value } : prev
    );
  };

  const handleClientNameBlur = async (firestoreId, value) => {
    if (!canEditOrder) return;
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
      toast.error(error.message || "Failed to update customer name.");
    }
  };

  const handlePaymentStatusChange = async (firestoreId, isPaid) => {
    const order = orders.find((item) => item.firestoreId === firestoreId);
    if (!order) return;

    const previousPaymentStatus = order.paymentStatus === true;
    const previousInventoryUpdated = order.inventoryUpdated === true;
    const previousOrderStatus = order.orderStatus;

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

      const updated = payload.order || {};
      const nextInventoryUpdated =
        updated.inventoryUpdated ?? (isPaid || previousInventoryUpdated);
      const nextOrderStatus =
        updated.orderStatus || (isPaid ? "completed" : "processing");

      setOrders((prev) =>
        prev.map((item) =>
          item.firestoreId === firestoreId
            ? {
                ...item,
                paymentStatus: isPaid,
                inventoryUpdated: nextInventoryUpdated,
                orderStatus: nextOrderStatus,
              }
            : item
        )
      );

      if (selectedOrder?.firestoreId === firestoreId) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                paymentStatus: isPaid,
                inventoryUpdated: nextInventoryUpdated,
                orderStatus: nextOrderStatus,
              }
            : prev
        );
      }

      toast.success(
        isPaid ? "Order marked as paid." : "Order marked as unpaid."
      );
    } catch (error) {
      console.error(error);
      setOrders((prev) =>
        prev.map((item) =>
          item.firestoreId === firestoreId
            ? {
                ...item,
                paymentStatus: previousPaymentStatus,
                inventoryUpdated: previousInventoryUpdated,
                orderStatus: previousOrderStatus,
              }
            : item
        )
      );
      if (selectedOrder?.firestoreId === firestoreId) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                paymentStatus: previousPaymentStatus,
                inventoryUpdated: previousInventoryUpdated,
                orderStatus: previousOrderStatus,
              }
            : prev
        );
      }
      toast.error(error.message || "Failed to update payment status.");
    }
  };

  const handleOrderStatusChange = async (firestoreId, nextStatus) => {
    const order = orders.find((item) => item.firestoreId === firestoreId);
    if (!order) return;

    const previousStatus = order.orderStatus;

    try {
      const res = await fetch(`/api/admin/orders/${firestoreId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus: nextStatus }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || "Failed to update order status.");
      }

      const resolvedStatus = payload.order?.orderStatus || nextStatus;
      updateLocalOrderField(firestoreId, "orderStatus", resolvedStatus);

      if (selectedOrder?.firestoreId === firestoreId) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, orderStatus: resolvedStatus } : prev
        );
      }

      toast.success(`Order status updated to ${resolvedStatus}.`);
    } catch (error) {
      console.error(error);
      updateLocalOrderField(firestoreId, "orderStatus", previousStatus);
      toast.error(error.message || "Failed to update order status.");
    }
  };

  const handleDeleteOrder = async () => {
    if (!orderToDelete) return;

    try {
      setDeleting(true);
      const res = await fetch(
        `/api/admin/orders/${orderToDelete.firestoreId}`,
        { method: "DELETE" }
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
      toast.error(error.message || "Failed to delete order.");
    } finally {
      setDeleting(false);
    }
  };

  const openOrder = (order) => {
    setSelectedOrder(order);
    setDrawerOpen(true);
  };

  // Dynamic summary metrics & tab counts
  const summary = useMemo(() => {
    const totalOrders = orders.length;
    const paidOrders = orders.filter((o) => o.paymentStatus === true).length;
    const unpaidOrders = totalOrders - paidOrders;
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === true)
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const processingCount = orders.filter(
      (o) =>
        (o.orderStatus || (o.paymentStatus ? "completed" : "processing")) ===
        "processing"
    ).length;
    const completedCount = orders.filter(
      (o) =>
        (o.orderStatus || (o.paymentStatus ? "completed" : "processing")) ===
        "completed"
    ).length;
    const cancelledCount = orders.filter(
      (o) => o.orderStatus === "cancelled"
    ).length;

    return {
      totalOrders,
      paidOrders,
      unpaidOrders,
      totalRevenue,
      tabCounts: {
        all: totalOrders,
        paid: paidOrders,
        unpaid: unpaidOrders,
        processing: processingCount,
        completed: completedCount,
        cancelled: cancelledCount,
      },
    };
  }, [orders]);

  const statusTabs = useMemo(
    () => [
      { id: "all", label: "All Orders", count: summary.tabCounts.all },
      { id: "paid", label: "Paid", count: summary.tabCounts.paid },
      { id: "unpaid", label: "Unpaid", count: summary.tabCounts.unpaid },
      {
        id: "processing",
        label: "Processing",
        count: summary.tabCounts.processing,
      },
      {
        id: "completed",
        label: "Completed",
        count: summary.tabCounts.completed,
      },
      {
        id: "cancelled",
        label: "Cancelled",
        count: summary.tabCounts.cancelled,
      },
    ],
    [summary.tabCounts]
  );

  // Search + tab + payment + date + sort pipeline
  const processedOrders = useMemo(() => {
    const searchQuery = search.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();

    const filtered = orders.filter((order) => {
      const isPaid = order.paymentStatus === true;
      const derivedStatus =
        order.orderStatus || (isPaid ? "completed" : "processing");

      // Status tab filter
      if (activeTab === "paid" && !isPaid) return false;
      if (activeTab === "unpaid" && isPaid) return false;
      if (
        ["processing", "completed", "cancelled"].includes(activeTab) &&
        derivedStatus !== activeTab
      ) {
        return false;
      }

      // Secondary payment dropdown filter
      if (paymentFilter === "paid" && !isPaid) return false;
      if (paymentFilter === "unpaid" && isPaid) return false;

      // Date preset filter
      if (dateFilter !== "all") {
        const ts = getOrderTimestamp(order);
        if (!ts) return false;
        if (dateFilter === "today" && ts < startOfToday) return false;
        if (
          dateFilter === "7d" &&
          ts < now.getTime() - 7 * 24 * 60 * 60 * 1000
        ) {
          return false;
        }
        if (
          dateFilter === "30d" &&
          ts < now.getTime() - 30 * 24 * 60 * 60 * 1000
        ) {
          return false;
        }
      }

      // Search across customer, order ID, location, payment status, or product name
      if (searchQuery) {
        const orderId = String(order.id || order.firestoreId || "").toLowerCase();
        const customer = String(order.clientName || "").toLowerCase();
        const location = String(order.location || "").toLowerCase();
        const payment = isPaid ? "paid" : "unpaid";
        const items = Array.isArray(order.items)
          ? order.items
              .map((item) => item.name || "")
              .join(" ")
              .toLowerCase()
          : "";

        if (
          !orderId.includes(searchQuery) &&
          !customer.includes(searchQuery) &&
          !location.includes(searchQuery) &&
          !payment.includes(searchQuery) &&
          !items.includes(searchQuery)
        ) {
          return false;
        }
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (sortOrder === "total_desc") {
        return Number(b.total || 0) - Number(a.total || 0);
      }
      if (sortOrder === "total_asc") {
        return Number(a.total || 0) - Number(b.total || 0);
      }
      const dateA = getOrderTimestamp(a);
      const dateB = getOrderTimestamp(b);
      return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [orders, activeTab, paymentFilter, dateFilter, search, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(processedOrders.length / PAGE_SIZE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return processedOrders.slice(start, start + PAGE_SIZE);
  }, [processedOrders, safePage]);

  const startItem =
    processedOrders.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(safePage * PAGE_SIZE, processedOrders.length);

  const hasActiveFilters =
    activeTab !== "all" ||
    Boolean(search.trim()) ||
    paymentFilter !== "all" ||
    dateFilter !== "all" ||
    sortOrder !== "desc";

  const handleResetFilters = () => {
    setActiveTab("all");
    setSearch("");
    setPaymentFilter("all");
    setDateFilter("all");
    setSortOrder("desc");
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50/70 dark:bg-[#0B1220] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-slate-200 border-t-[#1C4672] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
            Loading orders...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#0B1220] transition-colors">
      <Toaster position="top-right" reverseOrder={false} />

      {/* Page Header & 4 Summary Cards */}
      <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1E304A] transition-colors">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#4C86C4] dark:text-[#8FC0F4] mb-2"
              >
                <span>Store Management</span>
                <ChevronRight size={13} aria-hidden="true" />
                <span className="text-[#1C4672] dark:text-white">Orders</span>
              </nav>

              <h1
                className={`${quick.className} text-2xl md:text-3xl font-bold text-[#1C4672] dark:text-white tracking-tight`}
              >
                Orders
              </h1>

              <p className="text-slate-500 dark:text-slate-400 text-sm md:text-base mt-1">
                View, manage, and track storefront customer orders and payments.
              </p>
            </div>

            {/* Four Compact Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 w-full lg:w-auto">
              {/* Total Orders */}
              <div className="bg-slate-50/90 dark:bg-[#18263E] border border-slate-200/80 dark:border-[#243958] rounded-2xl px-4 py-3.5 min-w-[135px]">
                <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                  <span className="text-[11px] uppercase font-bold tracking-wider">
                    Total Orders
                  </span>
                  <ShoppingBag size={15} className="text-[#1C4672] dark:text-[#8FC0F4]" />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-[#1C4672] dark:text-white mt-1.5 tabular-nums">
                  {summary.totalOrders}
                </p>
              </div>

              {/* Paid Orders */}
              <div className="bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 rounded-2xl px-4 py-3.5 min-w-[135px]">
                <div className="flex items-center justify-between gap-2 text-emerald-700 dark:text-emerald-300">
                  <span className="text-[11px] uppercase font-bold tracking-wider">
                    Paid Orders
                  </span>
                  <CheckCircle2 size={15} />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1.5 tabular-nums">
                  {summary.paidOrders}
                </p>
              </div>

              {/* Unpaid Orders */}
              <div className="bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200/70 dark:border-rose-500/20 rounded-2xl px-4 py-3.5 min-w-[135px]">
                <div className="flex items-center justify-between gap-2 text-rose-600 dark:text-rose-300">
                  <span className="text-[11px] uppercase font-bold tracking-wider">
                    Unpaid Orders
                  </span>
                  <Circle size={15} />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1.5 tabular-nums">
                  {summary.unpaidOrders}
                </p>
              </div>

              {/* Revenue */}
              <div className="bg-[#F0F6FC] dark:bg-[#18263E] border border-[#1C4672]/15 dark:border-[#243958] rounded-2xl px-4 py-3.5 min-w-[155px]">
                <div className="flex items-center justify-between gap-2 text-[#1C4672] dark:text-[#8FC0F4]">
                  <span className="text-[11px] uppercase font-bold tracking-wider">
                    Revenue
                  </span>
                  <CreditCard size={15} />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-[#1C4672] dark:text-white mt-1.5 tabular-nums">
                  {formatMoney(summary.totalRevenue)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 md:py-6 space-y-4">
        {/* Horizontal Status Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Order status navigation"
          className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm p-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar transition-colors"
        >
          {statusTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === "paid" || tab.id === "unpaid") {
                    setPaymentFilter("all");
                  }
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isActive
                    ? "bg-[#1C4672] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#18263E]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 dark:bg-[#18263E] text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm p-4 transition-colors">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-0">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search customer, order ID, location or product..."
                aria-label="Search orders"
                className="w-full h-[42px] rounded-xl border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] pl-10 pr-4 outline-none text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#111C2E] focus:border-[#1C4672] focus:ring-3 focus:ring-[#8FC0F4]/25 transition"
              />
            </div>

            {/* Filter Selects + Reset */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-3 shrink-0">
              <select
                value={paymentFilter}
                onChange={(e) => {
                  setPaymentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by payment status"
                className="w-full lg:w-40 py-2.5 leading-5 rounded-xl border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] px-3.5 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-[#1C4672] transition cursor-pointer"
              >
                <option value="all">All Payments</option>
                <option value="paid">Paid Orders</option>
                <option value="unpaid">Unpaid Orders</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by date range"
                className="w-full lg:w-36 py-2.5 leading-5 rounded-xl border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] px-3.5 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-[#1C4672] transition cursor-pointer"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Sort orders"
                className="w-full lg:w-40 py-2.5 leading-5 rounded-xl border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1220] px-3.5 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-[#1C4672] transition cursor-pointer"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
                <option value="total_desc">Highest Total</option>
                <option value="total_asc">Lowest Total</option>
              </select>

              <button
                type="button"
                onClick={handleResetFilters}
                disabled={!hasActiveFilters}
                className="h-[42px] px-4 shrink-0 rounded-xl border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#18263E] text-slate-600 dark:text-slate-200 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-[#1E304A] hover:text-[#1C4672] transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <RotateCcw size={15} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Cards View */}
        <div className="md:hidden space-y-4">
          {paginatedOrders.length === 0 ? (
            <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl p-10 text-center shadow-sm">
              <Package size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
              <h3 className="font-bold text-slate-800 dark:text-white">
                No orders found
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Try changing your search or filter criteria.
              </p>
            </div>
          ) : (
            paginatedOrders.map((order) => {
              const paid = order.paymentStatus === true;
              const derivedStatus =
                order.orderStatus || (paid ? "completed" : "processing");
              const statusMeta =
                ORDER_STATUS_PILL[derivedStatus] || ORDER_STATUS_PILL.processing;
              const StatusIcon = statusMeta.icon;

              return (
                <div
                  key={order.firestoreId}
                  onClick={() => openOrder(order)}
                  className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm overflow-visible cursor-pointer transition hover:border-[#4C86C4]/50"
                >
                  <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#1E304A] flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-base sm:text-lg text-[#1C4672] dark:text-[#8FC0F4] tracking-tight tabular-nums">
                        #{order.id || order.firestoreId.slice(0, 8)}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {formatDate(order.date)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          paid
                            ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-400/20"
                            : "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-400/20"
                        }`}
                      >
                        {paid ? "PAID" : "UNPAID"}
                      </span>

                      <OrderActionMenu
                        order={order}
                        canApproveOrder={canApproveOrder}
                        canEditOrder={canEditOrder}
                        canDeleteOrder={canDeleteOrder}
                        onView={openOrder}
                        onPaymentToggle={handlePaymentStatusChange}
                        onOrderStatusChange={handleOrderStatusChange}
                        onDelete={(target) => {
                          setOrderToDelete(target);
                          setDeleteModalOpen(true);
                        }}
                      />
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">
                        Customer
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {order.clientName || "Not Assigned"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">
                        Location
                      </span>
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[60%] text-right">
                        {order.location || "Not provided"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">
                        Status
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.className}`}
                      >
                        <StatusIcon size={12} />
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-[#1E304A] flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        {order.items?.length || 0}{" "}
                        {order.items?.length === 1 ? "item" : "items"}
                      </span>
                      <span className="text-lg font-bold text-[#1C4672] dark:text-white tabular-nums">
                        {formatMoney(order.total)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Orders Table */}
        <div className="hidden md:block bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm transition-colors">
          <div className="overflow-x-auto rounded-t-2xl">
            <table className="w-full min-w-[920px]">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-[#18263E] border-b border-slate-200/80 dark:border-[#1E304A]">
                  <th className="px-6 py-3.5 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold rounded-tl-2xl">
                    Order ID
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                    Customer
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                    Date
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                    Location
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                    Total
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                    Payment Status
                  </th>
                  <th className="px-6 py-3.5 text-right text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold rounded-tr-2xl">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-[#1E304A]">
                {paginatedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-[#F0F6FC] dark:bg-[#18263E] flex items-center justify-center mx-auto mb-3 text-[#4C86C4] dark:text-[#8FC0F4]">
                        <Package size={26} />
                      </div>
                      <p className="font-bold text-slate-700 dark:text-white text-sm">
                        No orders found
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Try adjusting your search query or status filters.
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order, index) => {
                    const paid = order.paymentStatus === true;
                    const derivedStatus =
                      order.orderStatus || (paid ? "completed" : "processing");
                    const statusMeta =
                      ORDER_STATUS_PILL[derivedStatus] ||
                      ORDER_STATUS_PILL.processing;

                    return (
                      <tr
                        key={order.firestoreId}
                        onClick={() => openOrder(order)}
                        className="group hover:bg-[#F8FBFE] dark:hover:bg-[#162742] transition-colors duration-150 cursor-pointer"
                      >
                        {/* Order ID */}
                        <td className="px-6 py-4">
                          <span className="font-bold text-sm text-[#1C4672] dark:text-[#8FC0F4] tabular-nums group-hover:underline">
                            #{order.id || order.firestoreId.slice(0, 8)}
                          </span>
                          <p className="text-xs text-slate-400 mt-1">
                            {order.items?.length || 0}{" "}
                            {order.items?.length === 1 ? "item" : "items"}
                          </p>
                        </td>

                        {/* Customer */}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                            {order.clientName || (
                              <span className="text-slate-400 font-normal">
                                Not Assigned
                              </span>
                            )}
                          </p>
                        </td>

                        {/* Date */}
                        <td className="px-5 py-4">
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {formatDate(order.date)}
                          </p>
                        </td>

                        {/* Location */}
                        <td className="px-5 py-4 max-w-[220px]">
                          <div className="flex items-center gap-2">
                            <MapPin
                              size={14}
                              className="text-slate-400 shrink-0"
                            />
                            <span
                              title={order.location || "Not provided"}
                              className="text-sm text-slate-600 dark:text-slate-300 truncate"
                            >
                              {order.location || "Not provided"}
                            </span>
                          </div>
                        </td>

                        {/* Total */}
                        <td className="px-5 py-4">
                          <span className="font-bold text-sm text-[#1C4672] dark:text-white tabular-nums whitespace-nowrap">
                            {formatMoney(order.total)}
                          </span>
                        </td>

                        {/* Payment Status & Order Status */}
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                paid
                                  ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-400/20"
                                  : "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-400/20"
                              }`}
                            >
                              {paid ? (
                                <CheckCircle2 size={12} />
                              ) : (
                                <Circle size={12} />
                              )}
                              <span>{paid ? "PAID" : "UNPAID"}</span>
                            </span>

                            {derivedStatus === "cancelled" && (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusMeta.className}`}
                              >
                                {statusMeta.label}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end">
                            <OrderActionMenu
                              order={order}
                              canApproveOrder={canApproveOrder}
                              canEditOrder={canEditOrder}
                              canDeleteOrder={canDeleteOrder}
                              openUpward={
                                paginatedOrders.length > 2 &&
                                index >= paginatedOrders.length - 2
                              }
                              onView={openOrder}
                              onPaymentToggle={handlePaymentStatusChange}
                              onOrderStatusChange={handleOrderStatusChange}
                              onDelete={(target) => {
                                setOrderToDelete(target);
                                setDeleteModalOpen(true);
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Pagination */}
        {processedOrders.length > 0 && (
          <nav
            aria-label="Orders pagination"
            className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 transition-colors"
          >
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Showing{" "}
              <span className="font-semibold text-slate-800 dark:text-white">
                {startItem}–{endItem}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800 dark:text-white">
                {processedOrders.length}
              </span>{" "}
              {processedOrders.length === 1 ? "order" : "orders"}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                disabled={safePage <= 1}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#18263E] text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#1E304A] hover:text-[#1C4672] transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                  .filter(
                    (pageNum) =>
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      Math.abs(pageNum - safePage) <= 1
                  )
                  .reduce((acc, pageNum, idx, arr) => {
                    if (idx > 0 && pageNum - arr[idx - 1] > 1) {
                      acc.push(`ellipsis-${pageNum}`);
                    }
                    acc.push(pageNum);
                    return acc;
                  }, [])
                  .map((entry) =>
                    typeof entry === "string" ? (
                      <span
                        key={entry}
                        className="px-2 text-xs text-slate-400"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={entry}
                        type="button"
                        onClick={() => setCurrentPage(entry)}
                        aria-current={entry === safePage ? "page" : undefined}
                        className={`min-w-[36px] h-9 px-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                          entry === safePage
                            ? "bg-[#1C4672] text-white shadow-xs"
                            : "border border-slate-200/80 dark:border-[#243958] bg-white dark:bg-[#18263E] text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E304A]"
                        }`}
                      >
                        {entry}
                      </button>
                    )
                  )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage(Math.min(totalPages, safePage + 1))
                }
                disabled={safePage >= totalPages}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#18263E] text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#1E304A] hover:text-[#1C4672] transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* Order Details Drawer */}
      <OrderDetailsDrawer
        open={drawerOpen}
        order={selectedOrder}
        canEditOrder={canEditOrder}
        canApproveOrder={canApproveOrder}
        canDeleteOrder={canDeleteOrder}
        formatDate={formatDate}
        formatMoney={formatMoney}
        onClose={() => setDrawerOpen(false)}
        onClientNameChange={handleClientNameChange}
        onClientNameBlur={handleClientNameBlur}
        onPaymentStatusChange={handlePaymentStatusChange}
        onOrderStatusChange={handleOrderStatusChange}
        onDeleteClick={(order) => {
          setOrderToDelete(order);
          setDeleteModalOpen(true);
        }}
      />

      {/* Delete Modal */}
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
