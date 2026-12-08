"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Trash2,
  MessageSquare,
  HelpCircle,
  Mail,
  Phone,
  Instagram,
  Clock,
  ChevronDown,
  ChevronUp,
  Download,
  Inbox,
  AlertCircle,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import moment from "moment";
import toast from "react-hot-toast";
import { RequirePagePermission } from "../components/AccessGuard";
import { useAdminAuth } from "../context/AdminAuthContext";

const AdminMessagesContent = () => {
  const { can } = useAdminAuth();
  const canEditInquiry = can("inquiries", "edit");
  const canExportInquiry = can("inquiries", "export");
  const canDeleteInquiry = can("inquiries", "delete");

  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  // Main type filter
  const [typeFilter, setTypeFilter] = useState("all");

  // Status filter
  const [statusFilter, setStatusFilter] = useState("all");

  // Expanded card
  const [expandedId, setExpandedId] = useState(null);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  /* =========================================================
     FETCH INQUIRIES & POLLING
  ========================================================= */

  const fetchInquiries = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/inquiries", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to load inquiries");
      }
      const data = await res.json();
      setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
    } catch (error) {
      console.error("Error loading inquiries:", error);
      toast.error("Failed to load inquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInquiries();
    const timer = setInterval(fetchInquiries, 30000);
    return () => clearInterval(timer);
  }, [fetchInquiries]);

  /* =========================================================
     COUNTS
  ========================================================= */

  const counts = useMemo(() => {
    return {
      all: inquiries.length,

      contact: inquiries.filter(
        (item) => item.type === "ContactMsg"
      ).length,

      faq: inquiries.filter(
        (item) => item.type === "FAQ"
      ).length,

      new: inquiries.filter(
        (item) => item.status === "new"
      ).length,

      read: inquiries.filter(
        (item) => item.status === "read"
      ).length,
    };
  }, [inquiries]);

  /* =========================================================
     FILTER
  ========================================================= */

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((item) => {
      const matchesType =
        typeFilter === "all" ||
        (typeFilter === "contact" && item.type === "ContactMsg") ||
        (typeFilter === "faq" && item.type === "FAQ");

      const matchesStatus =
        statusFilter === "all" ||
        item.status === statusFilter;

      return matchesType && matchesStatus;
    });
  }, [inquiries, typeFilter, statusFilter]);

  /* =========================================================
     MARK AS READ
  ========================================================= */

  const markAsRead = async (id) => {
    try {
      const res = await fetch(`/api/admin/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "read" }),
      });
      if (!res.ok) throw new Error("Failed to update inquiry");

      setInquiries((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "read" } : item
        )
      );
      toast.success("Marked as read.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update inquiry.");
    }
  };

  /* =========================================================
     DELETE
  ========================================================= */

  const confirmDelete = (id) => {
    setDeleteId(id);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      setDeleting(true);

      const res = await fetch(`/api/admin/inquiries/${deleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete inquiry");

      setInquiries((prev) => prev.filter((item) => item.id !== deleteId));
      toast.success("Inquiry deleted.");

      setShowDeleteModal(false);
      setDeleteId(null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete inquiry.");
    } finally {
      setDeleting(false);
    }
  };

  /* =========================================================
     EXPORT CSV
  ========================================================= */

  const handleExportCSV = () => {
    if (!filteredInquiries.length) {
      toast.error("There are no inquiries to export.");
      return;
    }

    const headers = [
      "Type",
      "Name",
      "Contact",
      "Social",
      "Question",
      "Message",
      "Status",
      "Sent At",
    ];

    const rows = filteredInquiries.map((item) => [
      item.type || "",
      item.name || "",
      item.contact || "",
      item.social || "",
      item.question || "",
      item.message || "",
      item.status || "",
      item.createdAt
        ? moment(
            item.createdAt?.toDate ? item.createdAt.toDate() : item.createdAt
          ).format("DD/MM/YYYY, hh:mm A")
        : "",
    ]);

    const escapeCSV = (value) => {
      const stringValue = String(value ?? "");

      return `"${stringValue.replace(/"/g, '""')}"`;
    };

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.setAttribute(
      "download",
      `liquido_inquiries_${moment().format(
        "YYYYMMDD_HHmm"
      )}.csv`
    );

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    toast.success("CSV exported successfully.");
  };

  /* =========================================================
     LOADING
  ========================================================= */

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7FAFD] p-6 md:p-10">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">

            <div className="h-10 w-64 bg-gray-200 rounded-lg" />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-28 bg-white rounded-2xl"
                />
              ))}
            </div>

            <div className="h-14 bg-white rounded-2xl" />

            <div className="space-y-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-32 bg-white rounded-2xl"
                />
              ))}
            </div>

          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="min-h-screen bg-[#F7FAFD] p-5 md:p-8 lg:p-10">

      <div className="max-w-7xl mx-auto">

        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-8">

          <div>
            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-[#1C4672] flex items-center justify-center text-white">
                <Inbox size={22} />
              </div>

              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#1C4672]">
                  Inquiries
                </h1>

                <p className="text-sm text-gray-500 mt-1">
                  Manage contact messages and customer questions.
                </p>
              </div>

            </div>
          </div>

          {canExportInquiry && (
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1C4672] text-white text-sm font-semibold hover:bg-[#4C86C4] transition"
            >
              <Download size={17} />
              Export CSV
            </button>
          )}

        </div>

        {/* =====================================================
            SUMMARY CARDS
        ===================================================== */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          {/* Total */}

          <button
            onClick={() => {
              setTypeFilter("all");
              setStatusFilter("all");
            }}
            className={`text-left rounded-2xl p-5 bg-white border transition ${
              typeFilter === "all" && statusFilter === "all"
                ? "border-[#4C86C4] shadow-md"
                : "border-gray-100 hover:border-[#8FC0F4]"
            }`}
          >
            <div className="flex items-center justify-between mb-4">

              <div className="w-10 h-10 rounded-xl bg-[#8FC0F4]/25 text-[#1C4672] flex items-center justify-center">
                <Inbox size={20} />
              </div>

              <span className="text-2xl font-bold text-[#1C4672]">
                {counts.all}
              </span>

            </div>

            <p className="text-sm font-medium text-gray-500">
              Total Inquiries
            </p>
          </button>

          {/* Contact Messages */}

          <button
            onClick={() => {
              setTypeFilter("contact");
              setStatusFilter("all");
            }}
            className={`text-left rounded-2xl p-5 bg-white border transition ${
              typeFilter === "contact"
                ? "border-[#4C86C4] shadow-md"
                : "border-gray-100 hover:border-[#8FC0F4]"
            }`}
          >
            <div className="flex items-center justify-between mb-4">

              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1C4672] flex items-center justify-center">
                <MessageSquare size={20} />
              </div>

              <span className="text-2xl font-bold text-[#1C4672]">
                {counts.contact}
              </span>

            </div>

            <p className="text-sm font-medium text-gray-500">
              Contact Messages
            </p>
          </button>

          {/* FAQs */}

          <button
            onClick={() => {
              setTypeFilter("faq");
              setStatusFilter("all");
            }}
            className={`text-left rounded-2xl p-5 bg-white border transition ${
              typeFilter === "faq"
                ? "border-[#4C86C4] shadow-md"
                : "border-gray-100 hover:border-[#8FC0F4]"
            }`}
          >
            <div className="flex items-center justify-between mb-4">

              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <HelpCircle size={20} />
              </div>

              <span className="text-2xl font-bold text-[#1C4672]">
                {counts.faq}
              </span>

            </div>

            <p className="text-sm font-medium text-gray-500">
              FAQ Questions
            </p>
          </button>

          {/* New */}

          <button
            onClick={() => {
              setTypeFilter("all");
              setStatusFilter("new");
            }}
            className={`text-left rounded-2xl p-5 bg-white border transition ${
              statusFilter === "new"
                ? "border-[#4C86C4] shadow-md"
                : "border-gray-100 hover:border-[#8FC0F4]"
            }`}
          >
            <div className="flex items-center justify-between mb-4">

              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center">
                <AlertCircle size={20} />
              </div>

              <span className="text-2xl font-bold text-[#1C4672]">
                {counts.new}
              </span>

            </div>

            <p className="text-sm font-medium text-gray-500">
              Unread
            </p>
          </button>

        </div>

        {/* =====================================================
            FILTER BAR
        ===================================================== */}

        <div className="bg-white border border-gray-100 rounded-2xl p-3 mb-6 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">

          {/* Type */}

          <div className="flex flex-wrap gap-2">

            {[
              ["all", "All"],
              ["contact", "Contact Messages"],
              ["faq", "FAQs"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setTypeFilter(value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  typeFilter === value
                    ? "bg-[#1C4672] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {label}
              </button>
            ))}

          </div>

          {/* Status */}

          <div className="flex flex-wrap gap-2">

            {[
              ["all", "All Status"],
              ["new", "New"],
              ["read", "Read"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setStatusFilter(value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  statusFilter === value
                    ? "bg-[#4C86C4] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {label}
              </button>
            ))}

          </div>

        </div>

        {/* =====================================================
            RESULT COUNT
        ===================================================== */}

        <div className="flex items-center justify-between mb-4">

          <p className="text-sm text-gray-500">
            Showing{" "}
            <span className="font-semibold text-[#1C4672]">
              {filteredInquiries.length}
            </span>{" "}
            {filteredInquiries.length === 1
              ? "inquiry"
              : "inquiries"}
          </p>

          {(typeFilter !== "all" ||
            statusFilter !== "all") && (
            <button
              onClick={() => {
                setTypeFilter("all");
                setStatusFilter("all");
              }}
              className="text-xs text-[#4C86C4] hover:text-[#1C4672] font-medium"
            >
              Clear filters
            </button>
          )}

        </div>

        {/* =====================================================
            EMPTY STATE
        ===================================================== */}

        {filteredInquiries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">

            <div className="w-16 h-16 mx-auto rounded-full bg-[#8FC0F4]/20 text-[#1C4672] flex items-center justify-center mb-5">
              <Inbox size={28} />
            </div>

            <h2 className="text-lg font-semibold text-[#1C4672]">
              No inquiries found
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              There are no inquiries matching your current filters.
            </p>

          </div>
        ) : (

          /* =====================================================
             INQUIRY LIST
          ===================================================== */

          <div className="space-y-4">

            <AnimatePresence>

              {filteredInquiries.map((item) => {

                const isContact = item.type === "ContactMsg";
                const isFAQ = item.type === "FAQ";
                const isExpanded = expandedId === item.id;
                const isNew = item.status === "new";

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`bg-white rounded-2xl border overflow-hidden transition ${
                      isNew
                        ? "border-[#8FC0F4] shadow-sm"
                        : "border-gray-100"
                    }`}
                  >

                    {/* =========================================
                        CARD HEADER
                    ========================================= */}

                    <div
                      className="p-5 md:p-6 cursor-pointer"
                      onClick={() =>
                        setExpandedId(
                          isExpanded ? null : item.id
                        )
                      }
                    >

                      <div className="flex items-start gap-4">

                        {/* TYPE ICON */}

                        <div
                          className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${
                            isContact
                              ? "bg-[#8FC0F4]/25 text-[#1C4672]"
                              : "bg-purple-50 text-purple-600"
                          }`}
                        >
                          {isContact ? (
                            <MessageSquare size={20} />
                          ) : isFAQ ? (
                            <HelpCircle size={20} />
                          ) : (
                            <Inbox size={20} />
                          )}
                        </div>

                        {/* CONTENT */}

                        <div className="flex-1 min-w-0">

                          <div className="flex flex-wrap items-center gap-2 mb-1">

                            <span
                              className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                                isContact
                                  ? "bg-[#8FC0F4]/20 text-[#1C4672]"
                                  : "bg-purple-50 text-purple-600"
                              }`}
                            >
                              {isContact
                                ? "Contact Message"
                                : isFAQ
                                ? "FAQ"
                                : "Inquiry"}
                            </span>

                            {isNew && (
                              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-red-50 text-red-500">
                                New
                              </span>
                            )}

                          </div>

                          <h3 className="font-semibold text-[#1C4672] truncate">
                            {isContact
                              ? item.name || "Unnamed Contact"
                              : item.question || "FAQ Question"}
                          </h3>

                            {isContact ? (
                              <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                                {item.message}
                              </p>
                            ) : isFAQ ? (
                              <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                                {item.question}
                              </p>
                            ) : (
                              <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                                {item.message || item.question || "New inquiry"}
                              </p>
                            )}

                        </div>

                        {/* RIGHT */}

                        <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">

                          <span className="text-xs text-gray-400 flex items-center gap-1">
                            <Clock size={13} />

                            {item.createdAt
                              ? moment(
                                  item.createdAt?.toDate
                                    ? item.createdAt.toDate()
                                    : item.createdAt
                                ).fromNow()
                              : "—"}
                          </span>

                          {isExpanded ? (
                            <ChevronUp
                              size={18}
                              className="text-gray-400"
                            />
                          ) : (
                            <ChevronDown
                              size={18}
                              className="text-gray-400"
                            />
                          )}

                        </div>

                      </div>

                    </div>

                    {/* =========================================
                        EXPANDED CONTENT
                    ========================================= */}

                    <AnimatePresence>

                      {isExpanded && (
                        <motion.div
                          initial={{
                            height: 0,
                            opacity: 0,
                          }}
                          animate={{
                            height: "auto",
                            opacity: 1,
                          }}
                          exit={{
                            height: 0,
                            opacity: 0,
                          }}
                          className="border-t border-gray-100"
                        >

                          <div className="p-5 md:p-6 bg-[#FAFCFE]">

                            {/* Contact details */}

                            {isContact && (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">

                                <div className="bg-white border border-gray-100 rounded-xl p-4">

                                  <div className="flex items-center gap-2 text-[#4C86C4] mb-2">
                                    <Mail size={16} />
                                    <span className="text-xs font-semibold uppercase tracking-wide">
                                      Name
                                    </span>
                                  </div>

                                  <p className="text-sm font-medium text-[#1C4672]">
                                    {item.name || "—"}
                                  </p>

                                </div>

                                <div className="bg-white border border-gray-100 rounded-xl p-4">

                                  <div className="flex items-center gap-2 text-[#4C86C4] mb-2">
                                    <Phone size={16} />
                                    <span className="text-xs font-semibold uppercase tracking-wide">
                                      Contact
                                    </span>
                                  </div>

                                  <p className="text-sm font-medium text-[#1C4672]">
                                    {item.contact || "—"}
                                  </p>

                                </div>

                                <div className="bg-white border border-gray-100 rounded-xl p-4">

                                  <div className="flex items-center gap-2 text-[#4C86C4] mb-2">
                                    <Instagram size={16} />
                                    <span className="text-xs font-semibold uppercase tracking-wide">
                                      Social
                                    </span>
                                  </div>

                                  <p className="text-sm font-medium text-[#1C4672]">
                                    {item.social || "Not provided"}
                                  </p>

                                </div>

                              </div>
                            )}

                            {/* FAQ question */}

                            {!isContact && (
                              <div className="mb-5">

                                <p className="text-xs font-semibold uppercase tracking-wider text-[#4C86C4] mb-2">
                                  Customer Question
                                </p>

                                <div className="bg-white border border-gray-100 rounded-xl p-5">

                                  <p className="text-[#1C4672] font-medium leading-relaxed">
                                    {item.question || "—"}
                                  </p>

                                </div>

                              </div>
                            )}

                            {/* Message */}

                            {isContact && (
                              <div>

                                <p className="text-xs font-semibold uppercase tracking-wider text-[#4C86C4] mb-2">
                                  Message
                                </p>

                                <div className="bg-white border border-gray-100 rounded-xl p-5">

                                  <p className="text-sm text-gray-600 leading-7 whitespace-pre-wrap">
                                    {item.message || "—"}
                                  </p>

                                </div>

                              </div>
                            )}

                            {/* FAQ answer if one exists */}

                            {!isContact && item.answer && (
                              <div className="mt-5">

                                <p className="text-xs font-semibold uppercase tracking-wider text-[#4C86C4] mb-2">
                                  Answer
                                </p>

                                <div className="bg-white border border-gray-100 rounded-xl p-5">

                                  <p className="text-sm text-gray-600 leading-7">
                                    {item.answer}
                                  </p>

                                </div>

                              </div>
                            )}

                            {/* Footer */}

                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6">

                              <div className="text-xs text-gray-400 flex items-center gap-1.5">
                                <Clock size={14} />

                                {item.createdAt
                                  ? moment(
                                      item.createdAt?.toDate
                                        ? item.createdAt.toDate()
                                        : item.createdAt
                                    ).format(
                                      "DD MMM YYYY, hh:mm A"
                                    )
                                  : "Date unavailable"}
                              </div>

                              <div className="flex flex-wrap gap-2">

                                {isNew && canEditInquiry && (
                                  <button
                                    onClick={() =>
                                      markAsRead(item.id)
                                    }
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-500 text-white text-xs font-semibold hover:bg-green-600 transition"
                                  >
                                    <Check size={15} />
                                    Mark as Read
                                  </button>
                                )}

                                {canDeleteInquiry && (
                                  <button
                                    onClick={() =>
                                      confirmDelete(item.id)
                                    }
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 text-red-500 text-xs font-semibold hover:bg-red-100 transition"
                                  >
                                    <Trash2 size={15} />
                                    Delete
                                  </button>
                                )}

                              </div>

                            </div>

                          </div>

                        </motion.div>
                      )}

                    </AnimatePresence>

                  </motion.div>
                );
              })}

            </AnimatePresence>

          </div>
        )}

      </div>

      {/* =======================================================
          DELETE MODAL
      ======================================================= */}

      <AnimatePresence>

        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-5">

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => {
                if (!deleting) {
                  setShowDeleteModal(false);
                  setDeleteId(null);
                }
              }}
            />

            <motion.div
              initial={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              className="relative bg-white rounded-2xl p-7 w-full max-w-md shadow-2xl"
            >

              {/* Close */}

              <button
                disabled={deleting}
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteId(null);
                }}
                className="absolute right-4 top-4 w-9 h-9 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200 transition"
              >
                <X size={17} />
              </button>

              {/* Icon */}

              <div className="w-14 h-14 rounded-full bg-red-50 text-red-500 flex items-center justify-center mb-5">
                <Trash2 size={25} />
              </div>

              <h2 className="text-xl font-bold text-[#1C4672]">
                Delete inquiry?
              </h2>

              <p className="text-sm text-gray-500 leading-6 mt-2">
                This inquiry will be permanently removed from
                your admin inbox. This action cannot be undone.
              </p>

              <div className="flex gap-3 mt-7">

                <button
                  disabled={deleting}
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteId(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 text-sm font-semibold hover:bg-gray-200 transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  disabled={deleting}
                  onClick={handleDelete}
                  className="flex-1 py-3 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>

              </div>

            </motion.div>

          </div>
        )}

      </AnimatePresence>

    </div>
  );
};

export default function AdminMessages() {
  return (
    <RequirePagePermission
      moduleKey="inquiries"
      actionKey="view"
      moduleLabel="Inquiries"
    >
      <AdminMessagesContent />
    </RequirePagePermission>
  );
}