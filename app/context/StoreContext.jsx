"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";

import { useSearchParams } from "next/navigation";

import { db } from "../../firebase/firebase";
import { collection, getDocs } from "firebase/firestore";
import toast from "react-hot-toast";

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

    /*
     * Tell the rest of the shop that the URL has been processed.
     */

    setShopReady(true);
  }, [searchParams]);

  // =========================================================
  // FETCH PRODUCTS
  // =========================================================

  useEffect(() => {
    if (!shopReady) return;

    const fetchProducts = async () => {
      setLoadingProducts(true);

      try {
        const querySnapshot = await getDocs(
          collection(db, "products")
        );

        const items = querySnapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .filter(
            (product) => product.isVisible !== false
          );

        setProducts(items);
      } catch (error) {
        console.error(
          "Error fetching products:",
          error
        );
      } finally {
        setProductsLoaded(true);
        setLoadingProducts(false);
      }
    };

    fetchProducts();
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

  const addToCart = (product) => {
    const exists = cart.some(
      (item) =>
        item.variantId === product.variantId
    );

    toast.success(
      exists
        ? `${product.name} quantity increased`
        : `${product.name} added to cart`
    );

    setCart((prev) =>
      exists
        ? prev.map((item) =>
            item.variantId === product.variantId
              ? {
                  ...item,
                  qty: item.qty + 1,
                }
              : item
          )
        : [
            ...prev,
            {
              ...product,
              qty: 1,
            },
          ]
    );
  };

  const increaseQty = (variantId) => {
    const item = cart.find(
      (i) => i.variantId === variantId
    );

    if (!item) return;

    if (item.qty >= item.stock) {
      toast.error(
        "No more stock available."
      );
      return;
    }

    toast.success(
      `${item.name} quantity increased`
    );

    setCart((prev) =>
      prev.map((i) =>
        i.variantId === variantId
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
      (i) => i.variantId === variantId
    );

    if (!item) return;

    toast.success(
      `${item.name} quantity decreased`
    );

    setCart((prev) =>
      prev
        .map((i) =>
          i.variantId === variantId
            ? {
                ...i,
                qty: i.qty - 1,
              }
            : i
        )
        .filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (variantId) => {
    const removedItem = cart.find(
      (item) =>
        item.variantId === variantId
    );

    console.log(
      "REMOVED ITEM:",
      removedItem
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
        (item) =>
          item.variantId !== variantId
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