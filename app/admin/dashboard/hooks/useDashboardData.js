"use client";

import { useCallback, useEffect, useState } from "react";

const POLL_INTERVAL_MS = 30000;

export default function useDashboardData() {
  const [orders, setOrders] = useState([]);
  const [bulkOrders, setBulkOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingBulkOrders, setLoadingBulkOrders] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingInquiries, setLoadingInquiries] = useState(true);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);

  const [error, setError] = useState(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Failed to load dashboard data");
      }

      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setBulkOrders(Array.isArray(data.bulkOrders) ? data.bulkOrders : []);
      setProducts(Array.isArray(data.products) ? data.products : []);
      setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
      setTestimonials(Array.isArray(data.testimonials) ? data.testimonials : []);
      setError(null);
    } catch (err) {
      console.error("Dashboard data error:", err);
      setError(err);
    } finally {
      setLoadingOrders(false);
      setLoadingBulkOrders(false);
      setLoadingProducts(false);
      setLoadingInquiries(false);
      setLoadingTestimonials(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const timer = setInterval(fetchDashboard, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [fetchDashboard]);

  const loading =
    loadingOrders ||
    loadingBulkOrders ||
    loadingProducts ||
    loadingInquiries ||
    loadingTestimonials;

  return {
    orders,
    bulkOrders,
    products,
    inquiries,
    testimonials,
    loading,
    loadingOrders,
    loadingBulkOrders,
    loadingProducts,
    loadingInquiries,
    loadingTestimonials,
    error,
  };
}