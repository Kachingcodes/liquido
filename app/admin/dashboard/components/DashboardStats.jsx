"use client";

import {
  ShoppingBag,
  Wallet,
  Package,
  Layers,
} from "lucide-react";
import { motion } from "framer-motion";

const statsConfig = [
  {
    key: "revenue",
    title: "Total Revenue",
    icon: Wallet,
    prefix: "₦",
    format: (value) =>
      Number(value || 0).toLocaleString(),
  },

  {
    key: "orders",
    title: "Regular Orders",
    icon: ShoppingBag,
    format: (value) =>
      Number(value || 0).toLocaleString(),
  },

  {
    key: "bulkOrders",
    title: "Bulk Orders",
    icon: Layers,
    format: (value) =>
      Number(value || 0).toLocaleString(),
  },

  {
    key: "products",
    title: "Products",
    icon: Package,
    format: (value) =>
      Number(value || 0).toLocaleString(),
  },
];

export default function DashboardStats({
  orders = [],
  bulkOrders = [],
  products = [],
}) {
  /*
   * ==============================
   * TOTAL REVENUE
   * ==============================
   */

  const revenue = orders.reduce((total, order) => {
    return total + Number(order.total || 0);
  }, 0);

  /*
   * ==============================
   * STAT VALUES
   * ==============================
   */

  const values = {
    revenue,
    orders: orders.length,
    bulkOrders: bulkOrders.length,
    products: products.length,
  };

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

      {statsConfig.map((stat, index) => {
        const Icon = stat.icon;
        const value = values[stat.key];

        return (
          <motion.div
            key={stat.key}
            initial={{
              opacity: 0,
              y: 10,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.3,
              delay: index * 0.05,
            }}
            className="
              group
              rounded-2xl
              border border-gray-200
              bg-white
              p-5
              shadow-sm
              transition
              hover:-translate-y-0.5
              hover:shadow-md
            "
          >

            {/* Top */}

            <div className="flex items-start justify-between">

              <div>

                <p className="text-sm font-medium text-gray-500">
                  {stat.title}
                </p>

                <div className="mt-2 flex items-baseline gap-1">

                  {stat.prefix && (
                    <span className="text-lg font-semibold text-[#1C4672]">
                      {stat.prefix}
                    </span>
                  )}

                  <h3 className="text-2xl font-bold tracking-tight text-gray-900">
                    {stat.format(value)}
                  </h3>

                </div>

              </div>

              {/* Icon */}

              <div
                className="
                  flex
                  h-11
                  w-11
                  items-center
                  justify-center
                  rounded-xl
                  bg-[#1C4672]/10
                  text-[#1C4672]
                  transition
                  group-hover:bg-[#1C4672]
                  group-hover:text-white
                "
              >
                <Icon size={20} />
              </div>

            </div>

            {/* Bottom */}

            <div className="mt-5">

              <span className="text-xs text-gray-400">
                Live data
              </span>

            </div>

          </motion.div>
        );
      })}

    </section>
  );
}