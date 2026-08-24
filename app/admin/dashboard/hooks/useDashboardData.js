"use client";

import { useEffect, useState } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../../../../firebase/firebase";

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

  useEffect(() => {
    // ----------------------------------------
    // ORDERS
    // ----------------------------------------

    const ordersQuery = query(
      collection(db, "storesorders"),
      orderBy("date", "desc")
    );

    const unsubscribeOrders = onSnapshot(
      ordersQuery,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );

        setLoadingOrders(false);
      },
      (err) => {
        console.error("Dashboard orders error:", err);
        setError(err);
        setLoadingOrders(false);
      }
    );

    // ----------------------------------------
    // BULK ORDERS
    // ----------------------------------------

    const bulkOrdersQuery = query(
      collection(db, "bulkorders"),
      orderBy("createdAt", "desc")
    );

    const unsubscribeBulkOrders = onSnapshot(
      bulkOrdersQuery,
      (snapshot) => {
        setBulkOrders(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );

        setLoadingBulkOrders(false);
      },
      (err) => {
        console.error("Dashboard bulk orders error:", err);
        setError(err);
        setLoadingBulkOrders(false);
      }
    );

    // ----------------------------------------
    // PRODUCTS
    // ----------------------------------------

    const productsQuery = query(
      collection(db, "products")
    );

    const unsubscribeProducts = onSnapshot(
      productsQuery,
      (snapshot) => {
        setProducts(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );

        setLoadingProducts(false);
      },
      (err) => {
        console.error("Dashboard products error:", err);
        setError(err);
        setLoadingProducts(false);
      }
    );

    // ----------------------------------------
    // INQUIRIES
    // ----------------------------------------

    const inquiriesQuery = query(
      collection(db, "contactMessages"),
      orderBy("createdAt", "desc")
    );

    const unsubscribeInquiries = onSnapshot(
      inquiriesQuery,
      (snapshot) => {
        setInquiries(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );

        setLoadingInquiries(false);
      },
      (err) => {
        console.error("Dashboard inquiries error:", err);
        setError(err);
        setLoadingInquiries(false);
      }
    );

    // ----------------------------------------
    // TESTIMONIALS
    // ----------------------------------------

    const testimonialsQuery = query(
      collection(db, "testimonials"),
      orderBy("createdAt", "desc")
    );

    const unsubscribeTestimonials = onSnapshot(
      testimonialsQuery,
      (snapshot) => {
        setTestimonials(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );

        setLoadingTestimonials(false);
      },
      (err) => {
        console.error("Dashboard testimonials error:", err);
        setError(err);
        setLoadingTestimonials(false);
      }
    );

    // ----------------------------------------
    // CLEANUP
    // ----------------------------------------

    return () => {
      unsubscribeOrders();
      unsubscribeBulkOrders();
      unsubscribeProducts();
      unsubscribeInquiries();
      unsubscribeTestimonials();
    };
  }, []);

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