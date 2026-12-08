"use client";

import {
  ShoppingBag,
  ArrowRight,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";

/*
|--------------------------------------------------------------------------
| DATE HELPER
|--------------------------------------------------------------------------
*/

const getOrderDate = (date) => {
  if (!date) return null;

  // Firestore Timestamp
  if (
    typeof date === "object" &&
    typeof date.seconds === "number"
  ) {
    return new Date(date.seconds * 1000);
  }

  // JavaScript Date
  if (date instanceof Date) {
    return date;
  }

  // String / number
  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? null
    : parsed;
};

/*
|--------------------------------------------------------------------------
| PAYMENT STATUS
|--------------------------------------------------------------------------
*/

const getPaymentStatus = (order) => {
  const rawStatus = order?.paymentStatus;

  if (rawStatus === true) {
    return {
      label: "Paid",
      className: "bg-green-50 text-green-600",
    };
  }

  const status =
    typeof rawStatus === "string"
      ? rawStatus.trim().toLowerCase()
      : "";

  if (status === "paid") {
    return {
      label: "Paid",
      className: "bg-green-50 text-green-600",
    };
  }

  if (status === "pending") {
    return {
      label: "Pending",
      className: "bg-yellow-50 text-yellow-600",
    };
  }

  if (status === "failed") {
    return {
      label: "Failed",
      className: "bg-red-50 text-red-600",
    };
  }

  return {
    label: "Unpaid",
    className: "bg-orange-50 text-orange-600",
  };
};

/*
|--------------------------------------------------------------------------
| PAYMENT METHOD
|--------------------------------------------------------------------------
*/

const getPaymentMethod = (payment) => {
  if (!payment) return "";

  if (typeof payment === "string") {
    return payment;
  }

  return "";
};

/*
|--------------------------------------------------------------------------
| COMPONENT
|--------------------------------------------------------------------------
*/

export default function RecentOrders({
  orders = [],
  loading = false,
  onViewOrder,
  onViewAll,
}) {
  /*
  |--------------------------------------------------------------------------
  | SORT ORDERS
  |--------------------------------------------------------------------------
  */

  const sortedOrders = [...orders].sort((a, b) => {
    const dateA = getOrderDate(
      a?.date || a?.createdAt
    );

    const dateB = getOrderDate(
      b?.date || b?.createdAt
    );

    return (
      (dateB?.getTime() || 0) -
      (dateA?.getTime() || 0)
    );
  });

  /*
  |--------------------------------------------------------------------------
  | LOADING
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
      >
        <Header onViewAll={onViewAll} />

        <OrdersSkeleton />
      </motion.section>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | EMPTY
  |--------------------------------------------------------------------------
  */

  if (sortedOrders.length === 0) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
      >
        <Header onViewAll={onViewAll} />

        <EmptyOrders />
      </motion.section>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | MAIN
  |--------------------------------------------------------------------------
  */

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      <Header onViewAll={onViewAll} />

      <div className="w-full min-w-0">
        {sortedOrders.slice(0, 6).map((order, index) => {
          const date = getOrderDate(
            order?.date || order?.createdAt
          );

          const paymentStatus =
            getPaymentStatus(order);

          const paymentMethod =
            getPaymentMethod(order?.payment);

          const customerName =
            order?.clientName ||
            order?.customerName ||
            order?.name ||
            "Unknown Customer";

          const orderNumber =
            order?.orderId ||
            order?.id ||
            "N/A";

          const total = Number(
            order?.total || 0
          );

          return (
            <motion.button
              key={order?.id || index}
              type="button"
              onClick={() =>
                onViewOrder?.(order)
              }
              initial={{
                opacity: 0,
                x: -5,
              }}
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: 0.25,
                delay: index * 0.04,
              }}
              className="
                group
                flex
                w-full
                min-w-0
                items-center
                gap-3
                border-b
                border-gray-100
                px-4
                py-4
                text-left
                transition
                last:border-none
                hover:bg-gray-50
                sm:px-5
                md:gap-4
                md:px-6
              "
            >
              {/* Order Icon */}

              <div
                className="
                  flex
                  h-9
                  w-9
                  shrink-0
                  items-center
                  justify-center
                  rounded-lg
                  bg-[#1C4672]/10
                  text-[#1C4672]
                  sm:h-10
                  sm:w-10
                  sm:rounded-xl
                "
              >
                <ShoppingBag
                  size={17}
                  className="sm:size-[18px]"
                />
              </div>

              {/* Order Information */}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {customerName}
                </p>

                <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-gray-400 sm:gap-x-3 sm:text-xs">
                  <span className="max-w-[100px] truncate sm:max-w-none">
                    #{orderNumber}
                  </span>

                  {date && (
                    <span className="flex min-w-0 items-center gap-1 whitespace-nowrap">
                      <Clock
                        size={10}
                        className="shrink-0 sm:size-[11px]"
                      />

                      <span className="truncate">
                        {formatDistanceToNow(date, {
                          addSuffix: true,
                        })}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Payment Status
                  Hidden on mobile
              */}

              <div className="hidden sm:block shrink-0">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${paymentStatus.className}`}
                >
                  {paymentStatus.label}
                </span>
              </div>

              {/* Amount */}

              <div className="shrink-0 text-right">
                <p className="whitespace-nowrap text-xs font-semibold text-gray-900 sm:text-sm">
                  ₦{total.toLocaleString()}
                </p>

                {paymentMethod && (
                  <p className="mt-0.5 max-w-[70px] truncate text-[10px] text-gray-400 sm:max-w-none sm:text-xs">
                    {paymentMethod}
                  </p>
                )}
              </div>

              {/* Arrow
                  Hidden on mobile
              */}

              <ArrowRight
                size={16}
                className="
                  hidden
                  shrink-0
                  text-gray-300
                  transition
                  group-hover:translate-x-0.5
                  group-hover:text-[#1C4672]
                  md:block
                "
              />
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
}

/*
|--------------------------------------------------------------------------
| HEADER
|--------------------------------------------------------------------------
*/

function Header({ onViewAll }) {
  return (
    <div
      className="
        flex
        items-center
        justify-between
        gap-3
        border-b
        border-gray-100
        px-4
        py-4
        sm:px-5
        md:px-6
      "
    >
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
          Recent Orders
        </h2>

        <p className="mt-0.5 truncate text-xs text-gray-500">
          Your latest customer orders
        </p>
      </div>

      {onViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className="
            flex
            shrink-0
            items-center
            gap-1
            whitespace-nowrap
            text-xs
            font-medium
            text-[#1C4672]
            transition
            hover:text-[#16395d]
            sm:text-sm
          "
        >
          View all

          <ArrowRight size={14} />
        </button>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| LOADING SKELETON
|--------------------------------------------------------------------------
*/

function OrdersSkeleton() {
  return (
    <div className="w-full min-w-0">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="
            flex
            min-w-0
            items-center
            gap-3
            border-b
            border-gray-100
            px-4
            py-4
            last:border-none
            sm:px-5
            md:gap-4
            md:px-6
          "
        >
          <div
            className="
              h-9
              w-9
              shrink-0
              animate-pulse
              rounded-lg
              bg-gray-200
              sm:h-10
              sm:w-10
              sm:rounded-xl
            "
          />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-24 max-w-full animate-pulse rounded bg-gray-200 sm:w-32" />

            <div className="h-2.5 w-20 max-w-full animate-pulse rounded bg-gray-100 sm:w-24" />
          </div>

          {/* Status */}

          <div className="hidden shrink-0 space-y-2 sm:block">
            <div className="h-5 w-14 animate-pulse rounded-full bg-gray-200" />
          </div>

          {/* Amount */}

          <div className="shrink-0 space-y-2 text-right">
            <div className="ml-auto h-3 w-14 animate-pulse rounded bg-gray-200 sm:w-16" />

            <div className="ml-auto h-2.5 w-9 animate-pulse rounded bg-gray-100 sm:w-10" />
          </div>
        </div>
      ))}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| EMPTY STATE
|--------------------------------------------------------------------------
*/

function EmptyOrders() {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
        <ShoppingBag size={21} />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-gray-700">
        No orders yet
      </h3>

      <p className="mt-1 max-w-xs text-xs text-gray-400">
        New customer orders will appear here.
      </p>
    </div>
  );
}