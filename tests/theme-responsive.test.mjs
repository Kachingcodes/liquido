import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function readRepoFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

test("globals.css configures full responsive breakpoints, wavy view-transition keyframes, reduced-motion, and dark palette", () => {
  const css = readRepoFile("app/globals.css");

  for (const bp of [
    "--breakpoint-sm: 480px",
    "--breakpoint-md: 768px",
    "--breakpoint-lg: 976px",
    "--breakpoint-xl: 1280px",
    "--breakpoint-2xl: 1536px",
  ]) {
    assert.ok(css.includes(bp), `Missing responsive breakpoint: ${bp}`);
  }

  assert.ok(css.includes("::view-transition-new(root)"));
  assert.ok(css.includes("@keyframes liquido-wave-reveal"));
  assert.ok(css.includes("1050ms"));
  assert.ok(css.includes("prefers-reduced-motion: reduce"));
  assert.ok(css.includes("html.dark body"));
});

test("ThemeContext preserves localStorage 'theme', prevents mount clobbering, and supports reduced motion + wavy transition", () => {
  const ctx = readRepoFile("app/context/ThemeContext.jsx");
  const rootLayout = readRepoFile("app/layout.js");

  assert.ok(ctx.includes('const THEME_STORAGE_KEY = "theme"'));
  assert.ok(ctx.includes("document.startViewTransition"));
  assert.ok(ctx.includes("prefers-reduced-motion: reduce"));
  assert.ok(rootLayout.includes('localStorage.getItem("theme")'));

  // Verify initial mount effect only syncs DOM class and never calls localStorage.setItem("theme", ...)
  const useEffectMatch = ctx.match(/useEffect\(\(\) => \{\s*syncDomClassFromTheme\(theme\);\s*\}, \[theme\]\);/);
  assert.ok(useEffectMatch, "Mount effect should only sync DOM class without writing localStorage");
});

test("Layout & responsive guards prevent sidebar overlap, drawer hit interception, and low active contrast", () => {
  const storeLayout = readRepoFile("app/liquidostores/layout.jsx");
  const topSide = readRepoFile("app/liquidostores/components/TopSide.jsx");
  const adminLayout = readRepoFile("app/admin/layout.jsx");

  assert.ok(storeLayout.includes("md:ml-64"));
  assert.ok(!storeLayout.includes("md:ml-48"));
  assert.ok(topSide.includes("pointer-events-none"));
  assert.ok(topSide.includes("dark:bg-[#1C4672] dark:text-white"));
  assert.ok(adminLayout.includes("min-w-0 md:ml-64"));
  assert.ok(adminLayout.includes("min-h-dvh"));
});

test("Storefront Categories and dark hex text overrides maintain readable white/light text in dark mode", () => {
  const categories = readRepoFile("app/components/Categories.jsx");
  const chooseUs = readRepoFile("app/components/ChooseUs.jsx");
  const bulk = readRepoFile("app/components/Bulk.jsx");
  const topSide = readRepoFile("app/liquidostores/components/TopSide.jsx");
  const css = readRepoFile("app/globals.css");

  assert.ok(categories.includes("dark:bg-[#0B1220]"));
  assert.ok(categories.includes("dark:text-white"));
  assert.ok(categories.includes("dark:from-[#111C2E]"));
  assert.ok(chooseUs.includes("dark:text-white"));
  assert.ok(bulk.includes("dark:text-white"));
  assert.ok(topSide.includes("dark:border-slate-500 text-black dark:text-white"));

  for (const selector of [
    ".text-\\[\\#0a1d37\\]",
    ".text-\\[\\#0A1D37\\]",
    ".text-\\[\\#04182e\\]",
    ".text-\\[\\#0F172A\\]",
    ".before\\:text-\\[\\#04182e\\]::before",
    ".bg-\\[\\#F5F9FD\\]",
    ".bg-\\[\\#F5F9FF\\]",
    '.text-\\[\\#1C4672\\]:not([class*="dark:text-"])',
  ]) {
    assert.ok(css.includes(selector), `Missing dark-mode override selector: ${selector}`);
  }
});

