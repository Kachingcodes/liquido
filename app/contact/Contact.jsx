"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Clock,
  Phone,
  X,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import Image from "next/image";
import { assets } from "@/public/assets";
import { Quicksand } from "next/font/google";
import { FaWhatsapp } from "react-icons/fa6";
import Confetti from "react-confetti";
import { db } from "@/firebase/firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import toast from "react-hot-toast";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["600"],
});

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    contact: "",
    social: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showModal, setShowModal] = useState(false);

  /* ============================================================
     HANDLE INPUT CHANGE
  ============================================================ */

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  /* ============================================================
     SUBMIT CONTACT FORM
     
     Saved structure:

     Inquiries
        └── document
             ├── contactMsg
             │    ├── name
             │    ├── contact
             │    ├── social
             │    └── message
             │
             ├── createdAt
             └── status
  ============================================================ */

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Please enter your name";
    }

    if (!formData.contact.trim()) {
      newErrors.contact = "Please enter your phone number";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Please enter your message";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);

      toast.error("Please complete the required fields.");

      return;
    }

    setLoading(true);

    try {
      /* ========================================================
         SAVE TO FIRESTORE
      ======================================================== */

      await addDoc(collection(db, "Inquiries"), {
        type: "ContactMsg",
          name: formData.name.trim(),
          contact: formData.contact.trim(),
          social: formData.social.trim(),
          message: formData.message.trim(),
          createdAt: serverTimestamp(),
          status: "new",
      });

      /* ========================================================
         SUCCESS TOAST
      ======================================================== */

      toast.success("Your message has been sent successfully!");

      /* ========================================================
         RESET FORM
      ======================================================== */

      setFormData({
        name: "",
        contact: "",
        social: "",
        message: "",
      });

      setErrors({});

      /* ========================================================
         SHOW SUCCESS MODAL
      ======================================================== */

      setShowModal(true);
    } catch (error) {
      console.error(
        "Error sending contact inquiry:",
        error
      );

      toast.error(
        "Failed to send your message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* ============================================================
     WHATSAPP
     Left-side CTA remains completely independent from form.
  ============================================================ */

  const openWhatsApp = () => {
    const phoneNumber = "2347062757706";

    const message =
      "Hi LIQUIDO 💧. I would like to make an inquiry.";

    const whatsappLink = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(
      message
    )}`;

    window.open(
      whatsappLink,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <section
      id="Contact"
      className="bg-white"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 md:py-24">

        {/* =========================================================
            HEADER
        ========================================================= */}

        <motion.div
          initial={{
            opacity: 0,
            y: 30,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
          }}
          transition={{
            duration: 0.7,
          }}
          className="text-center max-w-2xl mx-auto mb-12 md:mb-16"
        >
          <p
            className={`${quick.className} text-[#4C86C4] text-sm uppercase tracking-[0.25em] mb-3`}
          >
            Get in touch
          </p>

          <h2 className="text-3xl md:text-5xl font-bold text-[#1C4672]">
            Contact Liquido
          </h2>

          <p className="text-gray-600 mt-4 text-sm md:text-base leading-relaxed">
            Have a question about your order, delivery or our
            products? We&apos;re always happy to help.
          </p>
        </motion.div>

        {/* =========================================================
            MAIN CONTACT PANEL
        ========================================================= */}

        <motion.div
          initial={{
            opacity: 0,
            y: 40,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
          }}
          transition={{
            duration: 0.8,
          }}
          className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] overflow-hidden rounded-[2rem] bg-[#1C4672] shadow-xl"
        >

          {/* =====================================================
              LEFT PANEL
          ===================================================== */}

          <div className="relative overflow-hidden px-7 py-10 md:px-10 md:py-12 flex flex-col justify-between">

            {/* Decorative circles */}

            <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-[#4C86C4]/30" />

            <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#8FC0F4]/10" />

            <div className="relative z-10">

              <p
                className={`${quick.className} text-[#8FC0F4] text-sm uppercase tracking-[0.2em] mb-3`}
              >
                Need help?
              </p>

              <h3 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                Let&apos;s get you
                <br />
                sorted.
              </h3>

              <p className="text-white/75 text-sm md:text-base leading-relaxed mt-5 max-w-sm">
                Whether you have a question about a delivery,
                need help placing an order, or simply want to
                talk to us, we&apos;re here for you.
              </p>
            </div>

            {/* Illustration */}

            <motion.div
              initial={{
                opacity: 0,
                scale: 0.9,
              }}
              whileInView={{
                opacity: 1,
                scale: 1,
              }}
              viewport={{
                once: true,
              }}
              transition={{
                duration: 0.8,
                delay: 0.15,
              }}
              className="relative z-10 w-full h-52 md:h-64 my-8"
            >
              <Image
                src={assets.tiller}
                alt="Liquido customer support"
                fill
                className="object-contain"
              />
            </motion.div>

            {/* =================================================
                WHATSAPP CTA

                This remains separate from the form.
            ================================================= */}

            <div className="relative z-10">
              <button
                type="button"
                onClick={openWhatsApp}
                className="group inline-flex items-center justify-center gap-3 bg-white text-[#1C4672] px-6 py-3.5 rounded-xl font-semibold text-sm transition-all duration-300 hover:bg-[#8FC0F4] hover:scale-[1.02]"
              >
                <FaWhatsapp size={20} />

                <span>
                  Chat with us on WhatsApp
                </span>

                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>
            </div>

          </div>

          {/* =====================================================
              RIGHT FORM
          ===================================================== */}

          <div className="bg-white p-7 md:p-10 lg:p-12">

            <div className="mb-7">

              <p
                className={`${quick.className} text-[#4C86C4] text-xs uppercase tracking-[0.2em] mb-2`}
              >
                Send us a message
              </p>

              <h3 className="text-2xl md:text-3xl font-bold text-[#1C4672]">
                How can we help?
              </h3>

            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              {/* =================================================
                  NAME
              ================================================= */}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name{" "}
                  <span className="text-red-500">
                    *
                  </span>
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  className={`w-full rounded-xl px-4 py-3.5 bg-gray-50 text-gray-900 border ${
                    errors.name
                      ? "border-red-400"
                      : "border-gray-200"
                  } focus:border-[#4C86C4] focus:ring-2 focus:ring-[#4C86C4]/20 focus:outline-none transition`}
                />

                {errors.name && (
                  <p className="text-red-500 text-xs mt-1.5">
                    {errors.name}
                  </p>
                )}
              </div>

              {/* =================================================
                  PHONE
              ================================================= */}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number{" "}
                  <span className="text-red-500">
                    *
                  </span>
                </label>

                <input
                  type="tel"
                  name="contact"
                  value={formData.contact}
                  onChange={handleChange}
                  placeholder="e.g. 08012345678"
                  className={`w-full rounded-xl px-4 py-3.5 bg-gray-50 text-gray-900 border ${
                    errors.contact
                      ? "border-red-400"
                      : "border-gray-200"
                  } focus:border-[#4C86C4] focus:ring-2 focus:ring-[#4C86C4]/20 focus:outline-none transition`}
                />

                {errors.contact && (
                  <p className="text-red-500 text-xs mt-1.5">
                    {errors.contact}
                  </p>
                )}
              </div>

              {/* =================================================
                  SOCIAL
              ================================================= */}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Social Handle{" "}
                  <span className="text-gray-400 font-normal">
                    (optional)
                  </span>
                </label>

                <input
                  type="text"
                  name="social"
                  value={formData.social}
                  onChange={handleChange}
                  placeholder="@yourusername"
                  className="w-full rounded-xl px-4 py-3.5 bg-gray-50 text-gray-900 border border-gray-200 focus:border-[#4C86C4] focus:ring-2 focus:ring-[#4C86C4]/20 focus:outline-none transition"
                />
              </div>

              {/* =================================================
                  MESSAGE
              ================================================= */}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message{" "}
                  <span className="text-red-500">
                    *
                  </span>
                </label>

                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  rows={5}
                  placeholder="Tell us how we can help..."
                  className={`w-full rounded-xl px-4 py-3.5 bg-gray-50 text-gray-900 border ${
                    errors.message
                      ? "border-red-400"
                      : "border-gray-200"
                  } focus:border-[#4C86C4] focus:ring-2 focus:ring-[#4C86C4]/20 focus:outline-none transition resize-none`}
                />

                {errors.message && (
                  <p className="text-red-500 text-xs mt-1.5">
                    {errors.message}
                  </p>
                )}
              </div>

              {/* =================================================
                  SUBMIT
              ================================================= */}

              <button
                type="submit"
                disabled={loading}
                className="group w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-xl bg-[#4C86C4] text-white font-semibold transition-all duration-300 hover:bg-[#1C4672] hover:shadow-lg hover:shadow-[#1C4672]/20 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span>
                  {loading
                    ? "Sending message..."
                    : "Send Message"}
                </span>

                {!loading && (
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                )}
              </button>

              <p className="text-center text-xs text-gray-400">
                Your message will be securely sent to our
                team. We&apos;ll get back to you shortly.
              </p>

            </form>

          </div>
        </motion.div>

        {/* =========================================================
            CONTACT DETAILS
        ========================================================= */}

        <motion.div
          initial={{
            opacity: 0,
            y: 30,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
          }}
          transition={{
            duration: 0.7,
          }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5"
        >

          {/* =====================================================
              LOCATION
          ===================================================== */}

          <div className="group rounded-2xl bg-[#F5F9FD] p-6 flex items-start gap-4 border border-transparent hover:border-[#8FC0F4] transition">

            <div className="w-11 h-11 shrink-0 rounded-xl bg-[#8FC0F4]/30 flex items-center justify-center text-[#1C4672]">
              <MapPin size={21} />
            </div>

            <div>

              <p
                className={`${quick.className} text-xs uppercase tracking-wider text-[#4C86C4] mb-1`}
              >
                Visit Us
              </p>

              <p className="font-semibold text-[#1C4672] text-sm">
                107A Adeniyi Jones
              </p>

              <p className="text-gray-500 text-xs mt-1">
                Ikeja, Lagos
              </p>

            </div>

          </div>

          {/* =====================================================
              HOURS
          ===================================================== */}

          <div className="group rounded-2xl bg-[#F5F9FD] p-6 flex items-start gap-4 border border-transparent hover:border-[#8FC0F4] transition">

            <div className="w-11 h-11 shrink-0 rounded-xl bg-[#8FC0F4]/30 flex items-center justify-center text-[#1C4672]">
              <Clock size={21} />
            </div>

            <div>

              <p
                className={`${quick.className} text-xs uppercase tracking-wider text-[#4C86C4] mb-1`}
              >
                Opening Hours
              </p>

              <p className="font-semibold text-[#1C4672] text-sm">
                Mon – Sat: 9AM – 6PM
              </p>

              <p className="text-gray-500 text-xs mt-1">
                Sunday: 1PM – 6PM
              </p>

            </div>

          </div>

          {/* =====================================================
              CONTACT
          ===================================================== */}

          <div className="group rounded-2xl bg-[#F5F9FD] p-6 flex items-start gap-4 border border-transparent hover:border-[#8FC0F4] transition">

            <div className="w-11 h-11 shrink-0 rounded-xl bg-[#8FC0F4]/30 flex items-center justify-center text-[#1C4672]">
              <Phone size={21} />
            </div>

            <div>

              <p
                className={`${quick.className} text-xs uppercase tracking-wider text-[#4C86C4] mb-1`}
              >
                Contact
              </p>

              <a
                href="tel:+2347067259151"
                className="font-semibold text-[#1C4672] text-sm block hover:underline"
              >
                0706 725 9151
              </a>

              <a
                href="mailto:getliquido@gmail.com"
                className="text-gray-500 text-xs mt-1 block hover:text-[#1C4672]"
              >
                getliquido@gmail.com
              </a>

            </div>

          </div>

        </motion.div>

      </div>

      {/* ===========================================================
          SUCCESS MODAL
      =========================================================== */}

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-5">

            <div
              className="absolute inset-0 bg-[#1C4672]/70 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />

            <Confetti
              width={
                typeof window !== "undefined"
                  ? window.innerWidth
                  : 1200
              }
              height={
                typeof window !== "undefined"
                  ? window.innerHeight
                  : 800
              }
              recycle={false}
              numberOfPieces={100}
              gravity={0.15}
            />

            <motion.div
              initial={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              transition={{
                duration: 0.3,
              }}
              className="relative z-10 bg-white rounded-[2rem] p-8 md:p-10 shadow-2xl w-full max-w-md text-center"
            >

              {/* Close */}

              <button
                onClick={() =>
                  setShowModal(false)
                }
                className="absolute right-4 top-4 w-9 h-9 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200 transition"
              >
                <X size={18} />
              </button>

              {/* Icon */}

              <div className="w-20 h-20 rounded-full bg-[#8FC0F4]/30 flex items-center justify-center mx-auto mb-5">

                <CheckCircle2
                  size={42}
                  className="text-[#1C4672]"
                />

              </div>

              <h2 className="text-2xl md:text-3xl font-bold text-[#1C4672]">
                Message received!
              </h2>

              <p className="text-gray-500 text-sm leading-relaxed mt-3 max-w-sm mx-auto">
                Thanks for reaching out to LIQUIDO.
                We&apos;ve received your message and will
                get back to you shortly.
              </p>

              <button
                onClick={() =>
                  setShowModal(false)
                }
                className="mt-7 w-full bg-[#1C4672] hover:bg-[#4C86C4] text-white py-3.5 rounded-xl font-semibold transition"
              >
                Done
              </button>

            </motion.div>

          </div>
        )}
      </AnimatePresence>

    </section>
  );
};

export default Contact;