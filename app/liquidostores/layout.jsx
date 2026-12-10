"use client";
import LeftSide from "./components/LeftSide";
import TopSide from "./components/TopSide";
import MainPage from "./MainPage";
import Cart from "./Cart";

export default function LiquidoStores({ children }) {
  return (
      <div className="flex min-h-dvh w-full bg-gray-50 dark:bg-[#0B1220]">
        {/* Sidebar (fixed on desktop) */}
        <div className="hidden md:flex fixed top-0 left-0 h-dvh w-64 z-30">
          <LeftSide />
        </div>

        {/* Main content area */}
        <div className="flex flex-col flex-1 min-w-0 md:ml-64">
          {/* Topbar (sticky) */}
          <div className="sticky top-0 z-20 bg-white dark:bg-[#111C2E]">
            <TopSide />
          </div>

          {/* Scrollable Page Content */}
          <main className="flex-1 overflow-y-auto">
            <MainPage />
          </main>
        </div>

        <Cart/>
      </div>
  );
}