test("Redesigned Bulk, Trusted, and Testimonials sections keep B2B structure, branding, and controls", () => {
  const bulk = readRepoFile("app/components/Bulk.jsx");
  const trusted = readRepoFile("app/components/Trusted.jsx");
  const testimonials = readRepoFile("app/components/Testimonials.jsx");

  // Bulk Orders two-column feature + CTA
  assert.ok(bulk.includes("lg:grid-cols-12"));
  assert.ok(bulk.includes("Request a Bulk Order"));
  assert.ok(bulk.includes("BulkBookingModal"));
  assert.ok(bulk.includes("bg-[#F4F8FC]"));

  // Trusted By horizontal scrolling brand showcase
  assert.ok(trusted.includes("Trusted by Businesses Across Nigeria"));
  assert.ok(trusted.includes("/api/adverts/trusted"));
  assert.ok(trusted.includes("object-contain"));
  assert.ok(trusted.includes("bg-[#1C4672]"));
  assert.ok(trusted.includes("trusted-marquee-track"));

  // Testimonials 3-card grid + carousel + fields
  assert.ok(testimonials.includes("What Our Customers Are Saying"));
  assert.ok(testimonials.includes("md:grid-cols-3"));
  assert.ok(testimonials.includes("test.company"));
  assert.ok(testimonials.includes("Previous testimonials"));
  assert.ok(testimonials.includes("Next testimonials"));
});

test("Features keep icons dark-colored and Store empty state shows centered No Products Found design", () => {
  const features = readRepoFile("app/components/Features.jsx");
  const mainPage = readRepoFile("app/liquidostores/MainPage.jsx");
  const css = readRepoFile("app/globals.css");

  assert.ok(features.includes('color="#0A1D37"'));
  assert.ok(features.includes("dark:text-[#0A1D37]"));
  assert.ok(mainPage.includes("col-span-full"));
  assert.ok(mainPage.includes("No Products Found"));
  assert.ok(css.includes("@keyframes trusted-marquee"));
});

test("Redesigned admin Products page includes overview metrics, filters, 10-per-page pagination, and all 6 product actions", () => {
  const productsPage = readRepoFile("app/admin/products/page.js");
  const filterBar = readRepoFile("app/admin/products/FilterBar.jsx");
  const actionMenu = readRepoFile("app/admin/products/ProductActionMenu.jsx");
  const productForm = readRepoFile("app/admin/products/ProductForm.jsx");
  const productTable = readRepoFile("app/admin/products/ProductTable.jsx");

  for (const label of [
    "Total Products",
    "Visible Products",
    "Total Variants",
    "Add Product",
    "PAGE_SIZE = 10",
    "Product pagination",
    "Prev",
    "Next",
  ]) {
    assert.ok(productsPage.includes(label), `Missing overview/header/pagination element: ${label}`);
  }
  assert.ok(!productTable.includes("Product Inventory"), "Top Product Inventory header section should be removed");
  assert.ok(productsPage.includes("handleManageVariants"));
  assert.ok(productsPage.includes("handleDuplicateProduct"));

  for (const filterLabel of ["All Categories", "All Status", "All Variants", "Reset"]) {
    assert.ok(filterBar.includes(filterLabel), `Missing filter control: ${filterLabel}`);
  }

  for (const actionLabel of [
    "View Product",
    "Edit Product",
    "Manage Variants",
    "Duplicate Product",
    "Hide Product",
    "Show Product",
    "Delete Product",
  ]) {
    assert.ok(actionMenu.includes(actionLabel), `Missing action item: ${actionLabel}`);
  }

  assert.ok(productForm.includes('mode === "duplicate"'));
  assert.ok(productForm.includes('initialSection === "variants"'));
});

test("Storefront ProductImage renders uniform #015385 Liquido branded framing for all storefront product cards", () => {
  const productImage = readRepoFile("app/liquidostores/components/ProductImage.jsx");
  const mainPage = readRepoFile("app/liquidostores/MainPage.jsx");
  const cart = readRepoFile("app/liquidostores/Cart.jsx");
  const checkout = readRepoFile("app/checkout/CheckoutPage.jsx");

  assert.ok(productImage.includes('const LIQUIDO_CARD_BG = "#015385"'));
  assert.ok(productImage.includes("COMPOSITE_SIZE = 600"));
  assert.ok(productImage.includes("normalizeToUniformCard"));
  assert.ok(productImage.includes("detectSubjectBounds"));
  assert.ok(productImage.includes('"/logo.png"'));
  assert.ok(productImage.includes("brandedFrame"));

  assert.ok(mainPage.includes("brandedFrame"));
  assert.ok(mainPage.includes("bg-[#015385]"));
  assert.ok(cart.includes("brandedFrame"));
  assert.ok(checkout.includes("brandedFrame"));
});

