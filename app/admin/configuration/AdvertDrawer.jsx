"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

export default function AdvertDrawer({
title,
open,
onToggle,
children,
}) {


return ( <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
{/* Drawer Header */} <button
     type="button"
     onClick={onToggle}
     className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
   > <span className="font-medium text-gray-900">
{title} </span>

    <motion.div
      animate={{ rotate: open ? 180 : 0 }}
      transition={{ duration: 0.2 }}
    >
      <ChevronDown size={20} />
    </motion.div>
  </button>

  {/* Drawer Content */}
  <AnimatePresence initial={false}>
    {open && (
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="overflow-hidden"
      >
        <div className="border-t border-gray-200 px-5 py-5">
          {children}
        </div>
      </motion.div>
    )}
  </AnimatePresence>
</div>


);
}
