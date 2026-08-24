"use client";

import React, { useState, useEffect } from "react";
import { Quicksand } from "next/font/google";
import {
  collection,
  onSnapshot,
  query,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";
import {
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa6";
import toast from "react-hot-toast";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(null);

  const [faqs, setFaqs] = useState([]);
  const [loadingFaqs, setLoadingFaqs] = useState(true);

  const [formData, setFormData] = useState({
    question: "",
  });

  const [submittingQuestion, setSubmittingQuestion] = useState(false);

  /* =========================================================
     HANDLE INPUT CHANGE
  ========================================================= */

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  /* =========================================================
     SUBMIT QUESTION
     
     Saves to:
     
     Inquiries
        └── document
             ├── type: "FAQ"
             ├── question
             ├── answer
             ├── status: "new"
             └── createdAt
     
     Then opens WhatsApp.
  ========================================================= */

  const handleSubmit = async (e) => {
    e.preventDefault();

    const question = formData.question.trim();

    if (!question) {
      toast.error("Please enter your question.");
      return;
    }

    setSubmittingQuestion(true);

    try {
      /* =======================================================
         SAVE TO FIRESTORE
      ======================================================= */

      await addDoc(collection(db, "Inquiries"), {
        type: "FAQ",
        question: question,
        answer: "",
        status: "new",
        createdAt: serverTimestamp(),
      });

      /* =======================================================
         OPEN WHATSAPP
      ======================================================= */

      const phoneNumber = "2347062757706";

      const message = `Hello LIQUIDO 💧, I have a question:

${question}`;

      const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(
        message
      )}`;

      window.open(
        whatsappURL,
        "_blank",
        "noopener,noreferrer"
      );

      /* =======================================================
         RESET FORM
      ======================================================= */

      setFormData({
        question: "",
      });

      toast.success("Your question has been sent!");

    } catch (error) {
      console.error(
        "Error saving FAQ inquiry:",
        error
      );

      toast.error(
        "Unable to send your question. Please try again."
      );
    } finally {
      setSubmittingQuestion(false);
    }
  };

  /* =========================================================
     FETCH FAQs
  ========================================================= */

  useEffect(() => {
    const q = query(collection(db, "faqs"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .filter((faq) => faq.active === true);

        setFaqs(data);
        setLoadingFaqs(false);
      },
      (error) => {
        console.error("Error loading FAQs:", error);
        setLoadingFaqs(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return (
    <section
      id="FAQ"
      className="relative w-full bg-white scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 md:py-16">

        {/* =====================================================
            HEADER
        ===================================================== */}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="max-w-2xl mb-10 md:mb-14"
        >
          <p
            className={`${quick.className} text-[#4C86C4] text-sm uppercase tracking-[0.25em] mb-3`}
          >
            Need to know?
          </p>

          <h1
            className={`${quick.className} text-3xl md:text-5xl text-[#1C4672] leading-tight`}
          >
            Frequently Asked
            <br className="hidden md:block" /> Questions
          </h1>

          <p className="text-gray-500 mt-4 text-sm md:text-base max-w-xl leading-relaxed">
            Find quick answers to some of the questions we get asked
            most often.
          </p>
        </motion.div>

        {/* =====================================================
            FAQ CONTENT
        ===================================================== */}

        <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 lg:gap-12 items-start">

          {/* ===================================================
              LEFT — ASK A QUESTION
          =================================================== */}

          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="relative overflow-hidden rounded-[2rem] bg-[#1C4672] p-7 md:p-9"
          >
            {/* Decorative circles */}

            <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-[#4C86C4]/30" />

            <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-[#8FC0F4]/10" />

            <div className="relative z-10">

              <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-6">
                <FaWhatsapp
                  size={25}
                  className="text-white"
                />
              </div>

              <h2 className="text-2xl md:text-3xl font-bold text-white">
                Still have a question?
              </h2>

              <p className="text-white/70 text-sm leading-relaxed mt-3 mb-7">
                Didn&apos;t find what you were looking for?
                Send us your question and we&apos;ll be happy to
                help you out.
              </p>

              {/* =================================================
                  QUESTION FORM
              ================================================= */}

              <form
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                <div>

                  <label className="block text-xs uppercase tracking-wider text-[#8FC0F4] mb-2">
                    Your Question
                  </label>

                  <textarea
                    name="question"
                    value={formData.question}
                    onChange={handleChange}
                    required
                    rows={4}
                    placeholder="What would you like to know?"
                    disabled={submittingQuestion}
                    className="w-full rounded-xl px-4 py-3.5 bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:border-[#8FC0F4] focus:ring-2 focus:ring-[#8FC0F4]/20 focus:outline-none resize-none transition disabled:opacity-60"
                  />

                </div>

                <button
                  type="submit"
                  disabled={submittingQuestion}
                  className="group w-full flex items-center justify-center gap-3 bg-white text-[#1C4672] py-3.5 px-5 rounded-xl font-semibold text-sm transition-all duration-300 hover:bg-[#8FC0F4] hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <FaWhatsapp size={19} />

                  <span>
                    {submittingQuestion
                      ? "Sending..."
                      : "Ask on WhatsApp"}
                  </span>

                  {!submittingQuestion && (
                    <ArrowRight
                      size={17}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  )}
                </button>
              </form>

              <p className="text-white/40 text-[11px] mt-4 text-center">
                We&apos;ll connect you directly with our team.
              </p>

            </div>
          </motion.div>

          {/* ===================================================
              RIGHT — FAQ ACCORDION
          =================================================== */}

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="space-y-3"
          >

            {loadingFaqs ? (

              <div className="space-y-3">

                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-[72px] rounded-2xl bg-[#F5F9FD] animate-pulse"
                  />
                ))}

              </div>

            ) : faqs.length === 0 ? (

              <div className="rounded-2xl bg-[#F5F9FD] p-8 text-center">

                <p className="text-gray-500 text-sm">
                  No frequently asked questions available yet.
                </p>

              </div>

            ) : (

              faqs.map((faq, i) => {

                const isOpen = openIndex === i;

                return (
                  <motion.div
                    key={faq.id}
                    layout
                    className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                      isOpen
                        ? "border-[#8FC0F4] bg-[#F5F9FD] shadow-sm"
                        : "border-gray-100 bg-white hover:border-[#8FC0F4]/60"
                    }`}
                  >

                    {/* Question */}

                    <button
                      type="button"
                      onClick={() =>
                        setOpenIndex(
                          isOpen ? null : i
                        )
                      }
                      className="w-full flex items-center gap-4 text-left p-5 md:p-6"
                      aria-expanded={isOpen}
                    >

                      {/* Number */}

                      <span
                        className={`hidden sm:flex shrink-0 w-9 h-9 rounded-lg items-center justify-center text-xs font-bold transition ${
                          isOpen
                            ? "bg-[#1C4672] text-white"
                            : "bg-[#8FC0F4]/20 text-[#1C4672]"
                        }`}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>

                      {/* Question */}

                      <span
                        className={`flex-1 text-sm md:text-base font-semibold transition ${
                          isOpen
                            ? "text-[#1C4672]"
                            : "text-gray-800"
                        }`}
                      >
                        {faq.question}
                      </span>

                      {/* Icon */}

                      <span
                        className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition ${
                          isOpen
                            ? "bg-[#1C4672] text-white rotate-180"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <ChevronDown size={18} />
                      </span>

                    </button>

                    {/* Answer */}

                    <AnimatePresence initial={false}>

                      {isOpen && (
                        <motion.div
                          initial={{
                            height: 0,
                            opacity: 0,
                          }}
                          animate={{
                            height: "auto",
                            opacity: 1,
                          }}
                          exit={{
                            height: 0,
                            opacity: 0,
                          }}
                          transition={{
                            duration: 0.25,
                            ease: "easeInOut",
                          }}
                        >

                          <div className="px-5 md:px-6 pb-6 sm:pl-[4.75rem]">

                            <div className="h-px bg-[#8FC0F4]/30 mb-4" />

                            <p className="text-sm text-gray-600 leading-7">
                              {faq.answer}
                            </p>

                          </div>

                        </motion.div>
                      )}

                    </AnimatePresence>

                  </motion.div>
                );

              })

            )}

          </motion.div>

        </div>

        {/* =====================================================
            BOTTOM SUPPORT STRIP
        ===================================================== */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.7,
            delay: 0.1,
          }}
          className="mt-8 rounded-2xl bg-[#F5F9FD] border border-[#8FC0F4]/20 px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4"
        >

          <div className="text-center sm:text-left">

            <p className="font-semibold text-[#1C4672] text-sm">
              Can&apos;t find what you&apos;re looking for?
            </p>

            <p className="text-gray-500 text-xs mt-1">
              Our team is just a message away.
            </p>

          </div>

          <a
            href="https://wa.me/2347062757706"
            target="_blank"
            rel="noopener noreferrer"
            className="group shrink-0 flex items-center gap-2 text-[#1C4672] font-semibold text-sm hover:text-[#4C86C4] transition"
          >
            <FaWhatsapp size={19} />

            Chat with Liquido

            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-1"
            />
          </a>

        </motion.div>

      </div>
    </section>
  );
}