test("Redesigned Orders page includes summary cards, 6 status tabs, date/payment filters, action menu, and details drawer", () => {
  const ordersPage = readRepoFile("app/admin/orders/page.js");
  const drawer = readRepoFile("app/admin/orders/OrderDetailsDrawer.jsx");
  const actionMenu = readRepoFile("app/admin/orders/OrderActionMenu.jsx");
  const orderPatchRoute = readRepoFile("app/api/admin/orders/[id]/route.js");

  for (const label of [
    "Store Management",
    "Total Orders",
    "Paid Orders",
    "Unpaid Orders",
    "Revenue",
    "All Orders",
    "Processing",
    "Completed",
    "Cancelled",
    "Last 7 Days",
    "Highest Total",
    "Order ID",
    "Payment Status",
  ]) {
    assert.ok(ordersPage.includes(label), `Missing Orders UI element: ${label}`);
  }

  for (const drawerSection of [
    "Customer Information",
    "Order Status",
    "Delivery &amp; Payment Details",
    "Purchased Products",
    "Order Total",
  ]) {
    assert.ok(drawer.includes(drawerSection), `Missing OrderDetailsDrawer section: ${drawerSection}`);
  }

  assert.ok(actionMenu.includes("View Order Details"));
  assert.ok(actionMenu.includes("Delete Order"));
  assert.ok(orderPatchRoute.includes("ALLOWED_ORDER_STATUSES"));
});

test("ProductForm removes Product Information header, slide-out drawers lock background scroll, and liquid scrollbar styles/effects are wired", () => {
  const productForm = readRepoFile("app/admin/products/ProductForm.jsx");
  const productDetails = readRepoFile("app/admin/products/ProductDetails.jsx");
  const orderDrawer = readRepoFile("app/admin/orders/OrderDetailsDrawer.jsx");
  const cart = readRepoFile("app/liquidostores/Cart.jsx");
  const categories = readRepoFile("app/admin/configuration/Categories.jsx");
  const deliveryFees = readRepoFile("app/admin/configuration/DeliveryFees.jsx");
  const faqs = readRepoFile("app/admin/configuration/FAQs.jsx");
  const testimonialsAdmin = readRepoFile("app/admin/testimonials/page.js");
  const reviewsDrawer = readRepoFile("app/liquidostores/components/Reviews.jsx");
  const adminLayout = readRepoFile("app/admin/layout.jsx");
  const topSide = readRepoFile("app/liquidostores/components/TopSide.jsx");
  const scrollLockHook = readRepoFile("app/hooks/useBodyScrollLock.js");
  const scrollEffects = readRepoFile("app/components/LiquidScrollbarEffects.jsx");
  const rootLayout = readRepoFile("app/layout.js");
  const css = readRepoFile("app/globals.css");

  assert.ok(!productForm.includes("Product Information"));
  assert.ok(!productForm.includes("Basic details about the product."));

  assert.ok(scrollLockHook.includes("lockBackgroundScroll"));
  assert.ok(scrollLockHook.includes("unlockBackgroundScroll"));
  assert.ok(scrollLockHook.includes("useBodyScrollLock"));
  assert.ok(scrollLockHook.includes("BackgroundScrollLock"));
  assert.ok(scrollLockHook.includes("const docEl = document.documentElement"));
  assert.ok(scrollLockHook.includes("docEl.style.overflow"));
  assert.ok(scrollLockHook.includes("body.style.overflow"));

  for (const fileText of [
    productForm,
    productDetails,
    orderDrawer,
    cart,
    categories,
    deliveryFees,
    faqs,
    testimonialsAdmin,
    reviewsDrawer,
    adminLayout,
    topSide,
  ]) {
    assert.ok(fileText.includes("useBodyScrollLock"), "Drawer missing scroll lock hook import");
  }

  for (const rule of [
    "::-webkit-scrollbar",
    "::-webkit-scrollbar-track",
    "::-webkit-scrollbar-thumb",
    "::-webkit-scrollbar-thumb:hover",
    "--liquido-scroll-bubbles",
    "--liquido-scroll-thumb-bg",
    "html.dark",
    "@keyframes liquido-stream-ripple",
    "@keyframes liquido-bubble-rise",
  ]) {
    assert.ok(css.includes(rule), `Missing liquid scrollbar CSS rule: ${rule}`);
  }

  assert.ok(scrollEffects.includes("pointer-events-none"));
  assert.ok(scrollEffects.includes("prefers-reduced-motion: reduce"));
  assert.ok(scrollEffects.includes("liquido-scroll-ripple"));
  assert.ok(scrollEffects.includes("liquido-scroll-bubble"));
  assert.ok(rootLayout.includes("<LiquidScrollbarEffects />"));
});
