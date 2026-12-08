"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";

import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { normalizeMinOrderQty, parsePrice } from "@/lib/pricing";

const StoreContext = createContext();

export function StoreProvider({ children }) {
  // =========================================================
  // URL
  // =========================================================

  const searchParams = useSearchParams();

  // =========================================================
  // STATES
  // =========================================================

  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);

  const [favourites, setFavourites] = useState([]);
  const [viewFavourites, setViewFavourites] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);

  const [viewSearchResults, setViewSearchResults] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  const [isMobile, setIsMobile] = useState(false);
  const [leftSideOpen, setLeftSideOpen] = useState(false);

  const [activeCategory, setActiveCategory] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);

  const leftCartRef = useRef(null);
  const topCartRef = useRef(null);

  const [shopReady, setShopReady] = useState(false);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [cart, setCart] = useState([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const cartRef = useRef(cart);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const loading = !shopReady || !productsLoaded;

  // =========================================================
  // CART — LOAD
  // =========================================================

  useEffect(() => {
    const savedCart = localStorage.getItem("cart");

    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (error) {
        console.error("Error loading cart:", error);
        setCart([]);
      }
    }

    setCartLoaded(true);
  }, []);

  // =========================================================
  // CART — SAVE
  // =========================================================

  useEffect(() => {
    if (!cartLoaded) return;

    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart, cartLoaded]);

  // =========================================================
  // DETECT MOBILE
  // =========================================================

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // =========================================================
  // SCROLL LOCK
  // =========================================================

  useEffect(() => {
    if (
      (isMobile && (cartOpen || leftSideOpen)) ||
      (!isMobile && cartOpen)
    ) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen, leftSideOpen, isMobile]);

  // =========================================================
  // IMPORTANT:
  // READ CATEGORY + OPTION FROM URL
  // =========================================================

  useEffect(() => {
    const categoryId = searchParams.get("categoryId");
    const optionId = searchParams.get("optionId");

    console.log("URL FILTER:", {
      categoryId,
      optionId,
    });

    /*
     * If Categories.jsx sent us a category,
     * use it.
     */

    if (categoryId) {
      setActiveCategory(categoryId);
    } else {
      /*
       * No category in URL.
       *
       * We don't automatically choose the first category here.
       * TopSide can continue doing that for a normal /shop visit.
       */
      setActiveCategory(null);
    }

    /*
     * If Categories.jsx sent an option,
     * use it.
     */

    if (optionId) {
      setSelectedOption(optionId);
    } else {
      setSelectedOption(null);
    }

    if (searchParams.get("cart") === "open") {
      setCartOpen(true);
    }

    /*
     * Tell the rest of the shop that the URL has been processed.
     */

    setShopReady(true);
  }, [searchParams]);

  // =========================================================
  // SYNC CART ITEMS WITH AUTHORITATIVE CATALOG & HERO CONFIG
  // =========================================================

  useEffect(() => {
    if (!cartLoaded || cart.length === 0) return;

    let active = true;

    async function syncCartWithServerData() {
      const currentCart = cartRef.current;
      if (!currentCart.length) return;

      try {
        const needsCatalogSync = currentCart.some(
          (i) => i.productId || (i.variantId && !String(i.variantId).startsWith("hero-"))
        );
        const needsHeroSync = currentCart.some(
          (i) => i.heroSlideId || String(i.id || "").startsWith("hero-") || String(i.variantId || "").startsWith("hero-")
        );

        let catalogProducts = productsLoaded ? products : null;
        if (needsCatalogSync && !catalogProducts) {
          const pRes = await fetch("/api/products", { cache: "no-store" });
          if (pRes.ok) {
            const pJson = await pRes.json();
            catalogProducts = Array.isArray(pJson.products) ? pJson.products : [];
          }
        }

        let heroSlides = null;
        if (needsHeroSync) {
          const hRes = await fetch("/api/store-info/settings", { cache: "no-store" });
          if (hRes.ok) {
            const hJson = await hRes.json();
            heroSlides = Array.isArray(hJson?.data?.hero?.slides)
              ? hJson.data.hero.slides
              : [];
          }
        }

        if (!active) return;

        setCart((prev) => {
          let changed = false;
          const next = prev.map((item) => {
            if (Array.isArray(catalogProducts) && (item.productId || item.variantId)) {
              const matchedProd = catalogProducts.find(
                (p) =>
                  p.id === item.productId ||
                  (p.variants || []).some((v) => v.variantId === item.variantId || v.id === item.variantId)
              );
              if (matchedProd) {
                const matchedVar = (matchedProd.variants || []).find(
                  (v) =>
                    v.variantId === item.variantId ||
                    v.id === item.variantId ||
                    (v.volume === item.volume &&
                      String(v.packSize || "") === String(item.packSize || ""))
                );
                const nextMin = normalizeMinOrderQty(matchedProd.minOrderQty, 1);
                const nextPrice = matchedVar ? Number(matchedVar.price) : Number(item.price || 0);
                const nextStock = matchedVar ? Number(matchedVar.stock) : Number(item.stock ?? 0);
                const nextQty = Math.max(nextMin, Number(item.qty || nextMin));

                if (
                  item.minOrderQty !== nextMin ||
                  Number(item.price) !== nextPrice ||
                  Number(item.stock) !== nextStock ||
                  item.name !== matchedProd.name ||
                  item.qty !== nextQty
                ) {
                  changed = true;
                  return {
                    ...item,
                    name: matchedProd.name,
                    price: nextPrice,
                    stock: nextStock,
                    minOrderQty: nextMin,
                    qty: nextQty,
                  };
                }
              }
            }

            if (Array.isArray(heroSlides)) {
              const rawSlideId = String(
                item.heroSlideId ||
                  (String(item.id || "").startsWith("hero-")
                    ? String(item.id).slice(5)
                    : item.id || "")
              );
              const matchedSlide = heroSlides.find(
                (s) =>
                  s.id === rawSlideId ||
                  (item.adTitle &&
                    String(s.adTitle || "").trim().toLowerCase() ===
                      String(item.adTitle).trim().toLowerCase())
              );
              if (matchedSlide) {
                const slidePrice = parsePrice(matchedSlide.price);
                const slideMin = normalizeMinOrderQty(matchedSlide.minOrderQty, 1);
                const nextPrice = slidePrice !== null ? slidePrice : Number(item.price || 0);
                const nextName = matchedSlide.adTitle || item.name || item.adTitle || "Promotional Product";
                const nextQty = Math.max(slideMin, Number(item.qty || slideMin));
                if (
                  item.minOrderQty !== slideMin ||
                  Number(item.price) !== nextPrice ||
                  item.name !== nextName ||
                  item.qty !== nextQty
                ) {
                  changed = true;
                  return {
                    ...item,
                    heroSlideId: matchedSlide.id,
                    name: nextName,
                    price: nextPrice,
                    minOrderQty: slideMin,
                    qty: nextQty,
                  };
                }
              }
            }
            return item;
          });
          return changed ? next : prev;
        });
      } catch (err) {
        console.error("Failed to sync cart metadata:", err);
      }
    }

    syncCartWithServerData();

    return () => {
      active = false;
    };
  }, [cartLoaded, productsLoaded, products, cart.length]);

  // =========================================================
  // FETCH PRODUCTS
  // =========================================================

  useEffect(() => {
    if (!shopReady) return;

    let active = true;

    const fetchProducts = async () => {
      setLoadingProducts(true);

      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await res.json();
        const items = (Array.isArray(data.products) ? data.products : []).filter(
          (product) => product.isVisible !== false
        );

        if (active) {
          setProducts(items);
        }
      } catch (error) {
        console.error(
          "Error fetching products:",
          error
        );
      } finally {
        if (active) {
          setProductsLoaded(true);
          setLoadingProducts(false);
        }
      }
    };

    fetchProducts();

    return () => {
      active = false;
    };
  }, [shopReady]);

  // =========================================================
  // DEBUG
  // =========================================================

  useEffect(() => {
    console.log("StoreProvider mounted");
  }, []);

  useEffect(() => {
    console.log("CURRENT SHOP FILTER:", {
      activeCategory,
      selectedOption,
    });
  }, [activeCategory, selectedOption]);

  // =========================================================
  // FAVOURITES
  // =========================================================

  const toggleFavourite = (product) => {
    const exists = favourites.some(
      (item) => item.id === product.id
    );

    const message = exists
      ? `${product.name} removed from favourites`
      : `${product.name} added to favourites`;

    toast.success(message);

    setFavourites((prev) =>
      exists
        ? prev.filter(
            (item) => item.id !== product.id
          )
        : [...prev, product]
    );
  };

  const isFavourite = (productId) =>
    favourites.some(
      (item) => item.id === productId
    );

  // =========================================================
  // FILTER BY CATEGORY + OPTION
  // =========================================================

  const filterByCategoryAndOption = (
    categoryId,
    optionId
  ) => {
    if (!categoryId) {
      setFilteredProducts(products);
      return;
    }

    let filtered = products.filter(
      (p) => p.categories?.id === categoryId
    );

    if (optionId) {
      filtered = filtered.filter(
        (p) => p.options?.id === optionId
      );
    }

    setFilteredProducts(filtered);
  };

  // =========================================================
  // CART HANDLERS
  // =========================================================

  const getCartItemKey = (item) => item.variantId || item.id;

  const addToCart = (product, requestedQty) => {
    const productKey = getCartItemKey(product);
    const minOrderQty = normalizeMinOrderQty(product.minOrderQty, 1);
    const desiredQty =
      requestedQty !== undefined ? Number(requestedQty) : minOrderQty;
    const validDesired =
      Number.isInteger(desiredQty) && desiredQty > 0 ? desiredQty : minOrderQty;
    const adjustedForMin = validDesired < minOrderQty;
    const effectiveAddQty = Math.max(validDesired, minOrderQty);
    const existingItem = cart.find(
      (item) => getCartItemKey(item) === productKey
    );

    const itemName = product.name || product.adTitle || "Product";
    const maxStock = Number(product.stock);
    const hasFiniteStock = Number.isFinite(maxStock) && maxStock > 0;

    if (existingItem) {
      const incrementBy =
        requestedQty !== undefined ? validDesired : 1;
      const nextQty = Math.max(minOrderQty, existingItem.qty + incrementBy);

      if (hasFiniteStock && nextQty > maxStock) {
        toast.error("No more stock available.");
        return;
      }

      toast.success(`${itemName} quantity updated to ${nextQty}`);

      setCart((prev) =>
        prev.map((item) =>
          getCartItemKey(item) === productKey
            ? {
                ...item,
                name: itemName,
                price: Number(product.price ?? item.price),
                minOrderQty,
                qty: nextQty,
              }
            : item
        )
      );
      return;
    }

    if (hasFiniteStock && effectiveAddQty > maxStock) {
      toast.error(
        `Only ${maxStock} unit${maxStock === 1 ? "" : "s"} available in stock (minimum order: ${minOrderQty}).`
      );
      return;
    }

    if (adjustedForMin) {
      toast(
        `Minimum order for ${itemName} is ${minOrderQty}. Adjusted quantity to ${minOrderQty}.`
      );
    } else {
      toast.success(`${itemName} added to cart`);
    }

    setCart((prev) => [
      ...prev,
      {
        ...product,
        name: itemName,
        price: Number(product.price || 0),
        minOrderQty,
        variantId: productKey,
        qty: effectiveAddQty,
      },
    ]);
  };

  const increaseQty = (variantId) => {
    const item = cart.find(
      (i) => getCartItemKey(i) === variantId
    );

    if (!item) return;

    const maxStock = Number(item.stock);
    if (Number.isFinite(maxStock) && maxStock > 0 && item.qty >= maxStock) {
      toast.error(
        "No more stock available."
      );
      return;
    }

    toast.success(
      `${item.name || item.adTitle || "Product"} quantity increased`
    );

    setCart((prev) =>
      prev.map((i) =>
        getCartItemKey(i) === variantId
          ? {
              ...i,
              qty: i.qty + 1,
            }
          : i
      )
    );
  };

  const decreaseQty = (variantId) => {
    const item = cart.find(
      (i) => getCartItemKey(i) === variantId
    );

    if (!item) return;

    const minOrderQty = normalizeMinOrderQty(item.minOrderQty, 1);

    if (item.qty <= minOrderQty) {
      if (minOrderQty > 1) {
        toast.error(
          `Minimum order for ${item.name || item.adTitle || "this product"} is ${minOrderQty} units. Use the remove button to delete it.`
        );
        return;
      }
      // Standard 1-min item decremented to 0 removes it
      removeFromCart(variantId);
      return;
    }

    toast.success(
      `${item.name || item.adTitle || "Product"} quantity decreased`
    );

    setCart((prev) =>
      prev.map((i) =>
        getCartItemKey(i) === variantId
          ? {
              ...i,
              qty: Math.max(minOrderQty, i.qty - 1),
            }
          : i
      )
    );
  };

  const removeFromCart = (variantId) => {
    const removedItem = cart.find(
      (item) => getCartItemKey(item) === variantId
    );

    if (!removedItem) return;

    toast.success(
      `${
        removedItem.name ||
        removedItem.adTitle ||
        "Product"
      } removed from cart`
    );

    setCart((prev) =>
      prev.filter(
        (item) => getCartItemKey(item) !== variantId
      )
    );
  };

  const cartCount = cart.reduce(
    (total, item) =>
      total + item.qty,
    0
  );

  // =========================================================
  // SEARCH
  // =========================================================

  const performSearch = (query) => {
    if (!query.trim()) {
      setViewSearchResults(false);
      setSearchResults([]);
      return;
    }

    const results = filteredProducts.filter(
      (p) =>
        p.name
          .toLowerCase()
          .includes(
            query.toLowerCase()
          )
    );

    setSearchResults(results);
    setViewSearchResults(true);
    setViewFavourites(false);
  };

  // =========================================================
  // PANEL HANDLERS
  // =========================================================

  const openCart = () => {
    setCartOpen(true);

    if (isMobile && leftSideOpen) {
      setLeftSideOpen(false);
    }
  };

  const toggleCart = () =>
    cartOpen
      ? setCartOpen(false)
      : openCart();

  const openSidePanel = () => {
    setLeftSideOpen(true);

    if (isMobile && cartOpen) {
      setCartOpen(false);
    }
  };

  const toggleSidePanel = () => {
    setLeftSideOpen((prev) => {
      const newState = !prev;

      if (
        newState &&
        cartOpen &&
        isMobile
      ) {
        setCartOpen(false);
      }

      return newState;
    });
  };

  // =========================================================
  // FILTER PRODUCTS
  // =========================================================

  useEffect(() => {
    /*
     * Don't filter until products have loaded.
     */

    if (!productsLoaded) return;

    let result = [...products];

    /*
     * CATEGORY
     */

    if (activeCategory) {
      result = result.filter(
        (product) =>
          product.categories?.id ===
          activeCategory
      );
    }

    /*
     * OPTION
     */

    if (selectedOption) {
      result = result.filter(
        (product) =>
          product.options?.id ===
          selectedOption
      );
    }

    console.log(
      "FILTERED PRODUCTS:",
      result.length
    );

    setFilteredProducts(result);

  }, [
    products,
    productsLoaded,
    activeCategory,
    selectedOption,
  ]);

  // =========================================================
  // CLEAR CART
  // =========================================================

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem("cart");
  };

  // =========================================================
  // PROVIDER
  // =========================================================

  return (
    <StoreContext.Provider
      value={{
        // PRODUCTS
        products,
        filteredProducts,
        setFilteredProducts,
        filterByCategoryAndOption,

        activeCategory,
        setActiveCategory,

        selectedOption,
        setSelectedOption,

        loading,
        productsLoaded,
        loadingProducts,

        // FAVOURITES
        favourites,
        toggleFavourite,
        isFavourite,
        viewFavourites,
        setViewFavourites,

        // CART
        cart,
        setCart,
        addToCart,
        increaseQty,
        decreaseQty,
        removeFromCart,

        cartOpen,
        setCartOpen,
        toggleCart,
        openCart,
        clearCart,
        cartCount,
        cartLoaded,

        // LEFT SIDE MOBILE
        leftSideOpen,
        setLeftSideOpen,
        toggleSidePanel,
        openSidePanel,
        isMobile,

        // SEARCH
        searchResults,
        viewSearchResults,
        performSearch,
        setViewSearchResults,

        // REFS
        leftCartRef,
        topCartRef,

        // SHOP
        shopReady,
        setShopReady,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

// =========================================================
// CUSTOM HOOK
// =========================================================

export const useStore = () =>
  useContext(StoreContext);