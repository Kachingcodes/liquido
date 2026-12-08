"use client";

import React, { useEffect, useState } from "react";
import { X, CalendarDays, MapPin, Clock, Users, Phone, Mail } from "lucide-react";


export default function BulkBookingModal({ open, onClose }) {
  const [error, setError] = useState("");
  const [repForm, setRepForm] = useState({
    name: "",
    phone: "",
    email: "",
    eventType: "",
    otherEventType: "",
    eventDate: "",
    setupTime: "",
    location: "",
    guests: "",
    drinks: "",
    chilledDrinks: false,
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);

  const handleRepChange = (e) => {
    const { name, value, type, checked } = e.target;

    setRepForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleRepSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!repForm.name.trim()) {
      setError("Name is required");
      return;
    }

    if (!repForm.phone.trim()) {
      setError("Phone is required");
      return;
    }

    if (!repForm.eventDate.trim()) {
      setError("Event Date is required");
      return;
    }

    if (!repForm.setupTime.trim()) {
      setError("Setup Time is required");
      return;
    }

    if (!repForm.location.trim()) {
      setError("Location is required");
      return;
    }

    if (!repForm.guests.trim()) {
      setError("Number of guests is required");
      return;
    }

    if (!repForm.drinks.trim()) {
      setError("Drinks is required");
      return;
    }

    if (submitting) return;

    setSubmitting(true);

    try {
      const finalEventType =
        repForm.eventType === "Others"
          ? repForm.otherEventType
          : repForm.eventType;

      const res = await fetch("/api/bulk-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: repForm.name,
          phone: repForm.phone,
          email: repForm.email,
          eventType: finalEventType,
          eventDate: repForm.eventDate,
          setupTime: repForm.setupTime,
          location: repForm.location,
          guests: repForm.guests || "Not specified",
          drinks: repForm.drinks,
          chilledDrinks: repForm.chilledDrinks,
          notes: repForm.notes || "",
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to submit bulk order");
      }

      // WhatsApp message
      const phoneNum = "2347062757706";

      const whatsappText = `
Hello Liquido 💧, I’d like to make a bulk order / event booking.

CUSTOMER DETAILS
Name: ${repForm.name}
Phone: ${repForm.phone}
Email: ${repForm.email}

EVENT DETAILS
Event Type: ${finalEventType}
Event Date: ${repForm.eventDate}
Preferred Setup/Delivery Time: ${repForm.setupTime}
Location: ${repForm.location}
Number of Guests: ${repForm.guests || "Not specified"}

DRINKS
${repForm.drinks}

Chilled Drinks: ${repForm.chilledDrinks ? "Yes" : "No"}

ADDITIONAL NOTES
${repForm.notes || "None"}
      `.trim();

      const whatsappLink = `https://wa.me/${phoneNum}?text=${encodeURIComponent(
        whatsappText
      )}`;

      window.open(whatsappLink, "_blank");

      // Reset form
      setRepForm({
        name: "",
        phone: "",
        email: "",
        eventType: "",
        otherEventType: "",
        eventDate: "",
        setupTime: "",
        location: "",
        guests: "",
        drinks: "",
        chilledDrinks: false,
        notes: "",
      });

      onClose();
    } catch (err) {
      console.error("Failed to save bulk order:", err);
      alert("Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Prevent background scroll
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#071827]/70 backdrop-blur-sm"
        onClick={submitting ? undefined : onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[94vh] overflow-hidden rounded-[2rem] bg-white shadow-2xl">
        {/* Header */}
        <div className="relative bg-[#1C4672] px-6 md:px-8 py-7 text-white overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-[#4C86C4]/30" />
          <div className="absolute -bottom-24 -left-16 w-48 h-48 rounded-full bg-[#8FC0F4]/10" />

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="absolute top-5 right-5 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <div className="relative z-10 pr-10">
            <p className="text-[#8FC0F4] text-xs font-bold uppercase tracking-[0.2em] mb-2">
              Bulk Orders & Events
            </p>

            <h2 className="text-2xl md:text-3xl font-bold">
              Book a Rep Consultation
            </h2>

            <p className="text-white/70 text-sm mt-2 max-w-lg leading-6">
              Tell us about your event and what you need. Our team will review
              your request and get in touch with you.
            </p>
          </div>
        </div>

        {/* Form area */}
        <div className="max-h-[calc(94vh-170px)] overflow-y-auto">
          <form
            onSubmit={handleRepSubmit}
            className="p-6 md:p-8 space-y-7"
          >
            {/* CUSTOMER INFORMATION */}
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-[#1C4672]">
                  Contact Information
                </h3>

                <p className="text-xs text-gray-400 mt-1">
                  So our team knows how to reach you.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Full Name *
                  </label>

                  <input
                    type="text"
                    name="name"
                    required
                    value={repForm.name}
                    onChange={handleRepChange}
                    placeholder="Your full name"
                    className="w-full border border-gray-200 bg-gray-50 p-3 rounded-xl outline-none text-sm focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Phone Number *
                  </label>

                  <div className="relative">
                    <Phone
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="tel"
                      name="phone"
                      required
                      value={repForm.phone}
                      onChange={handleRepChange}
                      placeholder="08012345678"
                      className="w-full border border-gray-200 bg-gray-50 p-3 pl-10 rounded-xl outline-none text-sm focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition"
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Email Address *
                  </label>

                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="email"
                      name="email"
                      required
                      value={repForm.email}
                      onChange={handleRepChange}
                      placeholder="you@example.com"
                      className="w-full border border-gray-200 bg-gray-50 p-3 pl-10 rounded-xl outline-none text-sm focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* EVENT INFORMATION */}
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-[#1C4672]">
                  Event Information
                </h3>

                <p className="text-xs text-gray-400 mt-1">
                  Give us the details we need to prepare for your event.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Event Type */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Event Type *
                  </label>

                  <select
                    name="eventType"
                    required
                    value={repForm.eventType}
                    onChange={handleRepChange}
                    className="w-full border border-gray-200 bg-gray-50 p-3 rounded-xl outline-none text-sm focus:border-[#4C86C4] transition"
                  >
                    <option value="">Select event type</option>
                    <option value="Owambe">Owambe</option>
                    <option value="Birthday">Birthday</option>
                    <option value="Wedding">Wedding</option>
                    <option value="Party">Party</option>
                    <option value="Supermarket">Supermarket</option>
                    <option value="Estate">Estate</option>
                    <option value="Bulk Stocking">Bulk Stocking</option>
                    <option value="Corporate Event">Corporate Event</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                {/* Event Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Event Date *
                  </label>

                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="date"
                      name="eventDate"
                      required
                      value={repForm.eventDate}
                      onChange={handleRepChange}
                      className="w-full border border-gray-200 bg-gray-50 p-3 pl-10 rounded-xl outline-none text-sm focus:border-[#4C86C4] transition"
                    />
                  </div>
                </div>

                {/* Other Event Type */}
                {repForm.eventType === "Others" && (
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-600 mb-2">
                      Specify Event Type *
                    </label>

                    <input
                      type="text"
                      name="otherEventType"
                      required
                      value={repForm.otherEventType}
                      onChange={handleRepChange}
                      placeholder="What type of event is it?"
                      className="w-full border border-gray-200 bg-gray-50 p-3 rounded-xl outline-none text-sm focus:border-[#4C86C4] transition"
                    />
                  </div>
                )}

                {/* Setup Time */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Preferred Setup / Delivery Time *
                  </label>

                  <div className="relative">
                    <Clock
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="time"
                      name="setupTime"
                      required
                      value={repForm.setupTime}
                      onChange={handleRepChange}
                      className="w-full border border-gray-200 bg-gray-50 p-3 pl-10 rounded-xl outline-none text-sm focus:border-[#4C86C4] transition"
                    />
                  </div>

                  <p className="text-[11px] text-gray-400 mt-1.5">
                    What time should our team arrive?
                  </p>
                </div>

                {/* Guests */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Number of Guests
                  </label>

                  <div className="relative">
                    <Users
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="number"
                      name="guests"
                      min="1"
                      value={repForm.guests}
                      onChange={handleRepChange}
                      placeholder="e.g. 150"
                      className="w-full border border-gray-200 bg-gray-50 p-3 pl-10 rounded-xl outline-none text-sm focus:border-[#4C86C4] transition"
                    />
                  </div>
                </div>

                {/* Location */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Event / Delivery Location *
                  </label>

                  <div className="relative">
                    <MapPin
                      size={16}
                      className="absolute left-3 top-3.5 text-gray-400"
                    />

                    <textarea
                      name="location"
                      required
                      rows={2}
                      value={repForm.location}
                      onChange={handleRepChange}
                      placeholder="Enter the full event location / address"
                      className="w-full border border-gray-200 bg-gray-50 p-3 pl-10 rounded-xl outline-none text-sm focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* DRINK INFORMATION */}
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-[#1C4672]">
                  Order Requirements
                </h3>

                <p className="text-xs text-gray-400 mt-1">
                  Tell us what you need for your event.
                </p>
              </div>

              {/* Drinks */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2">
                  Drinks & Quantities *
                </label>

                <textarea
                  name="drinks"
                  required
                  rows={4}
                  value={repForm.drinks}
                  onChange={handleRepChange}
                  placeholder={`Example:
2 crates of Malt
5 packs of Water
3 crates of Soft Drinks`}
                  className="w-full border border-gray-200 bg-gray-50 p-3 rounded-xl outline-none text-sm focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition resize-none"
                />
              </div>

              {/* Chilled */}
              <label className="mt-4 flex items-start gap-3 p-4 rounded-xl bg-[#F5F9FD] border border-[#8FC0F4]/20 cursor-pointer">
                <input
                  type="checkbox"
                  name="chilledDrinks"
                  checked={repForm.chilledDrinks}
                  onChange={handleRepChange}
                  className="mt-0.5 w-4 h-4 accent-[#1C4672]"
                />

                <div>
                  <p className="text-sm font-semibold text-[#1C4672]">
                    I would like the drinks delivered chilled
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    Subject to availability and additional arrangements.
                  </p>
                </div>
              </label>

              {/* Notes */}
              <div className="mt-4">
                <label className="block text-xs font-semibold text-gray-600 mb-2">
                  Additional Notes / Special Requirements
                </label>

                <textarea
                  name="notes"
                  rows={3}
                  value={repForm.notes}
                  onChange={handleRepChange}
                  placeholder="Anything else our team should know?"
                  className="w-full border border-gray-200 bg-gray-50 p-3 rounded-xl outline-none text-sm focus:border-[#4C86C4] focus:ring-2 focus:ring-[#8FC0F4]/20 transition resize-none"
                />
              </div>
            </div>

            {/* SUBMIT */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1C4672] text-white py-3.5 rounded-xl text-sm font-semibold hover:bg-[#4C86C4] transition shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting
                  ? "Submitting Request..."
                  : "Submit Booking Request"}
              </button>

              <p className="text-[11px] text-gray-400 text-center mt-3">
                After submitting, WhatsApp will open so you can connect
                directly with our team.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}