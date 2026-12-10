import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass } from "lucide-react";
import { FaXTwitter, FaWhatsapp, FaInstagram, FaTiktok, FaLinkedin } from "react-icons/fa6";
import { Quicksand } from "next/font/google";
import { useStore } from "./../context/StoreContext";
import Link from "next/link";
import toast from "react-hot-toast";
import { formatNaira, normalizeMinOrderQty, parsePrice } from "@/lib/pricing";

const EMPTY_HERO = {
  badge1: "",
  badge2: "",
  heading: "",
  description: "",
  point1: "",
  point2: "",
  point3: "",
  slides: [],
};




const quick = Quicksand({
  subsets: ["latin"],
  weight: ["600"]
});

export default function Hero() {
  const { addToCart, openCart } = useStore();
  const [drops, setDrops] = useState([]);
  const [cartPopup, setCartPopup] = useState(null);
  const [popupProgress, setPopupProgress] = useState(100);
  // const router = useRouter();

const [hero, setHero] = useState(EMPTY_HERO);
const [heroLoaded, setHeroLoaded] = useState(false);
const [index, setIndex] = useState(0);

const items = hero.slides || [];
const autoplayRef = useRef(null);

useEffect(() => {
  async function loadHero() {
    try {
      const response = await fetch("/api/store-info/settings");
      if (response.ok) {
        const result = await response.json();
        const heroData = result?.data?.hero || {};
        setHero({
          ...EMPTY_HERO,
          ...heroData,
          slides: heroData.slides || [],
        });
      }
    } catch (error) {
      console.error("Failed to load Hero information:", error);
    } finally {
      setHeroLoaded(true);
    }
  }

  loadHero();
}, []);

function handleOrderNow(product) {
  const numericPrice = parsePrice(product.price);
  if (numericPrice === null) {
    toast.error("Price unavailable for this promotional product.");
    return;
  }

  const minOrderQty = normalizeMinOrderQty(product.minOrderQty, 1);
  const slideKey = `hero-${product.id || product.adTitle}`;
  const slideName = product.adTitle || "Promotional Product";
  const imageObj = product.image?.publicId
    ? { publicId: product.image.publicId, secureUrl: product.image.url || "" }
    : product.image?.url || null;

  const cartProduct = {
    id: slideKey,
    variantId: slideKey,
    heroSlideId: product.id || "",
    name: slideName,
    adTitle: slideName,
    volume: product.adDiscount || "Promotional Offer",
    packSize: "",
    price: numericPrice,
    minOrderQty,
    stock: 999,
    image: imageObj,
  };

  addToCart(cartProduct, minOrderQty);

  setCartPopup({
    id: cartProduct.id,
    name: slideName,
    price: numericPrice,
    minOrderQty,
    qty: minOrderQty,
    image: product.image?.url || "",
  });

  setPopupProgress(100);
}

useEffect(() => {
  if (!cartPopup) return;

  const duration = 7000;
  const intervalTime = 50;
  const decrement = (100 * intervalTime) / duration;

  const interval = setInterval(() => {
    setPopupProgress((prev) => {
      const next = prev - decrement;

      if (next <= 0) {
        clearInterval(interval);
        setCartPopup(null);
        return 0;
      }

      return next;
    });
  }, intervalTime);

  return () => clearInterval(interval);
}, [cartPopup]);

function stopAutoplay() {
  if (autoplayRef.current) {
    clearInterval(autoplayRef.current);
    autoplayRef.current = null;
  }
}

function startAutoplay() {
  stopAutoplay();

  if (items.length <= 1) return;

  autoplayRef.current = setInterval(() => {
    setIndex((i) => (i + 1) % items.length);
  }, 5000);
}

useEffect(() => {
  if (!heroLoaded || items.length <= 1) {
    if (autoplayRef.current) {
      clearInterval(autoplayRef.current);
      autoplayRef.current = null;
    }
    return;
  }

  if (autoplayRef.current) {
    clearInterval(autoplayRef.current);
  }
  autoplayRef.current = setInterval(() => {
    setIndex((i) => (i + 1) % items.length);
  }, 5000);

  return () => {
    if (autoplayRef.current) {
      clearInterval(autoplayRef.current);
      autoplayRef.current = null;
    }
  };
}, [heroLoaded, items.length]);

   const handleExploreLiquido = () => {
  // Add drop on click
  const newDrop = { id: Date.now() };
  setDrops((prev) => [...prev, newDrop]);

  // Remove drop after animation
  setTimeout(() => {
    setDrops((prev) => prev.filter((drop) => drop.id !== newDrop.id));
  }, 3000);

  setTimeout(() => {
    const element = document.getElementById("Categories");
    if (element) {
      const navbarHeight = 60;
      const elementPosition = element.getBoundingClientRect().top + window.scrollY;
      const offsetPosition = elementPosition - navbarHeight;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  }, 500);
};
  const phoneNumber = "2347062757706"; 
  const message = "Hello Liquido 💧. I would like to make some inquiries.";

  return (
  <section id="Home"
    className="relative overflow-hidden">
      <div
        className="absolute inset-0 -z-10"
        style={{
          background: `linear-gradient(150deg, rgba(20,70,114,0.95) 0%, rgba(86,134,196,0.92) 70%, rgba(255,255,255,0.02) 100%)`,
        }}
      />

      <div className="max-w-7xl mx-auto px-3 md:px-6 lg:px-8 py-20 lg:py-24">

      {/*MOBILE VIEW HERE*/}
      <div className="flex relative md:hidden mb-7">
        <div className="relative w-full min-h-[290px] py-6 rounded-2xl overflow-hidden shadow-xl border border-white/10 bg-gradient-to-br from-white/5 to-white/10 backdrop-blur-xl flex items-center">

          {/* Background circles */}
          <div className="absolute -left-16 -top-10 w-56 h-56 rounded-full opacity-10"
            style={{ background: "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.08), transparent 30%)" }} />

          <div className="absolute -right-16 -bottom-10 w-60 h-60 rounded-full opacity-8"
            style={{ background: "radial-gradient(circle at 70% 70%, rgba(255,255,255,0.06), transparent 30%)" }} />


          {/* Content */}
          <div className="relative z-10 w-full flex items-center justify-center px-4">
            <AnimatePresence initial={false} mode="wait">
              {items.map((p, i) => {
                if (i !== index) return null;
                return (
                  <motion.div
                    key={p.id}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                    onDragStart={stopAutoplay}
                    onDragEnd={(e, info) => {
                      if (items.length <=1) return;

                      const swipeThreshold = 50;

                      if (info.offset.x < -swipeThreshold) {
                        setIndex((prev) => (prev + 1) % items.length);
                      } else if (info.offset.x > swipeThreshold) {
                        setIndex((prev) => (prev - 1 + items.length) % items.length);
                      }

                      startAutoplay();
                    }}

                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: -6 }}
                    transition={{ duration: 0.45 }}
                    className="w-full cursor-grab active:cursor-grabbing"
                  >

                    <div className="grid grid-cols-1 gap-4 items-center">

                      {/* Image */}
                      <div className="flex items-center justify-center">
                        <div className="relative flex items-center justify-center">
                          <motion.div
                            animate={{ rotate: [0, 3, 0, -3, 0] }}
                            transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                            className="absolute inset-0"
                          />
                          {p.image?.url ? (
                            <img
                              src={p.image.url}
                              alt={p.adTitle || "Promotional slide"}
                              className="w-30 h-30 object-contain z-10"
                            />
                          ) : (
                            <div className="w-30 h-30 flex items-center justify-center text-white/50 text-xs">
                              No image
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Text */}
                      <div className="">
                        <div className="inline-flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/10 border border-white/10 text-white">
                            {p.adText}
                          </span>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">

                          <span className="px-3 py-1.5 rounded-lg bg-white text-slate-800 text-xs font-semibold">
                            {formatNaira(p.price) || p.price}
                          </span>

                          {normalizeMinOrderQty(p.minOrderQty, 1) > 1 && (
                            <span className="px-2 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-100 text-[10px] font-semibold">
                              Min order: {normalizeMinOrderQty(p.minOrderQty, 1)}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOrderNow(p)}
                            className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white/10 border border-white/10 backdrop-blur-sm text-white hover:bg-white hover:text-slate-800 transition"
                          >
                            Order now
                          </button>

                        </div>

                        <div className="mt-3 flex items-center gap-1 text-xs text-white/70">
                          <span>•</span>
                          <span>{p.adDiscount}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Indicators */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
            {items.map((p, i) => (
              <button
                key={`indicator-${p.id}`}
                onClick={() => setIndex(i)}
                className={`w-1.5 h-1.5 rounded-full transition-transform ${i === index ? "scale-110 bg-white" : "bg-white/30"}`}
              />
            ))}
          </div>
        </div>
      </div>


      {/*ENDS HERE*/}

      {/*DESKTOP VIEW*/}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-6"
            >
              <div className="hidden md:inline-flex items-center gap-3 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full shadow-sm border border-white/10">
                <span className="text-xs uppercase tracking-wider text-white/90 font-medium">Liquido</span>
                <span className="text-xs text-white/80">{hero.badge1} • {hero.badge2}</span>
              </div>

              <h1 className={`${quick.className} text-2xl sm:text-3xl lg:text-5xl leading-tight font-extrabold text-[#d7e2ee] drop-shadow-lg`}>
                {hero.heading}
                {/* <span className="block text-xl sm:text-xl font-medium text-white/90 mt-2">Fresh drinks • Personal care • Culinary essentials</span> */}
              </h1>

              <p className="text-white/85 max-w-xl text-md">
                {hero.description}
              </p>

              <div className="flex   gap-3">
                {/* CTA BUTTON */}
                <button
                  onClick={handleExploreLiquido}
                  onMouseEnter={stopAutoplay}
                  onMouseLeave={startAutoplay}
                  className="relative inline-flex items-center gap-3 rounded-2xl px-6 py-3 bg-white/10 backdrop-blur-md border border-white/20 shadow-md
                    hover:scale-105 transition">

                  <motion.span
                    whileHover={{ x: 6 }}
                    transition={{ type: "spring", stiffness: 300 }}
                    className="text-white font-semibold flex gap-3"
                  >
                    Explore Liquido <Compass size={18} className="mt-1" />
                  </motion.span>
                </button>

                {/* SOCIALS CLUSTER */}
                <div className="hidden sm:flex items-center gap-1.5">
                  {[
                    { href: "https://twitter.com/liquido_ng", icon: <FaXTwitter size={18} /> },
                    { href: `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`, icon: <FaWhatsapp size={18} /> },
                    { href: "https://instagram.com/liquido.ng", icon: <FaInstagram size={18} /> },
                    { href: "https://tiktok.com/@liquido.ng", icon: <FaTiktok size={18} /> },
                    { href: "https://linkedin.com/company/liquidong", icon: <FaLinkedin size={18} /> },
                  ].map((item, i) => (
                    <motion.a
                      key={i}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ y: -6 }}
                      transition={{ type: "spring", stiffness: 320, damping: 20 }}
                      className="relative p-2 rounded-lg bg-white/6 backdrop-blur-sm border border-white/10 text-white shadow-sm
                        hover:shadow-lg hover:z-10">
                      {item.icon}
                    </motion.a>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3 sm:gap-4 text-sm text-white/80">
                <div className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-white/80" />
                  <span className="text-sm md:text-md">{hero.point1}</span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-white/60" />
                  <span className="text-sm md:text-md">{hero.point2}</span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-white/60" />
                  <span className="text-sm md:text-md">{hero.point3}</span>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="lg:col-span-6">
            <div className="md:flex relative hidden">
              <div className="relative w-full min-h-[420px] sm:min-h-[460px] py-8 rounded-3xl overflow-hidden shadow-2xl border border-white/10 bg-gradient-to-br from-white/6 to-white/3 backdrop-blur-2xl flex items-center">

                <div className="relative z-10 w-full flex items-center justify-center px-6">
                  <AnimatePresence initial={false} mode="wait">
                    {items.map((p, i) => {
                      if (i !== index) return null;
                      return (
                        <motion.div
                          key={p.id}
                          initial={{ opacity: 0, scale: 0.96, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.98, y: -8 }}
                          transition={{ duration: 0.6 }}
                          className="w-full max-w-3xl"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                            <div className="flex items-center justify-center">
                              <div className="relative ">
                                <motion.div
                                  animate={{ rotate: [0, 4, 0, -3, 0] }}
                                  transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                                  className="absolute inset-0"
                                />

                                {p.image?.url ? (
                                  <img
                                    src={p.image.url}
                                    alt={p.adTitle || "Promotional slide"}
                                    className="w-70 h-60 object-contain z-10"
                                  />
                                ) : (
                                  <div className="w-70 h-60 flex items-center justify-center text-white/50">
                                    No image
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="pt-6 sm:pt-0">
                              <div className="inline-flex flex-wrap items-center gap-2 mb-3">
                                <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 border border-white/10 text-white">
                                  {formatNaira(p.price) || p.price}
                                </span>
                                {normalizeMinOrderQty(p.minOrderQty, 1) > 1 && (
                                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-400/20 border border-amber-300/40 text-amber-100">
                                    Minimum order: {normalizeMinOrderQty(p.minOrderQty, 1)} units
                                  </span>
                                )}
                              </div>
                              <h3 className="text-2xl font-bold text-white">{p.adTitle}</h3>
                              <p className="text-white/85 mt-3">{p.adText}</p>

                              <div className="mt-6 flex gap-3">
                                <button
                                  type="button"
                                  onClick={() => handleOrderNow(p)}              
                                  className="text-sm font-medium px-4 py-2 rounded-xl bg-gray-200 hover:bg-white text-slate-800 hover:opacity-95 transition">Order now
                                </button>
                              </div>

                              <div className="mt-5 flex items-center gap-2 text-sm text-white/70">
                                <span>•</span>
                                <span>{p.adDiscount}</span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                  {items.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setIndex(i)}
                      className={`w-2 h-2 rounded-full transition-transform ${i === index ? "scale-110 bg-white" : "bg-white/30"}`}
                      aria-label={`Go to slide ${i + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 hidden md:flex items-center gap-4 overflow-x-auto py-2 no-scrollbar">
              {items.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setIndex(i)}
                  className={`min-w-[140px] flex-shrink-0 p-3 rounded-xl border border-white/8 backdrop-blur-sm bg-white/4 hover:scale-105 transition ${i === index ? "ring-2 ring-white/20" : ""}`}
                >
                  <div className="flex items-center gap-3">
                    {p.image?.url ? (
                      <img
                        src={p.image.url}
                        alt={p.adTitle || "Promotional slide"}
                        className="w-12 h-12 object-contain"
                      />
                    ) : (
                      <div className="w-12 h-12 flex items-center justify-center text-white/50">
                        No image
                      </div>
                    )}
                    <div className="text-left">
                      <div className="text-sm font-semibold text-white">{p.adTitle}</div>
                      <div className="text-xs text-white/70">{p.adText}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ========ADD TO CART POPUP======= */}

      <AnimatePresence>
        {cartPopup && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-5 left-1/2 z-[100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 overflow-hidden rounded-2xl bg-white shadow-2xl border border-gray-200"
          >

            <div className="p-4">

              <div className="flex items-center gap-3">

                {/* Product Image */}

                {cartPopup.image ? (
                  <img
                    src={cartPopup.image}
                    alt={cartPopup.name}
                    className="h-14 w-14 rounded-xl object-contain border bg-gray-50"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 text-xs text-gray-400">
                    No image
                  </div>
                )}

                {/* Product Information */}

                <div className="min-w-0 flex-1">

                  <p className="text-xs text-gray-500">
                    Added to cart
                  </p>

                  <h4 className="truncate text-sm font-semibold text-[#1C4672]">
                    {cartPopup.name}
                  </h4>

                  <p className="mt-1 text-sm font-medium text-gray-700">
                    ₦{Number(cartPopup.price || 0).toLocaleString()}
                    {Number(cartPopup.minOrderQty || 1) > 1 && (
                      <span className="ml-2 text-xs text-amber-700">
                        • Qty {cartPopup.qty} (Min. {cartPopup.minOrderQty})
                      </span>
                    )}
                  </p>

                </div>

              </div>

              {/* Buttons */}

              <div className="mt-4 grid grid-cols-2 gap-2">

                <button
                  type="button"
                  onClick={() => setCartPopup(null)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  Continue Shopping
                </button>

                <Link
                  href="/liquidostores?cart=open"
                  onClick={() => {
                    setCartPopup(null);
                    openCart();
                  }}
                  className="rounded-xl bg-[#1C4672] px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#4C86C4]"
                >
                  Go to Cart
                </Link>

              </div>

            </div>

            {/* Progress Bar */}

            <div className="h-1 w-full bg-gray-100">

              <motion.div
                className="h-full bg-[#1C4672]"
                style={{
                  width: `${popupProgress}%`,
                }}
              />

            </div>

          </motion.div>
        )}
      </AnimatePresence>

    </section>
  );
}
