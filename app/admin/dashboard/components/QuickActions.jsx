"use client";

import {
  Plus,
  ShoppingBag,
  MessageSquare,
  Star,
  Package,
  Users,
  ArrowRight,
} from "lucide-react";
import { motion } from "framer-motion";

const defaultActions = [
  {
    key: "product",
    title: "Add Product",
    description: "Create a new product",
    icon: Plus,
    iconClass: "bg-[#1C4672]/10 text-[#1C4672]",
  },
  {
    key: "order",
    title: "View Orders",
    description: "Manage customer orders",
    icon: ShoppingBag,
    iconClass: "bg-blue-100 text-blue-600",
  },
  {
    key: "inquiry",
    title: "View Inquiries",
    description: "Check customer inquiries",
    icon: MessageSquare,
    iconClass: "bg-purple-100 text-purple-600",
  },
  {
    key: "testimonial",
    title: "Testimonials",
    description: "Review customer feedback",
    icon: Star,
    iconClass: "bg-yellow-100 text-yellow-600",
  },
  {
    key: "bulkOrder",
    title: "Bulk Orders",
    description: "Manage bulk requests",
    icon: Package,
    iconClass: "bg-orange-100 text-orange-600",
  },
  {
    key: "customers",
    title: "Customers",
    description: "View your customers",
    icon: Users,
    iconClass: "bg-green-100 text-green-600",
  },
];

export default function QuickActions({
  actions = defaultActions,
  onAction,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6"
    >
      {/* Header */}
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">
          Quick Actions
        </h2>

        <p className="mt-0.5 text-xs text-gray-500">
          Common tasks and shortcuts
        </p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {actions.map((action, index) => {
          const Icon = action.icon;

          return (
            <motion.button
              key={action.key || index}
              type="button"
              onClick={() => onAction?.(action)}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="group flex items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition hover:border-gray-200 hover:bg-gray-50"
            >
              {/* Icon */}
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.iconClass}`}
              >
                <Icon size={18} />
              </div>

              {/* Text */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-800">
                  {action.title}
                </p>

                <p className="mt-0.5 truncate text-xs text-gray-400">
                  {action.description}
                </p>
              </div>

              {/* Arrow */}
              <ArrowRight
                size={15}
                className="shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#1C4672]"
              />
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
}