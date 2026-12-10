"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminSidebar from "./AdminSidebar";
import { Menu, X } from "lucide-react";
import { Toaster } from "react-hot-toast";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import ThemeToggle from "../components/ThemeToggle";

export default function AdminLayout({ children }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsOpen(false);
        document.body.style.overflow = "";
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <AdminAuthProvider>
      <div className="flex min-h-dvh w-full bg-white md:bg-gray-100 dark:bg-[#0B1220] transition-colors duration-300">
        {/* Desktop Sidebar */}
        <div className="hidden md:flex fixed top-0 left-0 h-dvh w-64 z-30">
          <AdminSidebar />
        </div>

        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {isOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-40 bg-black"
                onClick={() => setIsOpen(false)}
              />

              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.3 }}
                className="fixed inset-y-0 left-0 w-[min(82vw,16rem)] h-dvh z-50 shadow-2xl"
              >
                <AdminSidebar onSelect={() => setIsOpen(false)} />

                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setIsOpen(false)}
                  className="absolute top-4 right-4 rounded-lg p-1 hover:bg-white/10"
                >
                  <X className="text-white" size={22} />
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 min-w-0 md:ml-64 relative">
          {/* Sticky Mobile Header */}
          <div className="md:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-[#1C4672] shadow-md flex items-center justify-center px-4">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setIsOpen(true)}
              className={`absolute left-3 p-1.5 rounded-lg transition ${
                isOpen ? "opacity-0 pointer-events-none" : "opacity-100"
              }`}
            >
              <Menu size={22} className="text-white" />
            </button>

            <h1 className="text-base sm:text-lg font-semibold text-white truncate px-10">
              Liquido Admin
            </h1>

            <div className="absolute right-3 flex items-center">
              <ThemeToggle variant="sidebar" className="px-2 py-1.5" />
            </div>
          </div>

          {/* Page Content */}
          <div className="p-2 sm:p-4 pt-16 md:pt-4">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Toaster position="top-right" />
              {children}
            </motion.div>
          </div>
        </main>
      </div>
    </AdminAuthProvider>
  );
}
