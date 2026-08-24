"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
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

const Distance = () => {
  const [distanceInfo, setDistanceInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  // ==========================================
  // FETCH DISTANCE INFORMATION
  // ==========================================

  useEffect(() => {
    const fetchDistanceInfo = async () => {
      try {
        const homeInfoRef = doc(
          db,
          "store_info",
          "home_info"
        );

        const snapshot = await getDoc(homeInfoRef);

        if (snapshot.exists()) {
          const data = snapshot.data();

          setDistanceInfo(
            data.distance_info || null
          );
        }
      } catch (error) {
        console.error(
          "Error fetching Distance information:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDistanceInfo();
  }, []);

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return null;
  }

  // ==========================================
  // NO DATA
  // ==========================================

  if (!distanceInfo) {
    return null;
  }

  const image1 =
    distanceInfo.image1?.secureUrl || null;

  const image2 =
    distanceInfo.image2?.secureUrl || null;

  const description =
    distanceInfo.description || "";

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section
      className="
        w-full
        flex
        justify-center
        items-center
        bg-white
        text-black
        relative
        overflow-hidden
      "
    >

      <div
        className="
          flex
          w-full
          flex-col
          md:flex-row
          p-4
          md:p-8
          items-center
          justify-evenly
          gap-6
          md:gap-4
        "
      >

        {/* ======================================
            LEFT IMAGE
        ====================================== */}

        {image1 && (
          <motion.div
            initial={{
              opacity: 0,
              x: 100,
            }}
            whileInView={{
              opacity: 1,
              x: 0,
            }}
            viewport={{
              once: false,
              amount: 0.3,
            }}
            exit={{
              opacity: 0,
              x: 100,
            }}
            transition={{
              duration: 1.2,
            }}
            className="
              relative
              w-40
              h-40
              md:w-80
              md:h-80
              flex-shrink-0
            "
          >
            <img
              src={image1}
              alt="Distance"
              className="
                w-full
                h-full
                object-contain
              "
            />
          </motion.div>
        )}


        {/* ======================================
            TEXT
        ====================================== */}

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
            once: false,
            amount: 0.3,
          }}
          transition={{
            duration: 1,
          }}
          className={`
            ${quick.className}
            py-6
            md:py-12
            px-8
            text-2xl
            md:text-4xl
            text-center
            md:text-left
            max-w-2xl
            leading-relaxed
          `}
        >
          {description && (
            <p className="whitespace-pre-line">
              {description}
            </p>
          )}
        </motion.div>


        {/* ======================================
            RIGHT IMAGE
        ====================================== */}

        {image2 && (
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
              amount: 0.3,
            }}
            exit={{
              opacity: 0,
              x: -100,
            }}
            transition={{
              duration: 1.2,
            }}
            className="
              relative
              w-40
              h-40
              md:w-80
              md:h-80
              flex-shrink-0
            "
          >
            <img
              src={image2}
              alt="Liquids"
              className="
                w-full
                h-full
                object-contain
              "
            />
          </motion.div>
        )}

      </div>

    </section>
  );
};

export default Distance;