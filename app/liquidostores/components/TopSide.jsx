"use client";

import React, { useState, useEffect } from "react";
import { Search, ArrowLeftIcon, X, ArrowRight, ShoppingCart, Menu,
  Droplets, Sparkles, CookingPot, User, Gem, Car } from "lucide-react";
import DeskAdvert from "../../shop/DeskAdvert";
import PhoneAdvert from "../../shop/PhoneAdvert";
import LeftSide from "./LeftSide";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { collection, onSnapshot, getDocs } from "firebase/firestore";
import { db } from "@/firebase/firebase";
import { useStore } from "@/app/context/StoreContext";

const TopSide = () => {
    const router = useRouter();
    const searchParams = useSearchParams();

    const {
        activeCategory,
        setActiveCategory,
        selectedOption,
        setSelectedOption,
        toggleCart,
        cart,
        leftSideOpen,
        setLeftSideOpen,
        performSearch,
        filteredProducts,
        topCartRef,
        setShopReady,
    } = useStore();

    const [drops, setDrops] = useState([]);
    const [categories, setCategories] = useState([]);
    const [query, setQuery] = useState("");
    const [categoriesLoaded, setCategoriesLoaded] = useState(false);
    const [mounted, setMounted] = useState(false);

    /*
    =========================================================
    SEARCH SUGGESTIONS
    =========================================================
    */

    const suggestions = query
        ? filteredProducts.filter((p) =>
              p.name.toLowerCase().includes(query.toLowerCase())
          )
        : [];

    /*
    =========================================================
    CATEGORY ICONS
    =========================================================
    */

    const categoryIcons = {
        "Water & Drinks": Droplets,
        "Personal Care": User,
        "Cooking & Edible Liquids": CookingPot,
        "Hygiene & Cleaning": Sparkles,
        "Luxury & Lifestyle": Gem,
        "Automobile": Car,
    };

    /*
    =========================================================
    OPTION TOGGLE
    =========================================================
    */

    const toggleOption = (optionId) => {
        setSelectedOption((prev) =>
            prev === optionId ? null : optionId
        );
    };

    /*
    =========================================================
    CATEGORY TOGGLE
    =========================================================
    */

    const toggleCategory = (category) => {
        setActiveCategory(category.id);

        if (category.options?.length > 0) {
            setSelectedOption(category.options[0].id);
        } else {
            setSelectedOption(null);
        }
    };

    /*
    =========================================================
    ACTIVE CATEGORY
    =========================================================
    */

    const activeCat = categories.find(
        (category) => category.id === activeCategory
    );

    const options = activeCat?.options || [];

    /*
    =========================================================
    FETCH CATEGORIES + OPTIONS
    =========================================================
    */

    useEffect(() => {
        const unsubscribe = onSnapshot(
            collection(db, "categories"),
            async (snapshot) => {
                try {
                    const data = await Promise.all(
                        snapshot.docs.map(async (categoryDoc) => {
                            const optionSnapshot = await getDocs(
                                collection(
                                    db,
                                    "categories",
                                    categoryDoc.id,
                                    "options"
                                )
                            );

                            return {
                                id: categoryDoc.id,
                                ...categoryDoc.data(),

                                options: optionSnapshot.docs
                                    .map((optionDoc) => ({
                                        id: optionDoc.id,
                                        ...optionDoc.data(),
                                    }))
                                    .filter(
                                        (option) =>
                                            option.active !== false
                                    )
                                    .sort((a, b) =>
                                        a.name.localeCompare(b.name)
                                    ),
                            };
                        })
                    );

                    setCategories(
                        data
                            .filter(
                                (category) =>
                                    category.active !== false
                            )
                            .sort((a, b) =>
                                a.name.localeCompare(b.name)
                            )
                    );

                    setCategoriesLoaded(true);
                } catch (error) {
                    console.error(
                        "Error loading categories:",
                        error
                    );

                    setCategoriesLoaded(true);
                }
            }
        );

        return () => unsubscribe();
    }, []);

    /*
    =========================================================
    INITIALIZE SHOP FILTERS
    =========================================================

    IMPORTANT:

    If Categories.jsx sent us:

    /shop?categoryId=xxx&optionId=yyy

    we use those values FIRST.

    Otherwise, we fall back to the normal first category /
    first option behavior.
    =========================================================
    */

    useEffect(() => {
        if (!categoriesLoaded || categories.length === 0) {
            return;
        }

        const urlCategoryId = searchParams.get("categoryId");
        const urlOptionId = searchParams.get("optionId");

        /*
        -----------------------------------------------------
        CASE 1:
        Categories.jsx sent a category through the URL
        -----------------------------------------------------
        */

        if (urlCategoryId) {
            const urlCategory = categories.find(
                (category) => category.id === urlCategoryId
            );

            if (urlCategory) {
                setActiveCategory(urlCategory.id);

                /*
                If an option was also supplied, make sure
                that option actually belongs to this category.
                */

                if (urlOptionId) {
                    const urlOption = urlCategory.options?.find(
                        (option) => option.id === urlOptionId
                    );

                    if (urlOption) {
                        setSelectedOption(urlOption.id);
                    } else {
                        /*
                        The URL contained an invalid option for
                        this category.
                        */

                        setSelectedOption(null);
                    }
                } else {
                    setSelectedOption(null);
                }

                setShopReady(true);

                return;
            }
        }

        /*
        -----------------------------------------------------
        CASE 2:
        No URL filter.

        Keep your existing behavior:
        first category + first option.
        -----------------------------------------------------
        */

        const firstCategory = categories[0];

        if (!activeCategory) {
            setActiveCategory(firstCategory.id);

            if (firstCategory.options?.length > 0) {
                setSelectedOption(
                    firstCategory.options[0].id
                );
            } else {
                setSelectedOption(null);
            }
        }

        setShopReady(true);
    }, [
        categoriesLoaded,
        categories,
        searchParams,
        activeCategory,
        setActiveCategory,
        setSelectedOption,
        setShopReady,
    ]);

    /*
    =========================================================
    BACK TO INTRO
    =========================================================
    */

    const handleBackIntro = () => {
        const newDrop = {
            id: Date.now(),
        };

        setDrops((prev) => [...prev, newDrop]);

        setTimeout(() => {
            setDrops((prev) =>
                prev.filter(
                    (drop) => drop.id !== newDrop.id
                )
            );
        }, 3000);

        setTimeout(() => {
            router.push("/shop");
        }, 600);
    };

    /*
    =========================================================
    MOUNTED
    =========================================================
    */

    useEffect(() => {
        setMounted(true);
    }, []);

    /*
    =========================================================
    RENDER
    =========================================================
    */

    return (
        <div className="w-full flex flex-col items-center p-3 md:px-5 md:py-6 space-y-6 bg-white overflow-x-hidden">

            {/* =================================================
                DESKTOP TOP
            ================================================= */}

            <div className="hidden md:flex items-start w-full gap-6">

                {/* LEFT — ADVERT */}

                <div className="flex-1 min-w-0">
                    <DeskAdvert />
                </div>

                {/* RIGHT — BACK + SEARCH */}

                <div className="w-[280px] lg:w-[320px] flex flex-col items-stretch gap-4">

                    {/* Back Button */}

                    <div className="flex justify-end">
                        <button
                            onClick={handleBackIntro}
                            className="
                                bg-[#1C4672]
                                px-4
                                py-2
                                flex
                                items-center
                                gap-2
                                text-white
                                text-sm
                                rounded-lg
                                shadow-md
                                shadow-black/40
                                hover:bg-[#4C86C4]
                                transition
                            "
                        >
                            Back
                            <ArrowLeftIcon size={18} />
                        </button>
                    </div>

                    {/* Search */}

                    <div className="flex items-center w-full rounded-lg bg-white shadow-md px-3 py-3">

                        <Search
                            size={18}
                            className="text-gray-500 mr-2 flex-shrink-0"
                        />

                        <input
                            value={query}
                            onChange={(e) => {
                                const value = e.target.value;

                                setQuery(value);
                                performSearch(value);
                            }}
                            className="
                                w-full
                                bg-transparent
                                border-none
                                outline-none
                                focus:ring-0
                                text-sm
                                text-black
                            "
                            placeholder="Search liquids..."
                        />

                    </div>
                </div>
            </div>

            {/* =================================================
                MOBILE TOP
            ================================================= */}

            <div className="w-full flex flex-col md:hidden items-center justify-center gap-4 overflow-y-hidden">

                <div className="w-full items-center justify-evenly gap-2 flex">

                    {/* Menu */}

                    <button
                        onClick={() =>
                            setLeftSideOpen(
                                (prev) => !prev
                            )
                        }
                        className="z-50 p-2 mt-2 rounded-full text-black"
                    >
                        <Menu
                            size={24}
                            className="cursor-pointer"
                        />
                    </button>

                    {/* Mobile Side Menu */}

                    <div
                        className={`
                            fixed
                            top-0
                            left-0
                            h-screen
                            bg-[#1C4672]
                            z-50
                            overflow-y-auto
                            no-scrollbar
                            transform
                            transition-transform
                            duration-300
                            ease-in-out
                            ${
                                leftSideOpen
                                    ? "translate-x-0 w-[60%]"
                                    : "-translate-x-full"
                            }
                            md:translate-x-0
                            md:w-[16%]
                        `}
                    >

                        {/* Close */}

                        <div className="flex justify-end px-4 py-3 md:hidden">

                            <button
                                onClick={() =>
                                    setLeftSideOpen(false)
                                }
                                className="text-white cursor-pointer z-50"
                            >
                                <X size={24} />
                            </button>

                        </div>

                        <LeftSide />

                    </div>

                    {/* Overlay */}

                    {leftSideOpen && (
                        <div
                            onClick={() =>
                                setLeftSideOpen(false)
                            }
                            className="
                                fixed
                                inset-0
                                bg-black/50
                                backdrop-blur-xs
                                z-[40]
                                transition-opacity
                                duration-300
                            "
                        />
                    )}

                    <PhoneAdvert />

                </div>

                {/* Search + Cart + Back */}

                <div className="flex items-center justify-center gap-4 w-full">

                    {/* Search */}

                    <div className="flex items-center w-full rounded-lg bg-gray-200 px-2 py-2">

                        <Search
                            size={18}
                            className="text-black mr-2"
                        />

                        <input
                            value={query}
                            onChange={(e) => {
                                const value = e.target.value;

                                setQuery(value);
                                performSearch(value);
                            }}
                            className="
                                w-full
                                bg-transparent
                                border-none
                                outline-none
                                focus:ring-0
                                text-sm
                                text-black
                            "
                            placeholder="Search liquids..."
                        />

                    </div>

                    {/* Cart */}

                    <div
                        ref={topCartRef}
                        onClick={toggleCart}
                        className="relative rounded-lg border px-2 py-2"
                    >

                        <ShoppingCart size={18} />

                        {mounted && cart.length > 0 && (
                            <span className="
                                absolute
                                -top-2
                                -right-2
                                bg-red-500
                                text-white
                                text-xs
                                px-2
                                py-0.5
                                rounded-full
                            ">
                                {cart.length}
                            </span>
                        )}

                    </div>

                    {/* Back */}

                    <button
                        onClick={handleBackIntro}
                        className="rounded-lg border px-2 py-2"
                    >
                        <ArrowLeftIcon size={18} />
                    </button>

                </div>
            </div>

            {/* =================================================
                CATEGORY BUTTONS
            ================================================= */}

            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 w-full">

                {categories.map((cat) => {

                    const Icon = categoryIcons[cat.name];

                    return (
                        <button
                            key={cat.id}
                            onClick={() =>
                                toggleCategory(cat)
                            }
                            className={`
                                flex
                                flex-col
                                items-center
                                justify-center
                                px-3
                                py-4
                                rounded-lg
                                transition

                                ${
                                    activeCategory === cat.id
                                        ? "bg-[#8FC0F4] text-white"
                                        : "text-[#1C4672] hover:bg-[#8FC0F4] hover:text-white border border-[#807d7d83]"
                                }
                            `}
                        >

                            <div
                                className={`
                                    mb-2
                                    ${
                                        activeCategory === cat.id
                                            ? "text-[#1C4672]"
                                            : "text-[#1C4672]"
                                    }
                                `}
                            >
                                {Icon && (
                                    <Icon size={24} />
                                )}
                            </div>

                            <span
                                className={`
                                    text-xs
                                    text-center
                                    ${
                                        activeCategory === cat.id
                                            ? "text-[#1C4672]"
                                            : ""
                                    }
                                `}
                            >
                                {cat.name}
                            </span>

                        </button>
                    );
                })}

            </div>

            {/* =================================================
                OPTIONS
            ================================================= */}

            <div className="w-full relative md:h-10 h-14">

                <motion.div
                    initial={{
                        opacity: 0,
                        y: 8,
                    }}
                    animate={{
                        opacity: 1,
                        y: 0,
                    }}
                    transition={{
                        duration: 0.18,
                    }}
                    className="absolute inset-0 flex flex-col pointer-events-auto"
                >

                    {/* Options */}

                    <div className="flex gap-2 w-full overflow-x-auto no-scrollbar">

                        {options.map((option) => (

                            <div
                                key={option.id}
                                onClick={() =>
                                    toggleOption(option.id)
                                }
                                className={`
                                    flex-shrink-0
                                    min-w-max
                                    px-4
                                    py-2
                                    rounded-md
                                    text-sm
                                    cursor-pointer
                                    transition

                                    ${
                                        selectedOption === option.id
                                            ? "bg-[#76abe3] text-white"
                                            : "border border-black text-black hover:bg-[#67a1e3]"
                                    }
                                `}
                            >
                                {option.name}
                            </div>

                        ))}

                    </div>

                    {/* Scroll indicator */}

                    {options.length > 1 && (
                        <div className="flex justify-end w-full mt-1">

                            <span className="
                                md:hidden
                                flex
                                items-center
                                gap-1
                                text-gray-700
                                text-xs
                                md:text-sm
                            ">
                                Scroll For More
                                <ArrowRight size={16} />
                            </span>

                        </div>
                    )}

                </motion.div>

            </div>

        </div>
    );
};

export default TopSide;