"use client";

import useDashboardData from "./hooks/useDashboardData";
import { RequirePagePermission } from "../components/AccessGuard";

import DashboardHeader from "./components/DashboardHeader";
import DashboardStats from "./components/DashboardStats";
import DashboardActivity from "./components/DashboardActivity";
import PaymentMethods from "./components/PaymentMethods";
import RecentOrders from "./components/RecentOrders";
import SalesOverview from "./components/SalesOverview";

function DashboardContent() {
  const {
    orders,
    bulkOrders,
    products,
    inquiries,
    testimonials,
    loading,
    error,
  } = useDashboardData();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <p className="text-sm text-gray-500 sm:text-base">
          Loading dashboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-6 sm:p-6">
        <p className="text-sm text-red-600 sm:text-base">
          Unable to load dashboard data.
        </p>
      </div>
    );
  }

  return (
    <main className="w-full px-3 py-4 sm:px-4 sm:py-5 md:px-6 md:py-6">
      <div className="mx-auto w-full max-w-[1600px] space-y-5 sm:space-y-6">

        {/* Header */}
        <DashboardHeader
          orders={orders}
          bulkOrders={bulkOrders}
          inquiries={inquiries}
          testimonials={testimonials}
          products={products}
        />

        {/* Stats */}
        <DashboardStats
          orders={orders}
          bulkOrders={bulkOrders}
          products={products}
        />

        {/* Activity + Payment Methods */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <DashboardActivity
            orders={orders}
            bulkOrders={bulkOrders}
            inquiries={inquiries}
            testimonials={testimonials}
          />

          <PaymentMethods orders={orders} />
        </div>

        {/* Recent Orders */}
        <RecentOrders orders={orders} />

        {/* Sales Overview */}
        <SalesOverview orders={orders} />

      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <RequirePagePermission
      moduleKey="dashboard"
      actionKey="view"
      moduleLabel="Dashboard"
    >
      <DashboardContent />
    </RequirePagePermission>
  );
}