"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { assets } from "@/public/assets";
import { Quicksand } from "next/font/google";
import { ArrowRight, CalendarClock, CheckCircle2, Truck } from "lucide-react";
import BulkBookingModal from "./BulkBookingModal";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const BULK_BENEFITS = [
  {
    icon: Truck,
    title: "Reliable Bulk Water Delivery",
    description:
      "Dependable fulfillment for owambe, birthdays, weddings, estates, offices, and supermarket restocking.",
  },
  {
    icon: CalendarClock,
    title: "Flexible Delivery Schedules",
    description:
      "Coordinate recurring wholesale drops or single high-volume deliveries around your exact timeline.",
  },
  {
    icon: CheckCircle2,
    title: "Cost-Effective B2B Pricing",
    description:
      "Tailored volume pricing — connect directly with our sales rep or submit through our B2B booking form.",
  },
];

const Bulk = () => {
  const [showRepModal, setShowRepModal] = useState(false);

  return (
    <section
      id="Bulk Order"
      className="w-full bg-[#F4F8FC] dark:bg-[#0B1220] border-t border-slate-200/70 dark:border-[#1E304A] text-[#0A1D37] dark:text-white relative overflow-hidden transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Heading, Description & Key Benefits */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 min-w-0"
          >
            <span className="inline-flex items-center rounded-full bg-[#1C4672]/10 dark:bg-[#4C86C4]/20 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#1C4672] dark:text-[#8FC0F4]">
              B2B &amp; Event Supply
            </span>

            <h2
              className={`${quick.className} mt-4 text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#0A1D37] dark:text-white leading-tight`}
            >
              Bulk Orders
            </h2>

            <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              From estates to supermarkets, events to parties — no order is too
              big. Get reliable bulk water delivery, flexible schedules, and
              cost-effective pricing tailored to your needs.
            </p>

            <div className="mt-8 space-y-4">
              {BULK_BENEFITS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="flex items-start gap-4 rounded-2xl bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] p-4 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#1C4672]/10 dark:bg-[#4C86C4]/20 text-[#1C4672] dark:text-[#8FC0F4] flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#0A1D37] dark:text-white">
                      {title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={() => setShowRepModal(true)}
                className="group inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#1C4672] hover:bg-[#153659] dark:bg-[#4C86C4] dark:hover:bg-[#3A699A] px-7 py-4 text-sm sm:text-base font-semibold text-white shadow-lg shadow-[#1C4672]/20 transition-all duration-200 cursor-pointer"
              >
                <span>Request a Bulk Order</span>
                <ArrowRight
                  size={18}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>

              <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Connect with a sales rep or submit your B2B request
              </span>
            </div>
          </motion.div>

          {/* Right Column: Branded Delivery Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-6 min-w-0"
          >
            <div className="relative rounded-3xl bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] shadow-xl p-6 sm:p-10 lg:p-12 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#8FC0F4]/25 dark:bg-[#4C86C4]/15 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-[#4C86C4]/15 dark:bg-[#8FC0F4]/10 blur-2xl"
              />

              <div className="relative z-10 rounded-2xl bg-gradient-to-br from-[#F8FBFE] via-white to-[#EAF3FC] dark:from-[#162742] dark:via-[#182A46] dark:to-[#111C2E] border border-[#1C4672]/10 dark:border-[#243B5C] p-6 sm:p-8 flex items-center justify-center">
                <Image
                  src={assets.bulk}
                  alt="Liquido bulk water delivery truck"
                  className="w-full max-w-md h-auto object-contain mx-auto transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <BulkBookingModal
        open={showRepModal}
        onClose={() => setShowRepModal(false)}
      />
    </section>
  );
};

export default Bulk;
