"use client";

import { useState } from "react";
import { Settings2, Truck, CircleHelp, LayoutGrid, Boxes, Megaphone, HomeIcon } from "lucide-react";

import DeliveryFees from "./DeliveryFees";
import FAQs from "./FAQs";
import Categories from "./Categories";
import HomeInfo from "./HomeInfo";
import HeroInfo from "./storeinfo/HeroInfo";
import AboutHeroInfo from "./storeinfo/AboutHeroInfo";
import Adverts from "./Adverts";
import { RequirePagePermission } from "../components/AccessGuard";
import { useAdminAuth } from "../context/AdminAuthContext";


function ConfigurationContent() {
  const { can } = useAdminAuth();
  const canViewConfiguration = can("configuration", "view");
  const canViewTrustedAdverts = can("trusted_adverts", "view");
  const [tab, setTab] = useState(() =>
    canViewConfiguration ? "delivery" : "adverts"
  );

  const tabs = [
    {
      id: "delivery",
      label: "Delivery Fees",
      icon: Truck,
    },
    {
      id: "faqs",
      label: "FAQs",
      icon: CircleHelp,
    },
    {
      id: "categories",
      label: "Categories",
      icon: LayoutGrid,
    },
    {
      id: "heroinfo",
      label: "Hero Info",
      icon: LayoutGrid,
    },
    {
      id: "homeinfo",
      label: "Home Info",
      icon: HomeIcon,
    },
    {
      id: "adverts",
      label: "Adverts",
      icon: Megaphone,
    },
    {
      id: "aboutheroinfo",
      label: "About Hero Info",
      icon: HomeIcon,
    },
  ];

  const visibleTabs = canViewConfiguration
    ? tabs
    : canViewTrustedAdverts
    ? tabs.filter((item) => item.id === "adverts")
    : [];

  const activeTab = visibleTabs.some((item) => item.id === tab)
    ? tab
    : visibleTabs[0]?.id || "adverts";

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">

        {/* Header */}
        <div className="bg-white border-b">
            <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6">

            <div className="flex items-center gap-3">

                <div className="min-w-0">
                <h1 className="text-2xl md:text-3xl font-bold text-[#1C4672]">
                    Configuration
                </h1>

                <p className="text-sm md:text-base text-gray-500 mt-1">
                    Manage global settings across the application.
                </p>
                </div>

            </div>

            </div>
        </div>

        {/* Navigation */}
        <div className="bg-white border-b sticky top-0 z-30">

            <div className="max-w-7xl mx-auto px-4 md:px-6">

            <div className="flex gap-2 overflow-x-auto no-scrollbar py-3">

                {visibleTabs.map((item) => {
                const Icon = item.icon;

                return (
                    <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`
                        flex items-center gap-2
                        px-3 md:px-4
                        py-1.5 md:py-2
                        rounded-xl
                        whitespace-nowrap
                        transition
                        flex-shrink-0

                        ${
                        activeTab === item.id
                            ? "bg-[#1C4672] text-white shadow-md"
                            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                        }
                    `}
                    >
                        <Icon size={18} />

                        <span className="text-sm md:text-base">
                            {item.label}
                        </span>
                    </button>
                );
                })}

            </div>

            </div>

        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-8">

            {activeTab === "delivery" && <DeliveryFees />}

            {activeTab === "faqs" && <FAQs />}

            {activeTab === "categories" && <Categories />}

            {activeTab === "homeinfo" && <HomeInfo />}

            {activeTab === "heroinfo" && <HeroInfo />}

            {activeTab === "aboutheroinfo" && <AboutHeroInfo />}

            {activeTab === "adverts" && <Adverts/>}

        </div>

    </div>
  );
}

export default function Configuration() {
  return (
    <RequirePagePermission
      moduleKey="configuration"
      checks={[
        ["configuration", "view"],
        ["trusted_adverts", "view"],
      ]}
      moduleLabel="Configuration"
    >
      <ConfigurationContent />
    </RequirePagePermission>
  );
}