"use client";

import {
  ShoppingBag,
  MessageSquare,
  Star,
  Package,
  Mail,
  Users,
  ArrowRight,
  Clock,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";

const activityConfig = {
  order: {
    icon: ShoppingBag,
    label: "New Order",
    iconClass: "bg-blue-100 text-[#1C4672]",
  },

  testimonial: {
    icon: Star,
    label: "New Testimonial",
    iconClass: "bg-yellow-100 text-yellow-600",
  },

  inquiry: {
    icon: MessageSquare,
    label: "New Inquiry",
    iconClass: "bg-purple-100 text-purple-600",
  },

  message: {
    icon: Mail,
    label: "New Message",
    iconClass: "bg-green-100 text-green-600",
  },

  bulkOrder: {
    icon: Package,
    label: "Bulk Order",
    iconClass: "bg-orange-100 text-orange-600",
  },

  customer: {
    icon: Users,
    label: "New Customer",
    iconClass: "bg-pink-100 text-pink-600",
  },
};

const getDate = (date) => {
  if (!date) return null;

  if (date?.seconds) {
    return new Date(date.seconds * 1000);
  }

  if (date instanceof Date) {
    return date;
  }

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getActivityText = (activity) => {
  switch (activity.type) {
    case "order":
      return (
        <>
          <span className="font-semibold text-gray-900">
            {activity.name || "A customer"}
          </span>{" "}
          placed an order
        </>
      );

    case "testimonial":
      return (
        <>
          <span className="font-semibold text-gray-900">
            {activity.name || "A customer"}
          </span>{" "}
          submitted a testimonial
        </>
      );

    case "inquiry":
      return (
        <>
          <span className="font-semibold text-gray-900">
            {activity.name || "A customer"}
          </span>{" "}
          sent an inquiry
        </>
      );

    case "message":
      return (
        <>
          <span className="font-semibold text-gray-900">
            {activity.name || "A customer"}
          </span>{" "}
          sent a message
        </>
      );

    case "bulkOrder":
      return (
        <>
          <span className="font-semibold text-gray-900">
            {activity.name || "A customer"}
          </span>{" "}
          submitted a bulk order
        </>
      );

    case "customer":
      return (
        <>
          <span className="font-semibold text-gray-900">
            {activity.name || "A customer"}
          </span>{" "}
          joined the store
        </>
      );

    default:
      return activity.message || "New activity";
  }
};

export default function DashboardActivity({
  activities = [],
  loading = false,
  onViewAll,
  onActivityClick,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 md:px-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Activity
          </h2>

          <p className="mt-0.5 text-xs text-gray-500">
            Latest activity across your store
          </p>
        </div>

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="flex items-center gap-1 text-sm font-medium text-[#1C4672] transition hover:text-[#16395d]"
          >
            View all
            <ArrowRight size={15} />
          </button>
        )}
      </div>

      {/* Activity */}
      <div className="divide-y divide-gray-100">
        {loading ? (
          <ActivitySkeleton />
        ) : activities.length === 0 ? (
          <EmptyActivity />
        ) : (
          activities.slice(0, 6).map((activity, index) => {
            const config =
              activityConfig[activity.type] ||
              activityConfig.message;

            const Icon = config.icon;
            const date = getDate(
              activity.createdAt || activity.date
            );

            return (
              <motion.button
                key={activity.id || index}
                type="button"
                onClick={() =>
                  onActivityClick?.(activity)
                }
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.25,
                  delay: index * 0.04,
                }}
                className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-gray-50 md:px-6"
              >
                {/* Icon */}
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.iconClass}`}
                >
                  <Icon size={18} />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-gray-600">
                    {getActivityText(activity)}
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                    <Clock size={12} />

                    <span>
                      {date
                        ? formatDistanceToNow(date, {
                            addSuffix: true,
                          })
                        : "Recently"}
                    </span>
                  </div>
                </div>

                {/* Right side */}
                {activity.amount !== undefined && (
                  <div className="shrink-0 text-sm font-semibold text-gray-900">
                    ₦{Number(activity.amount).toLocaleString()}
                  </div>
                )}

                <ArrowRight
                  size={16}
                  className="shrink-0 text-gray-300"
                />
              </motion.button>
            );
          })
        )}
      </div>
    </motion.section>
  );
}

/* =========================
   LOADING SKELETON
========================= */

function ActivitySkeleton() {
  return (
    <>
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="flex items-center gap-4 px-5 py-4 md:px-6"
        >
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-gray-200" />

          <div className="flex-1 space-y-2">
            <div className="h-3 w-3/4 animate-pulse rounded bg-gray-200" />
            <div className="h-2.5 w-24 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </>
  );
}

/* =========================
   EMPTY STATE
========================= */

function EmptyActivity() {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
        <Clock size={21} />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-gray-700">
        No recent activity
      </h3>

      <p className="mt-1 max-w-xs text-xs text-gray-400">
        New orders, messages, testimonials and other
        store activity will appear here.
      </p>
    </div>
  );
}