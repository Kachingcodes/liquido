"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Quicksand } from "next/font/google";
import { Droplet } from "lucide-react";
import {
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const ChooseUs = () => {
  const [chooseInfo, setChooseInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  // ==========================================
  // FETCH CHOOSE INFO
  // ==========================================

  useEffect(() => {
    const fetchChooseInfo = async () => {
      try {
        const homeInfoRef = doc(
          db,
          "store_info",
          "home_info"
        );

        const snapshot = await getDoc(homeInfoRef);

        if (snapshot.exists()) {
          const data = snapshot.data();

          setChooseInfo(
            data.choose_info || null
          );
        }
      } catch (error) {
        console.error(
          "Error fetching Choose Us information:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchChooseInfo();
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

  if (!chooseInfo) {
    return null;
  }

  // ==========================================
  // TEXT ITEMS
  // ==========================================

  const textItems = [
    chooseInfo.text1,
    chooseInfo.text2,
    chooseInfo.text3,
    chooseInfo.text4,
    chooseInfo.text5,
    chooseInfo.text6,
  ].filter(Boolean);

  return (
    <section
      id="Why Choose Us"
      className="
        w-full
        flex
        justify-center
        items-center
        text-white
        bg-[#4C86C4]
        relative
        overflow-hidden
        py-10
        md:py-8
        p-2
        md:p-6
        bg-[url('/backgrounds/Desk2.svg')]
        bg-no-repeat
        bg-cover
        bg-center
      "
    >

      <div className="
        flex
        w-full
        md:flex-row
        flex-col
        p-4
        md:p-12
        items-center
        justify-evenly
      ">

        {/* =====================================
            TEXT SECTION
        ===================================== */}

        <div className="
          bg-[#4C86C4]
          shadow-lg
          shadow-[#000000]/40
          py-6
          md:py-12
          px-4
          md:px-8
          rounded-2xl
        ">

          <h2
            className={`
              ${quick.className}
              text-3xl
              md:text-4xl
              font-bold
              mb-4
              text-center
            `}
          >
            Why Choose Us
          </h2>

          <ul className="
            text-sm
            md:text-lg
            space-y-2
            md:space-y-3
          ">

            {textItems.map((text, index) => (
              <li
                key={index}
                className="flex items-center gap-2"
              >
                <Droplet
                  size={16}
                  className="text-[#04182e]"
                />

                {text}
              </li>
            ))}

          </ul>

        </div>


        {/* =====================================
            IMAGE
        ===================================== */}

        {chooseInfo.image?.secureUrl && (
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
            "
          >

            <img
              src={chooseInfo.image.secureUrl}
              alt={
                chooseInfo.image.originalFilename ||
                "Why Choose Us"
              }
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

export default ChooseUs;