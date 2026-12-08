"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  AlertTriangle,
  ShoppingBag,
  MessageSquare,
  CalendarDays,
  Star,
  X,
  CheckCheck,
} from "lucide-react";

const DISMISSED_STORAGE_KEY = "liquido_dismissed_notifications";

function readDismissedIds() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DISMISSED_STORAGE_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const TYPE_META = {
  low_stock: {
    label: "Low Stock",
    icon: AlertTriangle,
    badgeClass: "bg-amber-100 text-amber-800",
    iconWrapClass: "bg-amber-50 text-amber-600",
  },
  order: {
    label: "Order",
    icon: ShoppingBag,
    badgeClass: "bg-blue-100 text-blue-800",
    iconWrapClass: "bg-blue-50 text-blue-600",
  },
  bulk_order: {
    label: "Bulk Order",
    icon: CalendarDays,
    badgeClass: "bg-indigo-100 text-indigo-800",
    iconWrapClass: "bg-indigo-50 text-indigo-600",
  },
  inquiry: {
    label: "Message",
    icon: MessageSquare,
    badgeClass: "bg-emerald-100 text-emerald-800",
    iconWrapClass: "bg-emerald-50 text-emerald-600",
  },
  testimonial: {
    label: "Review",
    icon: Star,
    badgeClass: "bg-purple-100 text-purple-800",
    iconWrapClass: "bg-purple-50 text-purple-600",
  },
};

export default function NotificationBell({
  alerts = [],
  title = "Notifications",
  emptyText = "You're all caught up. No pending alerts.",
  onAlertClick,
  buttonClassName = "relative flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:bg-gray-50 hover:text-[#1C4672]",
}) {
  const router = useRouter();
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [dismissedIds, setDismissedIds] = useState(() => readDismissedIds());

  useEffect(() => {
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const activeAlerts = useMemo(
    () => alerts.filter((a) => !dismissedIds.includes(a.id)),
    [alerts, dismissedIds]
  );

  const visibleAlerts = useMemo(() => {
    if (activeFilter === "all") return activeAlerts;
    return activeAlerts.filter((a) => a.type === activeFilter);
  }, [activeAlerts, activeFilter]);

  const availableTypes = useMemo(() => {
    const set = new Set(activeAlerts.map((a) => a.type));
    return Array.from(set);
  }, [activeAlerts]);

  const persistDismissed = (nextIds) => {
    setDismissedIds(nextIds);
    try {
      localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // Ignore storage quota issues
    }
  };

  const dismissOne = (id, event) => {
    event.stopPropagation();
    if (!dismissedIds.includes(id)) {
      persistDismissed([...dismissedIds, id]);
    }
  };

  const dismissAllVisible = () => {
    const next = Array.from(new Set([...dismissedIds, ...activeAlerts.map((a) => a.id)]));
    persistDismissed(next);
  };

  const resetDismissed = () => {
    persistDismissed([]);
  };

  const handleItemClick = (alert) => {
    setOpen(false);
    if (typeof onAlertClick === "function") {
      onAlertClick(alert);
      return;
    }
    if (alert.href) {
      router.push(alert.href);
    }
  };

  const unreadCount = activeAlerts.length;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={buttonClassName}
        aria-label={title}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={title}
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-gray-200 bg-white shadow-2xl z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 bg-gray-50/70">
            <div>
              <h3 className="text-sm font-bold text-[#1C4672]">
                {title}
              </h3>
              <p className="text-[11px] text-gray-500">
                {unreadCount === 0
                  ? "No active alerts"
                  : `${unreadCount} alert${unreadCount === 1 ? "" : "s"} requiring attention`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={dismissAllVisible}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-gray-600 hover:bg-gray-200/70 transition"
                  title="Dismiss current alerts"
                >
                  <CheckCheck size={13} />
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-200/60 hover:text-gray-700"
                aria-label="Close notifications"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Filter pills (when > 1 category exists) */}
          {availableTypes.length > 1 && (
            <div className="flex flex-wrap gap-1.5 px-4 py-2.5 border-b border-gray-100 bg-white">
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                  activeFilter === "all"
                    ? "bg-[#1C4672] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                All ({activeAlerts.length})
              </button>
              {availableTypes.map((typeKey) => {
                const count = activeAlerts.filter((a) => a.type === typeKey).length;
                const label = TYPE_META[typeKey]?.label || typeKey;
                return (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => setActiveFilter(typeKey)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                      activeFilter === typeKey
                        ? "bg-[#1C4672] text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Alert List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
            {visibleAlerts.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-medium text-gray-600">
                  {emptyText}
                </p>
                {alerts.length > 0 && dismissedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={resetDismissed}
                    className="mt-2 text-xs font-semibold text-[#1C4672] hover:underline"
                  >
                    Restore dismissed alerts ({alerts.length})
                  </button>
                )}
              </div>
            ) : (
              visibleAlerts.map((alert) => {
                const meta = TYPE_META[alert.type] || TYPE_META.order;
                const Icon = meta.icon;
                const isCritical = alert.severity === "critical";

                return (
                  <div
                    key={alert.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleItemClick(alert)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleItemClick(alert);
                      }
                    }}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-[#F5F9FD] cursor-pointer transition text-left"
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isCritical ? "bg-red-50 text-red-600" : meta.iconWrapClass
                      }`}
                    >
                      <Icon size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isCritical
                              ? "bg-red-100 text-red-700"
                              : meta.badgeClass
                          }`}
                        >
                          {isCritical ? "Out of stock" : meta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-gray-900 truncate">
                        {alert.title}
                      </p>
                      <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
                        {alert.message}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => dismissOne(alert.id, e)}
                      aria-label={`Dismiss ${alert.title}`}
                      className="rounded p-1 text-gray-300 hover:bg-gray-200/70 hover:text-gray-600 shrink-0"
                    >
                      <X size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
