"use client";
import { useStore } from "@/app/context/StoreContext";
import { BackgroundScrollLock } from "@/app/hooks/useBodyScrollLock";
import { AnimatePresence, motion } from "framer-motion";
import { X, Trash2 } from "lucide-react";
import { useRouter } from 'next/navigation';
import ProductImage from "./components/ProductImage";
import toast from "react-hot-toast";
import { normalizeMinOrderQty, validateCartMinimums } from "@/lib/pricing";


export default function Cart() {
   const router = useRouter();
   const {
    cartOpen,
    setCartOpen,
    toggleCart,
    cart,
    increaseQty,
    decreaseQty,
    removeFromCart,
  } = useStore();

  const totalPrice = cart.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);

  // Animation variants
  const drawerVariants = {
    hidden: { x: "100%" },
    visible: { x: 0 },
    exit: { x: "100%" },
  };

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 0.4 },
    exit: { opacity: 0 },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 50 },
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          {/* Overlay */}
          <motion.div
            key="overlay"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-black z-[40] backdrop-blur-sm"
            onClick={toggleCart}
          />

          {/* Drawer */}
          <motion.div
            key="drawer"
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ type: "spring", stiffness: 200, damping: 30 }}
            className="fixed top-0 right-0 h-dvh w-[min(100vw,24rem)] md:w-[400px] bg-white shadow-xl z-50 flex flex-col"
          >
            <BackgroundScrollLock />
            {/* Header */}
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-semibold">Your Cart</h2>
              <button
                type="button"
                aria-label="Close cart"
                onClick={toggleCart}
                className="p-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            {/* Cart Items */}
            <div className="p-4 overflow-y-auto flex-1">

              {cart.length === 0 ? (

                <div className="flex flex-col items-center justify-center h-full text-gray-500 gap-3">

                  <Trash2 size={40} />

                  <p>Your cart is empty.</p>

                </div>

              ) : (

    <div className="flex flex-col gap-3">
                <AnimatePresence>
                  {cart.map((item, index) => (
                    <motion.div
                      key={`${item.id}-${index}`}
                      variants={itemVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      transition={{ duration: 0.2 }}
                      className="flex justify-between items-center border-b py-3"
                    >
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#015385] shrink-0">
                          <ProductImage
                            image={item.image}
                            alt={item.name}
                            width={80}
                            height={80}
                            brandedFrame
                            compactFrame
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="flex flex-col gap-1">

                          <p className="font-semibold">
                            {item.name || item.adTitle}
                          </p>

                          <p className="text-sm text-gray-600">
                            {item.volume}
                          </p>

                          {item.packSize ? (
                            <p className="text-sm text-gray-600">
                              Pack of {item.packSize}
                            </p>
                          ) : null}

                          <p className="text-sm font-semibold text-[#1C4672]">
                            ₦{Number(item.price || 0).toLocaleString()} each
                          </p>

                          <p className="text-xs text-gray-500">
                            Subtotal: ₦
                            {(Number(item.price || 0) * item.qty).toLocaleString()}
                          </p>

                          {normalizeMinOrderQty(item.minOrderQty, 1) > 1 && (
                            <p className="text-[11px] font-medium text-amber-700">
                              Min order: {normalizeMinOrderQty(item.minOrderQty, 1)} units
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col items-end justify-end gap-5">
                          <button
                            aria-label={`Remove ${item.name || item.adTitle || "item"}`}
                            onClick={() => removeFromCart(item.variantId || item.id)}
                          >
                            <Trash2 size={18} className="text-red-500" />
                          </button>

                          <div className="flex items-center gap-3 border rounded-lg px-2 py-1">
                            <button
                              className={`w-7 h-7 rounded hover:bg-gray-100 transition ${
                                item.qty <= normalizeMinOrderQty(item.minOrderQty, 1)
                                  ? "opacity-40"
                                  : ""
                              }`}
                              onClick={() => decreaseQty(item.variantId || item.id)}
                            >
                              -
                            </button>
                            <span>{item.qty}</span>
                            <button
                              className="w-7 h-7 rounded hover:bg-gray-100 transition"
                              onClick={() => increaseQty(item.variantId || item.id)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                </div>
              )}
            </div>

            {/* Footer Total */}
            <div className="p-2 border-t font-semibold text-lg flex justify-between">
              <span>Total:</span>
              <span>₦{totalPrice.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between p-2 mb-2">
              <button 
                onClick={toggleCart}
                className="bg-[#1C4672] px-4 py-2 rounded-lg text-white">
                Continue
              </button>

              <button 
              onClick={() => {
              const check = validateCartMinimums(cart);
              if (!check.valid) {
                toast.error(check.violations[0].message);
                return;
              }

              setCartOpen(false);

              setTimeout(() => {
                router.push("/checkout");
              }, 100);
            }}
              className="bg-[#1C4672] px-4 py-2 rounded-lg text-white">
                Checkout
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
