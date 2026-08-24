"use client";

import { useMemo } from "react";
import { CreditCard, Wallet, Landmark, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

const PAYMENT_CONFIG = {
  cash: {
    label: "Cash",
    icon: Wallet,
    iconClass: "bg-green-100 text-green-600",
  },

  transfer: {
    label: "Transfer",
    icon: Landmark,
    iconClass: "bg-blue-100 text-[#1C4672]",
  },

  pos: {
    label: "POS",
    icon: CreditCard,
    iconClass: "bg-purple-100 text-purple-600",
  },
};

/*
|--------------------------------------------------------------------------
| NORMALIZE PAYMENT METHOD
|--------------------------------------------------------------------------
*/

function normalizePaymentMethod(payment) {
  if (!payment) return "cash";

  if (typeof payment !== "string") {
    return "cash";
  }

  const value = payment.trim().toLowerCase();

  if (
    value.includes("transfer") ||
    value.includes("bank")
  ) {
    return "transfer";
  }

  if (
    value.includes("pos") ||
    value.includes("card")
  ) {
    return "pos";
  }

  return "cash";
}

/*
|--------------------------------------------------------------------------
| COMPONENT
|--------------------------------------------------------------------------
*/

export default function PaymentMethods({
  orders = [],
  loading = false,
}) {
  const paymentStats = useMemo(() => {
    const counts = {
      cash: 0,
      transfer: 0,
      pos: 0,
    };

    orders.forEach((order) => {
      const method = normalizePaymentMethod(
        order.payment
      );

      counts[method] += 1;
    });

    const total = Object.values(counts).reduce(
      (sum, value) => sum + value,
      0
    );

    const percentages = {
      cash: total
        ? Math.round((counts.cash / total) * 100)
        : 0,

      transfer: total
        ? Math.round((counts.transfer / total) * 100)
        : 0,

      pos: total
        ? Math.round((counts.pos / total) * 100)
        : 0,
    };

    let mostUsed = null;

    Object.entries(counts).forEach(
      ([method, count]) => {
        if (
          !mostUsed ||
          count > mostUsed.count
        ) {
          mostUsed = {
            method,
            count,
          };
        }
      }
    );

    return {
      counts,
      percentages,
      total,
      mostUsed,
    };
  }, [orders]);

  /*
  |--------------------------------------------------------------------------
  | LOADING
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4 md:px-6">
          <div className="h-5 w-40 animate-pulse rounded bg-gray-200" />

          <div className="mt-2 h-3 w-56 animate-pulse rounded bg-gray-100" />
        </div>

        <div className="space-y-5 p-5 md:p-6">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex items-center gap-4"
            >
              <div className="h-10 w-10 animate-pulse rounded-xl bg-gray-200" />

              <div className="flex-1">
                <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />

                <div className="mt-2 h-2 w-full animate-pulse rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | EMPTY STATE
  |--------------------------------------------------------------------------
  */

  if (paymentStats.total === 0) {
    return (
      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4 md:px-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Payment Methods
          </h2>

          <p className="mt-0.5 text-xs text-gray-500">
            How customers are paying for orders
          </p>
        </div>

        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <CreditCard size={21} />
          </div>

          <h3 className="mt-4 text-sm font-semibold text-gray-700">
            No payment data yet
          </h3>

          <p className="mt-1 max-w-xs text-xs text-gray-400">
            Payment method statistics will appear
            here when orders come in.
          </p>
        </div>
      </section>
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
      className="rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      {/* Header */}

      <div className="border-b border-gray-100 px-5 py-4 md:px-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Payment Methods
            </h2>

            <p className="mt-0.5 text-xs text-gray-500">
              How customers are paying for orders
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-600">
            <TrendingUp size={13} />

            Live
          </div>
        </div>
      </div>

      {/* Most Used */}

      {paymentStats.mostUsed && (
        <div className="mx-5 mt-5 rounded-xl bg-[#1C4672]/5 p-4 md:mx-6">
          <p className="text-xs font-medium text-gray-500">
            Most used payment method
          </p>

          <div className="mt-1 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[#1C4672]">
              {
                PAYMENT_CONFIG[
                  paymentStats.mostUsed.method
                ].label
              }
            </h3>

            <span className="text-sm font-semibold text-gray-700">
              {paymentStats.percentages[
                paymentStats.mostUsed.method
              ]}
              %
            </span>
          </div>
        </div>
      )}

      {/* Payment Methods */}

      <div className="space-y-5 p-5 md:p-6">
        {Object.entries(PAYMENT_CONFIG).map(
          ([key, config], index) => {
            const Icon = config.icon;

            const count =
              paymentStats.counts[key];

            const percentage =
              paymentStats.percentages[key];

            return (
              <motion.div
                key={key}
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
                  delay: index * 0.05,
                }}
              >
                <div className="flex items-center gap-3">
                  {/* Icon */}

                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.iconClass}`}
                  >
                    <Icon size={18} />
                  </div>

                  {/* Name + Progress */}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        {config.label}
                      </span>

                      <span className="text-xs font-semibold text-gray-500">
                        {count}{" "}
                        {count === 1
                          ? "order"
                          : "orders"}
                      </span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${percentage}%`,
                        }}
                        transition={{
                          duration: 0.6,
                          delay: index * 0.1,
                        }}
                        className="h-full rounded-full bg-[#1C4672]"
                      />
                    </div>
                  </div>

                  {/* Percentage */}

                  <span className="w-10 text-right text-sm font-semibold text-gray-900">
                    {percentage}%
                  </span>
                </div>
              </motion.div>
            );
          }
        )}
      </div>

      {/* Footer */}

      <div className="border-t border-gray-100 px-5 py-3 md:px-6">
        <p className="text-xs text-gray-400">
          Based on {paymentStats.total.toLocaleString()}{" "}
          {paymentStats.total === 1
            ? "order"
            : "orders"}
        </p>
      </div>
    </motion.section>
  );
}