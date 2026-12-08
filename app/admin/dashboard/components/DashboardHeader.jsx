"use client";

import { useSyncExternalStore } from "react";
import { Bell, Download, Settings } from "lucide-react";
import { Quicksand } from "next/font/google";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const emptySubscribe = () => () => {};

export default function DashboardHeader({onExport}) {

  const adminEmail = useSyncExternalStore(
    emptySubscribe,
    () => localStorage.getItem("adminEmail") || "",
    () => ""
  );

  return (
    <header className="mb-6">
      <div className="px-4 py-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        
        {/* Left */}
        <div className="">
            <div className="flex items-center gap-3">
                <h1
                className={`${quick.className} text-2xl md:text-3xl text-[#1C4672]`}
                >
                Dashboard
                </h1>
            </div>

            <p className="text-sm text-gray-500 mt-1">
                {adminEmail ? `Signed in as ${adminEmail}` : "Welcome back"}
            </p>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          
          {/* Notifications */}
          <button
            type="button"
            className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:bg-gray-50 hover:text-[#1C4672]"
            aria-label="Notifications"
          >
            <Bell size={19} />

            {/* Notification indicator */}
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
          </button>

          {/* Settings */}
          {/* <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:bg-gray-50 hover:text-[#1C4672]"
            aria-label="Dashboard settings"
          >
            <Settings size={19} />
          </button> */}

          {/* Export */}
          <button
            type="button"
            onClick={onExport}
            className="flex h-11 items-center gap-2 rounded-xl bg-[#1C4672] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#16395d]"
          >
            <Download size={17} />

            <span className="hidden sm:inline">
              Export
            </span>
          </button>
        </div>
      </div>

      {/* Divider */}
      <div className="mt-6 h-px bg-gray-200" />
    </header>
  );
}