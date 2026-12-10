"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Package,
  Eye,
  Layers,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Quicksand } from "next/font/google";
import toast, { Toaster } from "react-hot-toast";
import { getLowStockAlerts } from "@/lib/notifications";
import FilterBar from "./FilterBar";
import ProductDetails from "./ProductDetails";
import ProductForm from "./ProductForm";
import DeleteModal from "./DeleteModal";
import ProductTable from "./ProductTable";
import ProductMobileCard from "./ProductMobileCard";
import NotificationBell from "../components/NotificationBell";
import { RequirePagePermission } from "../components/AccessGuard";
import { useAdminAuth } from "../context/AdminAuthContext";

const quick = Quicksand({
  subsets: ["latin"],
  weight: ["700"],
});

const PAGE_SIZE = 10;

const DEFAULT_FILTERS = {
  searchTerm: "",
  categoryId: "all",
  displayStatus: "all",
  variantFilter: "all",
};

function ProductsContent() {
  const { can } = useAdminAuth();
  const canCreate = can("products", "create");
  const canEdit = can("products", "edit");
  const canDelete = can("products", "delete");
  const canManageVisibility = can("products", "manage");

  const [products, setProducts] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState("add");
  const [initialFormSection, setInitialFormSection] = useState(null);
  const [deleteProduct, setDeleteProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
      ]);
      if (!prodRes.ok) {
        throw new Error("Failed to fetch products");
      }

      const payload = await prodRes.json();
      const data = Array.isArray(payload.products) ? payload.products : [];
      setProducts(data);

      if (catRes.ok) {
        const catPayload = await catRes.json();
        setCategoriesList(
          Array.isArray(catPayload.categories) ? catPayload.categories : []
        );
      }
    } catch (err) {
      console.error(err);
      toast.error("Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const lowStockAlerts = useMemo(
    () => getLowStockAlerts(products),
    [products]
  );

  // Dynamic summary statistics
  const inventoryStats = useMemo(() => {
    const totalProducts = products.length;
    const visibleProducts = products.filter((p) => p.isVisible !== false).length;
    const hiddenProducts = totalProducts - visibleProducts;
    const totalVariants = products.reduce(
      (sum, p) => sum + (Array.isArray(p.variants) ? p.variants.length : 0),
      0
    );

    return {
      totalProducts,
      visibleProducts,
      hiddenProducts,
      totalVariants,
    };
  }, [products]);

  // Category filter options derived from live product data
  const categoryOptions = useMemo(() => {
    const map = new Map();
    for (const product of products) {
      const catObj = product.categories;
      const id =
        typeof catObj === "object"
          ? catObj?.id
          : product.categoryId || catObj;
      const name = typeof catObj === "object" ? catObj?.name : catObj;
      if (id && name && !map.has(id)) {
        map.set(id, name);
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  // Multi-criteria client filter
  const filteredProducts = useMemo(() => {
    const search = filters.searchTerm.trim().toLowerCase();

    return products.filter((product) => {
      const catId =
        typeof product.categories === "object"
          ? product.categories?.id
          : product.categoryId || product.categories || "";
      const catName =
        typeof product.categories === "object"
          ? product.categories?.name || ""
          : String(product.categories || "");
      const optionName =
        typeof product.options === "object"
          ? product.options?.name || ""
          : String(product.options || "");
      const variantCount = Array.isArray(product.variants)
        ? product.variants.length
        : 0;
      const isVisible = product.isVisible !== false;

      if (search) {
        const matchesName = (product.name || "").toLowerCase().includes(search);
        const matchesCat = catName.toLowerCase().includes(search);
        const matchesOpt = optionName.toLowerCase().includes(search);
        if (!matchesName && !matchesCat && !matchesOpt) return false;
      }

      if (filters.categoryId !== "all" && catId !== filters.categoryId) {
        return false;
      }

      if (filters.displayStatus === "visible" && !isVisible) return false;
      if (filters.displayStatus === "hidden" && isVisible) return false;

      if (filters.variantFilter === "single" && variantCount !== 1) return false;
      if (filters.variantFilter === "multiple" && variantCount < 2) return false;
      if (filters.variantFilter === "none" && variantCount !== 0) return false;

      return true;
    });
  }, [products, filters]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PAGE_SIZE)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const startItem =
    filteredProducts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(safePage * PAGE_SIZE, filteredProducts.length);

  const handleFilterChange = (nextFilters) => {
    setFilters(nextFilters);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setCurrentPage(1);
  };

  // Actions
  const handleAddProduct = () => {
    setSelectedProduct(null);
    setInitialFormSection(null);
    setFormMode("add");
    setShowForm(true);
  };

  const handleEditProduct = (product) => {
    setSelectedProduct(product);
    setInitialFormSection(null);
    setFormMode("edit");
    setShowForm(true);
  };

  const handleManageVariants = (product) => {
    setSelectedProduct(product);
    setInitialFormSection("variants");
    setFormMode("edit");
    setShowForm(true);
  };

  const handleDuplicateProduct = (product) => {
    setSelectedProduct(product);
    setInitialFormSection(null);
    setFormMode("duplicate");
    setShowForm(true);
  };

  const handleViewProduct = (product) => {
    setSelectedProduct(product);
    setShowDetails(true);
  };

  const handleDeleteProduct = async () => {
    if (!deleteProduct) return;

    try {
      setDeletingProduct(true);
      const res = await fetch(`/api/admin/products/${deleteProduct.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Failed to delete product.");
      }

      toast.success(`"${deleteProduct.name}" deleted.`);
      setDeleteProduct(null);
      await fetchProducts();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to delete product.");
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleVisibilityChange = async (id, visible) => {
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: visible }),
      });

      if (!res.ok) {
        throw new Error("Failed to update product visibility");
      }

      setProducts((prev) =>
        prev.map((product) =>
          product.id === id ? { ...product, isVisible: visible } : product
        )
      );

      toast.success(
        visible ? "Product is now visible." : "Product hidden from website."
      );
    } catch (err) {
      console.error(err);
      toast.error("Failed to update visibility.");
    }
  };

  return (
    <div className="bg-slate-50/70 dark:bg-[#0B1220] min-h-screen transition-colors">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
        <Toaster position="top-right" reverseOrder={false} />

        {/* Refined Page Header */}
        <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <h1
                className={`${quick.className} text-2xl md:text-3xl font-bold text-[#1C4672] dark:text-white tracking-tight`}
              >
                Products
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm md:text-base">
                Add, view, and manage all products, variants, and storefront visibility.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <NotificationBell
                alerts={lowStockAlerts}
                title="Low Stock Alerts"
                emptyText="All products have healthy stock (more than 2 units remaining)."
                onAlertClick={(alert) => {
                  if (alert?.product) {
                    if (canEdit) handleEditProduct(alert.product);
                    else handleViewProduct(alert.product);
                  }
                }}
                buttonClassName="
                  relative h-11 w-11 shrink-0 rounded-xl
                  border border-slate-200 dark:border-[#243958]
                  bg-white dark:bg-[#18263E] text-slate-600 dark:text-slate-200
                  flex items-center justify-center
                  hover:bg-[#F5F9FD] dark:hover:bg-[#1E304A]
                  hover:text-[#1C4672] hover:border-[#8FC0F4]/40
                  transition cursor-pointer
                "
              />

              {canCreate && (
                <button
                  type="button"
                  onClick={handleAddProduct}
                  className="
                    h-11 px-5 rounded-xl bg-[#1C4672] hover:bg-[#16395d]
                    text-white text-sm font-semibold
                    inline-flex items-center justify-center gap-2
                    shadow-sm hover:shadow-md transition cursor-pointer whitespace-nowrap
                  "
                >
                  <Plus size={18} />
                  <span>Add Product</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Inventory Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
          <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                Total Products
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1C4672] dark:text-white">
                {loading ? "—" : inventoryStats.totalProducts}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {categoryOptions.length}{" "}
                {categoryOptions.length === 1 ? "category" : "categories"} active
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#F0F6FC] dark:bg-[#18263E] border border-[#1C4672]/10 dark:border-[#243958] flex items-center justify-center text-[#1C4672] dark:text-[#8FC0F4] shrink-0">
              <Package size={21} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                Visible Products
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1C4672] dark:text-white">
                {loading ? "—" : inventoryStats.visibleProducts}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {loading
                  ? "Loading visibility..."
                  : `${inventoryStats.hiddenProducts} hidden from storefront`}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#F0F6FC] dark:bg-[#18263E] border border-[#1C4672]/10 dark:border-[#243958] flex items-center justify-center text-[#1C4672] dark:text-[#8FC0F4] shrink-0">
              <Eye size={21} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                Total Variants
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1C4672] dark:text-white">
                {loading ? "—" : inventoryStats.totalVariants}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {lowStockAlerts.length > 0
                  ? `${lowStockAlerts.length} low-stock alert${lowStockAlerts.length === 1 ? "" : "s"}`
                  : "All variant stock levels healthy"}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#F0F6FC] dark:bg-[#18263E] border border-[#1C4672]/10 dark:border-[#243958] flex items-center justify-center text-[#1C4672] dark:text-[#8FC0F4] shrink-0">
              <Layers size={21} />
            </div>
          </div>
        </div>

        {/* Search & Filters Toolbar */}
        <FilterBar
          filters={filters}
          categoryOptions={categoryOptions}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {/* Mobile Card View */}
        <ProductMobileCard
          loading={loading}
          products={paginatedProducts}
          onView={handleViewProduct}
          onEdit={canEdit ? handleEditProduct : undefined}
          onManageVariants={canEdit ? handleManageVariants : undefined}
          onDuplicate={canCreate ? handleDuplicateProduct : undefined}
          onDelete={canDelete ? setDeleteProduct : undefined}
          onVisibilityChange={canManageVisibility ? handleVisibilityChange : undefined}
        />

        {/* Desktop Table View */}
        <ProductTable
          loading={loading}
          products={paginatedProducts}
          onView={handleViewProduct}
          onEdit={canEdit ? handleEditProduct : undefined}
          onManageVariants={canEdit ? handleManageVariants : undefined}
          onDuplicate={canCreate ? handleDuplicateProduct : undefined}
          onDelete={canDelete ? setDeleteProduct : undefined}
          onVisibilityChange={canManageVisibility ? handleVisibilityChange : undefined}
        />

        {/* Pagination Bar */}
        {!loading && filteredProducts.length > 0 && (
          <nav
            aria-label="Product pagination"
            className="mt-5 bg-white dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#1E304A] rounded-2xl shadow-sm px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 transition-colors"
          >
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Showing{" "}
              <span className="font-semibold text-slate-800 dark:text-white">
                {startItem}–{endItem}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800 dark:text-white">
                {filteredProducts.length}
              </span>{" "}
              {filteredProducts.length === 1 ? "product" : "products"}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                disabled={safePage <= 1}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#18263E] text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#1E304A] hover:text-[#1C4672] transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                  .filter(
                    (pageNum) =>
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      Math.abs(pageNum - safePage) <= 1
                  )
                  .reduce((acc, pageNum, idx, arr) => {
                    if (idx > 0 && pageNum - arr[idx - 1] > 1) {
                      acc.push(`ellipsis-${pageNum}`);
                    }
                    acc.push(pageNum);
                    return acc;
                  }, [])
                  .map((entry) =>
                    typeof entry === "string" ? (
                      <span
                        key={entry}
                        className="px-2 text-xs text-slate-400"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={entry}
                        type="button"
                        onClick={() => setCurrentPage(entry)}
                        aria-current={entry === safePage ? "page" : undefined}
                        className={`min-w-[36px] h-9 px-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                          entry === safePage
                            ? "bg-[#1C4672] text-white shadow-xs"
                            : "border border-slate-200/80 dark:border-[#243958] bg-white dark:bg-[#18263E] text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E304A]"
                        }`}
                      >
                        {entry}
                      </button>
                    )
                  )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage(Math.min(totalPages, safePage + 1))
                }
                disabled={safePage >= totalPages}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#18263E] text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#1E304A] hover:text-[#1C4672] transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* Modals & Drawers */}
      {showDetails && (
        <ProductDetails
          product={selectedProduct}
          onClose={() => {
            setShowDetails(false);
            setSelectedProduct(null);
          }}
        />
      )}

      {showForm && (
        <ProductForm
          mode={formMode}
          product={selectedProduct}
          initialSection={initialFormSection}
          initialCategories={categoriesList}
          onClose={() => {
            setShowForm(false);
            setSelectedProduct(null);
            setInitialFormSection(null);
          }}
          onSuccess={() => {
            setShowForm(false);
            setSelectedProduct(null);
            setInitialFormSection(null);
            fetchProducts();
          }}
        />
      )}

      {deleteProduct && (
        <DeleteModal
          product={deleteProduct}
          deleting={deletingProduct}
          onClose={() => !deletingProduct && setDeleteProduct(null)}
          onConfirm={handleDeleteProduct}
        />
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <RequirePagePermission
      moduleKey="products"
      actionKey="view"
      moduleLabel="Products"
    >
      <ProductsContent />
    </RequirePagePermission>
  );
}
