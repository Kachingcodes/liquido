"use client";

import React, { useMemo } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import { format } from "date-fns";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
);

export default function SalesOverview({ orders = [] }) {
  // =========================
  // SALES BY MONTH
  // =========================

  const salesByMonth = useMemo(() => {
    const map = {};

    // Create all 12 months
    for (let month = 0; month < 12; month++) {
      const date = new Date(new Date().getFullYear(), month, 1);

      const monthKey = format(date, "yyyy-MM");

      map[monthKey] = {
        month: monthKey,
        label: format(date, "MMM"),
        total: 0,
      };
    }

    // Add sales to their respective months
    orders.forEach((order) => {
      let date;

      if (order.date?.seconds) {
        date = new Date(order.date.seconds * 1000);
      } else if (order.date) {
        date = new Date(order.date);
      }

      if (!date || Number.isNaN(date.getTime())) return;

      const monthKey = format(date, "yyyy-MM");

      // Only add if the month exists in the current year
      if (map[monthKey]) {
        map[monthKey].total += Number(order.total || 0);
      }
    });

    return Object.values(map);
  }, [orders]);

  // =========================
  // CHART DATA
  // =========================

  const chartData = useMemo(() => {
    return {
      labels: salesByMonth.map((item) => item.label),

      datasets: [
        {
          label: "Sales",

          data: salesByMonth.map(
            (item) => item.total
          ),

          backgroundColor: "#1C4672",

          borderRadius: 8,

          barThickness: 35,

          maxBarThickness: 40,
        },
      ],
    };
  }, [salesByMonth]);

  // =========================
  // CHART OPTIONS
  // =========================

  const chartOptions = useMemo(() => {
    return {
      responsive: true,

      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          backgroundColor: "#1C4672",

          padding: 12,

          displayColors: false,

          callbacks: {
            title: (context) => {
              return context[0]?.label || "";
            },

            label: (context) => {
              const value = Number(
                context.raw || 0
              );

              return `₦${value.toLocaleString()}`;
            },
          },
        },
      },

      scales: {
        x: {
          grid: {
            display: false,
          },

          border: {
            display: false,
          },

          ticks: {
            color: "#6B7280",

            font: {
              size: 12,
            },

            padding: 8,

            autoSkip: false,
          },
        },

        y: {
          beginAtZero: true,

          border: {
            display: false,
          },

          grid: {
            color: "#E5E7EB",
          },

          ticks: {
            color: "#6B7280",

            font: {
              size: 11,
            },

            callback: (value) => {
              if (value >= 1000000) {
                return `₦${(
                  value / 1000000
                ).toFixed(1)}M`;
              }

              if (value >= 1000) {
                return `₦${(
                  value / 1000
                ).toFixed(0)}K`;
              }

              return `₦${value}`;
            },
          },
        },
      },
    };
  }, []);

  // =========================
  // TOTAL SALES
  // =========================

  const totalSales = useMemo(() => {
    return orders.reduce(
      (sum, order) =>
        sum + Number(order.total || 0),
      0
    );
  }, [orders]);

  // =========================
  // RENDER
  // =========================

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">

        <div>
          <h2 className="text-lg font-semibold text-[#1C4672]">
            Sales Overview
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Track your sales performance by month.
          </p>
        </div>

        <div className="text-left sm:text-right">

          <p className="text-xs text-gray-500">
            Total Sales
          </p>

          <p className="text-xl font-bold text-[#1C4672]">
            ₦{totalSales.toLocaleString()}
          </p>

        </div>

      </div>


      {/* CHART */}

      {orders.length === 0 ? (

        <div className="h-[280px] flex items-center justify-center">

          <div className="text-center">

            <p className="text-sm font-medium text-gray-500">
              No sales data yet
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Sales information will appear here once orders are placed.
            </p>

          </div>

        </div>

      ) : (

        <div className="w-full overflow-x-auto overflow-y-hidden pb-2">

          <div
            className="h-[280px] md:h-[320px]"
            style={{
              minWidth: "1000px",
            }}
          >

            <Bar
              data={chartData}
              options={chartOptions}
            />

          </div>

        </div>

      )}

    </section>
  );
}