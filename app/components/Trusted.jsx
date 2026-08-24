"use client";

import { motion, useAnimation } from "framer-motion";
import { useEffect, useState } from "react";
import { Quicksand } from "next/font/google";
import {
  collection,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

export default function Trusted() {
  const controls = useAnimation();

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  // --------------------------------------------------
  // FETCH TRUSTED IMAGES
  // --------------------------------------------------

  useEffect(() => {
    const fetchTrustedImages = async () => {
      try {
        const trustedCollection = collection(
          db,
          "store_info",
          "adverts",
          "trusted"
        );

        const trustedQuery = query(
          trustedCollection,
          orderBy("createdAt", "asc")
        );

        const snapshot = await getDocs(trustedQuery);

        const fetchedImages = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setImages(fetchedImages);
      } catch (error) {
        console.error(
          "Error fetching trusted images:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTrustedImages();
  }, []);

  // --------------------------------------------------
  // START ANIMATION
  // --------------------------------------------------

  useEffect(() => {
    if (images.length === 0) return;

    controls.start({
      x: ["0%", "-100%"],
      transition: {
        x: {
          repeat: Infinity,
          repeatType: "loop",
          duration: 10,
          ease: "linear",
        },
      },
    });
  }, [controls, images]);

  // --------------------------------------------------
  // PAUSE / PLAY
  // --------------------------------------------------

  const handlePause = () => {
    controls.stop();
  };

  const handlePlay = () => {
    controls.start({
      x: ["0%", "-100%"],
      transition: {
        x: {
          repeat: Infinity,
          repeatType: "loop",
          duration: 20,
          ease: "linear",
        },
      },
    });
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="relative w-full overflow-hidden py-20">

      <h1
        className={`${quick.className} text-3xl md:text-4xl text-black text-center mb-8 p-2`}
      >
        TRUSTED BY
      </h1>

      {!loading && images.length > 0 && (
        <motion.div
          className="flex gap-8"
          animate={controls}
          onHoverStart={handlePause}
          onHoverEnd={handlePlay}
          onTouchStart={handlePause}
          onTouchEnd={handlePlay}
        >

          {/* Duplicate images for seamless scrolling */}
          {[...images, ...images].map((image, i) => (
            <div
              key={`${image.id}-${i}`}
              className="min-w-[140px] h-[100px] relative"
            >
              <img
                src={image.secureUrl}
                alt={
                  image.originalFilename ||
                  `Trusted company ${i + 1}`
                }
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
          ))}

        </motion.div>
      )}

    </div>
  );
}