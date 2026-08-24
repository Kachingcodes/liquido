"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { assets } from "@/public/assets";
import { Quicksand } from "next/font/google";
import {
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const Order = () => {
  const [orderInfo, setOrderInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrderInfo = async () => {
      try {
        const homeInfoRef = doc(
          db,
          "store_info",
          "home_info"
        );

        const snapshot = await getDoc(homeInfoRef);

        if (snapshot.exists()) {
          const data = snapshot.data();

          setOrderInfo(
            data.order_info || null
          );
        }
      } catch (error) {
        console.error(
          "Error fetching Order information:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrderInfo();
  }, []);

  if (loading) {
    return null;
  }

  if (!orderInfo) {
    return null;
  }

  const steps = Array.isArray(orderInfo.steps)
    ? orderInfo.steps
    : [];

  const orderImage =
    orderInfo.image?.secureUrl || null;

  return (
    <section
      id="How To Order"
      className="
        w-full
        bg-white
        relative
        overflow-hidden
        px-4
        py-10
        md:py-14
      "
    >

      {/* ========================================
          HEADING
      ======================================== */}

      <h1
        className={`
          ${quick.className}
          text-3xl
          md:text-4xl
          font-bold
          text-center
          text-black
          mb-10
          md:mb-12
        `}
      >
        How to Order
      </h1>


      {/* ========================================
          MAIN CONTENT
      ======================================== */}

      <div
        className="
          max-w-7xl
          mx-auto
          flex
          flex-col
          md:flex-row
          items-center
          justify-between
          gap-10
          md:gap-16
        "
      >

        {/* ======================================
            IMAGE — DESKTOP ONLY
        ====================================== */}

        <motion.div
          initial={{
            opacity: 0,
            x: -100,
          }}
          whileInView={{
            opacity: 1,
            x: 0,
          }}
          viewport={{
            once: false,
            amount: 0.2,
          }}
          transition={{
            duration: 1.2,
          }}
          className="
            relative
            hidden
            md:flex
            md:w-1/2
            md:h-[420px]
            items-center
            justify-center
          "
        >

          {orderImage ? (
            <img
              src={orderImage}
              alt={
                orderInfo.image
                  ?.originalFilename ||
                "How to Order"
              }
              className="
                w-full
                h-full
                object-contain
              "
            />
          ) : (
            <Image
              src={assets.van}
              alt="van"
              fill
              className="object-contain"
            />
          )}

        </motion.div>


        {/* ======================================
            TIMELINE
        ====================================== */}

        <div
          className="
            w-full
            md:w-1/2
            px-2
            sm:px-4
            md:px-6
          "
        >

          <div
            className="
              relative
              pl-12
              sm:pl-14
              md:pl-16
            "
          >

            {/* ==================================
                CONNECTING LINE
            ================================== */}

            <div
              className="
                absolute
                left-[18px]
                sm:left-[22px]
                md:left-[24px]
                top-6
                bottom-6
                w-[2px]
                bg-[#4C86C4]/30
              "
            />


            {/* ==================================
                STEPS
            ================================== */}

            <div
              className="
                flex
                flex-col
                gap-8
                md:gap-10
              "
            >

              {steps.map((step, index) => (

                <motion.div
                  key={step.id ?? index}
                  initial={{
                    opacity: 0,
                    x: 60,
                  }}
                  whileInView={{
                    opacity: 1,
                    x: 0,
                  }}
                  viewport={{
                    once: false,
                    amount: 0.25,
                  }}
                  transition={{
                    duration: 0.7,
                    delay: index * 0.15,
                  }}
                  className="
                    relative
                  "
                >

                  {/* ==============================
                      DROP + NUMBER
                  ============================== */}

                  <div
                    className="
                      absolute
                      -left-14
                      sm:-left-[58px]
                      md:-left-[72px]
                      top-0
                      w-12.5
                      h-14
                      md:w-17
                      md:h-16
                      z-10
                    "
                  >

                    <Image
                      src={assets.drop}
                      alt="step"
                      fill
                      className="object-contain"
                    />

                    <span
                      className="
                        absolute
                        inset-0
                        flex
                        items-center
                        justify-center
                        text-[#1C4672]
                        font-bold
                        text-xs
                        md:text-sm
                        pt-1
                      "
                    >
                      {String(step.id).padStart(2, "0")}
                    </span>

                  </div>


                  {/* ==============================
                      STEP CONTENT
                  ============================== */}

                  <div
                    className="
                      group
                      rounded-xl
                      px-3
                      py-2
                      sm:px-4
                      sm:py-3
                      md:px-5
                      md:py-4
                      transition-all
                      duration-300
                      hover:bg-[#F4F8FC]
                    "
                  >

                    {/* TITLE */}

                    {step.title && (
                      <h3
                        className="
                          text-lg
                          md:text-xl
                          font-bold
                          text-[#1C4672]
                          mb-1
                          transition-colors
                          duration-300
                          group-hover:text-[#4C86C4]
                        "
                      >
                        {step.title}
                      </h3>
                    )}


                    {/* DESCRIPTION */}

                    {step.description && (
                      <p
                        className="
                          text-sm
                          md:text-base
                          leading-relaxed
                          text-gray-500
                          max-w-lg
                        "
                      >
                        {step.description}
                      </p>
                    )}

                  </div>

                </motion.div>

              ))}

            </div>

          </div>

        </div>

      </div>

    </section>
  );
};

export default Order;