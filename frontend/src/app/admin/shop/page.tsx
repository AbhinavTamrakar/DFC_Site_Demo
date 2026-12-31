"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Download, GripVertical, Loader2, Plus, UploadCloud, X } from "lucide-react";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import { Pagination } from "@/components/admin/Pagination";
import { useAdminToast } from "@/components/admin/Toast";
import { useAdminAuth } from "@/lib/admin/auth";
import {
  adminApi,
  type AdminOrder,
  type AdminProduct,
  type AdminProductCategory,
  type AdminProductInput,
  type AdminProductSize,
} from "@/lib/admin/api";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_SIZES,
  buildProductCsvRows,
  buildProductTemplateRows,
  escapeCsvCell,
  parseProductsCsv,
  productCsvFilename,
} from "@/lib/admin/product-csv";
import { SHOP_CATEGORY_LABELS } from "@/lib/catalog";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, formatNpr } from "@/lib/format";
import { getErrorMessage, isApiError } from "@/lib/services/errors";

const STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const PAGE_SIZE = 10;

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: "",
  slug: "",
  category: "jerseys",
  price: "",
  stock: "0",
  badge: "",
  description: "",
  image_url: "",
  image_alt: "",
  sizes: ["One Size"],
  details: "",
  featured: false,
  sort_order: "",
};

/** New products follow the last position, starting at 1 for an empty catalog. */
function nextSortOrder(products: AdminProduct[]): number {
  const highest = products.reduce(
    (max, product) => Math.max(max, Number.isFinite(product.sort_order) ? product.sort_order : 0),
    0,
  );
  return highest + 1;
}

interface ProductFormState {
  name: string;
  slug: string;
  category: AdminProductCategory;
  price: string;
  stock: string;
  badge: string;
  description: string;
  image_url: string;
  image_alt: string;
  sizes: AdminProductSize[];
  details: string;
  featured: boolean;
  sort_order: string;
}

interface ImportFeedback {
  type: "success" | "error";
  message: string;
  errors: string[];
}

function isProductCategory(value: string): value is AdminProductCategory {
  return PRODUCT_CATEGORIES.some((category) => category === value);
}

function productToForm(product: AdminProduct): ProductFormState {
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: String(product.price),
    stock: String(product.stock),
    badge: product.badge ?? "",
    description: product.description ?? "",
    image_url: product.image_url ?? "",
    image_alt: product.image_alt ?? "",
    sizes: product.sizes?.length ? product.sizes : ["One Size"],
    details: (product.details ?? []).join("\n"),
    featured: Boolean(product.featured),
    sort_order: String(product.sort_order ?? 1),
  };
}

function downloadCsv(filename: string, rows: string[][]): void {
  const content = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + content + "\r\n"], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function extractImportErrors(error: unknown): string[] {
  if (
    isApiError(error) &&
    error.details &&
    typeof error.details === "object" &&
    "errors" in error.details
  ) {
    const raw = (error.details as { errors?: unknown }).errors;
    if (Array.isArray(raw)) {
      return raw.map((item) => {
        if (item && typeof item === "object") {
          const entry = item as { row?: unknown; message?: unknown };
          const row = typeof entry.row === "number" ? `Row ${entry.row}: ` : "";
          return row + (typeof entry.message === "string" ? entry.message : "Invalid row");
        }
        return String(item);
      });
    }
  }
  return [getErrorMessage(error)];
}

function paymentMethodLabel(value: string): string {
  if (value === "esewa" || value === "khalti" || value === "cod") {
    return PAYMENT_METHOD_LABELS[value];
  }
  return value;
}

function paymentStatusLabel(value: string): string {
  if (
    value === "unpaid" ||
    value === "pending" ||
    value === "paid" ||
    value === "failed" ||
    value === "cancelled" ||
    value === "expired" ||
    value === "refunded"
  ) {
    return PAYMENT_STATUS_LABELS[value];
  }
  return value;
}

function paymentStatusClass(value: string): string {
  switch (value) {
    case "paid":
      return "bg-emerald-500/15 text-emerald-300";
    case "pending":
      return "bg-amber-500/15 text-amber-300";
    case "failed":
    case "cancelled":
    case "expired":
      return "bg-red-500/15 text-red-300";
    case "refunded":
      return "bg-sky-500/15 text-sky-300";
    default:
      return "bg-neutral-800 text-neutral-300";
  }
}

export default function AdminShopPage() {
  const { token } = useAdminAuth();
  const { showToast } = useAdminToast();
  const [tab, setTab] = useState<"products" | "orders">("products");

  // Products state
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [productPage, setProductPage] = useState(1);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [draggingProductId, setDraggingProductId] = useState<string | null>(null);
  const [dragOverProductId, setDragOverProductId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [importFeedback, setImportFeedback] = useState<ImportFeedback | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Orders state
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderPage, setOrderPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");

  const loadProducts = useCallback(async () => {
    if (!token) return;
    try {
      setProducts(await adminApi.getProducts(token));
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    }
  }, [token, showToast]);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    try {
      setOrders(await adminApi.getOrders(token, statusFilter || undefined));
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    }
  }, [token, statusFilter, showToast]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    adminApi
      .getProducts(token)
      .then((res) => {
        if (!cancelled) setProducts(res);
      })
      .catch((error: unknown) => {
        if (!cancelled) showToast(getErrorMessage(error), "error");
      });
    return () => {
      cancelled = true;
    };
  }, [token, showToast]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    adminApi
      .getOrders(token, statusFilter || undefined)
      .then((res) => {
        if (!cancelled) setOrders(res);
      })
      .catch((error: unknown) => {
        if (!cancelled) showToast(getErrorMessage(error), "error");
      });
    return () => {
      cancelled = true;
    };
  }, [token, statusFilter, showToast]);

  useEffect(() => {
    if (!productModalOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !savingProduct) {
        setProductModalOpen(false);
        setModalError(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [productModalOpen, savingProduct]);

  function openAddModal() {
    setEditingId(null);
    setForm({ ...EMPTY_PRODUCT_FORM, sort_order: String(nextSortOrder(products)) });
    setModalError(null);
    setProductModalOpen(true);
  }

  function openEditModal(product: AdminProduct) {
    setEditingId(product.id);
    setForm(productToForm(product));
    setModalError(null);
    setProductModalOpen(true);
  }

  function closeProductModal() {
    if (savingProduct) return;
    setProductModalOpen(false);
    setModalError(null);
  }

  function toggleSize(size: AdminProductSize) {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.includes(size)
        ? prev.sizes.filter((candidate) => candidate !== size)
        : [...prev.sizes, size],
    }));
  }

  async function handleProductSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || savingProduct) return;
    if (form.sizes.length === 0) {
      setModalError("Select at least one size.");
      return;
    }

    const trimmedSortOrder = form.sort_order.trim();
    const payload: AdminProductInput = {
      name: form.name.trim(),
      slug: form.slug.trim() || null,
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
      badge: form.badge.trim() || null,
      description: form.description.trim(),
      image_url: form.image_url.trim() || null,
      image_alt: form.image_alt.trim() || null,
      sizes: PRODUCT_SIZES.filter((size) => form.sizes.includes(size)),
      details: form.details
        .split(/\r?\n/)
        .map((detail) => detail.trim())
        .filter((detail) => detail !== ""),
      featured: form.featured,
      ...(trimmedSortOrder === "" ? {} : { sort_order: Number(trimmedSortOrder) }),
    };

    setSavingProduct(true);
    setModalError(null);
    try {
      if (editingId) {
        await adminApi.updateProduct(token, editingId, payload);
        showToast("Product updated.");
      } else {
        await adminApi.createProduct(token, payload);
        showToast("Product added.");
        setProductPage(Math.max(1, Math.ceil((products.length + 1) / PAGE_SIZE)));
      }
      setProductModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_PRODUCT_FORM);
      await loadProducts();
    } catch (error) {
      setModalError(getErrorMessage(error));
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!token || !confirm("Delete this product?")) return;
    try {
      await adminApi.deleteProduct(token, id);
      showToast("Product deleted.");
      await loadProducts();
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    }
  }

  async function persistProductOrder(nextProducts: AdminProduct[]) {
    if (!token || reordering) return;
    const previous = products;
    const ordered = nextProducts.map((product, index) => ({
      ...product,
      sort_order: index + 1,
    }));
    setProducts(ordered);
    setReordering(true);
    try {
      const saved = await adminApi.reorderProducts(
        token,
        ordered.map((product) => product.id),
      );
      setProducts(saved);
      showToast("Product order updated.");
    } catch (error) {
      setProducts(previous);
      showToast(getErrorMessage(error), "error");
    } finally {
      setReordering(false);
    }
  }

  function moveProduct(fromId: string, toId: string) {
    if (!token || reordering || fromId === toId) return;
    const fromIndex = products.findIndex((product) => product.id === fromId);
    const toIndex = products.findIndex((product) => product.id === toId);
    if (fromIndex === -1 || toIndex === -1) return;
    const next = [...products];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    void persistProductOrder(next);
  }

  function moveProductByOffset(id: string, offset: number) {
    if (!token || reordering) return;
    const fromIndex = products.findIndex((product) => product.id === id);
    if (fromIndex === -1) return;
    const toIndex = fromIndex + offset;
    if (toIndex < 0 || toIndex >= products.length) return;
    const next = [...products];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
    const currentPage = Math.min(productPage, totalPages);
    const targetPage = Math.min(Math.floor(toIndex / PAGE_SIZE) + 1, totalPages);
    if (targetPage !== currentPage) {
      setProductPage(targetPage);
    }
    void persistProductOrder(next);
  }

  async function handleOrderStatus(id: number, status: string) {
    if (!token) return;
    try {
      await adminApi.updateOrderStatus(token, id, status);
      showToast("Order status updated.");
      await loadOrders();
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    }
  }

  function downloadTemplate() {
    downloadCsv("products-template.csv", buildProductTemplateRows());
  }

  function exportProducts() {
    if (products.length === 0) {
      showToast("No products to export.", "error");
      return;
    }
    downloadCsv(productCsvFilename("products-export"), buildProductCsvRows(products));
    showToast(`Exported ${products.length} product(s).`);
  }

  async function handleImportFile(file: File) {
    if (!token || importing) return;
    if (
      !/\.csv$/i.test(file.name) &&
      file.type !== "text/csv" &&
      file.type !== "application/vnd.ms-excel"
    ) {
      showToast("Please upload a .csv file.", "error");
      return;
    }

    setImporting(true);
    setImportFeedback(null);
    try {
      const parsed = parseProductsCsv(await file.text());
      if (parsed.errors.length > 0) {
        const errors = parsed.errors.map((item) => `Row ${item.row}: ${item.message}`);
        setImportFeedback({
          type: "error",
          message: "Import failed. Fix the following issues and try again:",
          errors,
        });
        showToast(errors[0] ?? "Import failed.", "error");
        return;
      }
      if (parsed.rows.length === 0) {
        setImportFeedback({ type: "error", message: "No rows to import.", errors: [] });
        showToast("No rows to import.", "error");
        return;
      }

      try {
        const result = await adminApi.importProducts(token, parsed.rows);
        setImportFeedback({
          type: "success",
          message: `Imported ${result.total} product(s): ${result.created} created, ${result.updated} updated.`,
          errors: [],
        });
        showToast(`Imported ${result.total} product(s).`);
        setProductPage(1);
        await loadProducts();
      } catch (error) {
        const errors = extractImportErrors(error);
        setImportFeedback({
          type: "error",
          message: getErrorMessage(error),
          errors,
        });
        showToast(errors[0] ?? "Import failed.", "error");
      }
    } catch (error) {
      const message = getErrorMessage(error);
      setImportFeedback({ type: "error", message, errors: [] });
      showToast(message, "error");
    } finally {
      setImporting(false);
    }
  }

  const totalProductPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const safeProductPage = Math.min(productPage, totalProductPages);
  const pagedProducts = products.slice(
    (safeProductPage - 1) * PAGE_SIZE,
    safeProductPage * PAGE_SIZE,
  );

  const totalOrderPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const safeOrderPage = Math.min(orderPage, totalOrderPages);
  const pagedOrders = orders.slice((safeOrderPage - 1) * PAGE_SIZE, safeOrderPage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Shop &amp; Orders Admin</h1>
          <p className="mt-1 text-sm text-neutral-400">Manage /shop products and customer orders.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tab === "products" ? (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-red-500"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          ) : null}
          <div className="flex rounded-lg border border-neutral-800 bg-neutral-900 p-1">
            <button
              type="button"
              onClick={() => setTab("products")}
              className={`rounded-md px-4 py-1.5 text-sm font-medium cursor-pointer ${
                tab === "products" ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              Products ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`rounded-md px-4 py-1.5 text-sm font-medium cursor-pointer ${
                tab === "orders" ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              Orders ({orders.length})
            </button>
          </div>
        </div>
      </div>

      {tab === "products" ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
            <div
              onDragOver={(e: DragEvent<HTMLDivElement>) => {
                e.preventDefault();
                setDraggingFile(true);
              }}
              onDragLeave={() => setDraggingFile(false)}
              onDrop={(e: DragEvent<HTMLDivElement>) => {
                e.preventDefault();
                setDraggingFile(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleImportFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex flex-1 items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 text-xs transition-colors cursor-pointer ${
                draggingFile
                  ? "border-red-500 bg-red-500/10 text-white"
                  : "border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-600"
              }`}
            >
              <UploadCloud className="h-4 w-4 shrink-0" />
              <span>
                {importing
                  ? "Importing products..."
                  : "Drag & drop CSV file here to import products, or click to browse"}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImportFile(file);
                  e.target.value = "";
                }}
                className="hidden"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-200 cursor-pointer hover:bg-neutral-800"
              >
                <Download className="h-4 w-4" />
                Product template
              </button>
              <button
                type="button"
                onClick={exportProducts}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-200 cursor-pointer hover:bg-neutral-800"
              >
                <Download className="h-4 w-4" />
                Export products
              </button>
            </div>
          </div>

          {importFeedback ? (
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                importFeedback.type === "success"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : "border-red-500/40 bg-red-500/10 text-red-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{importFeedback.message}</p>
                <button
                  type="button"
                  onClick={() => setImportFeedback(null)}
                  className="shrink-0 cursor-pointer opacity-70 hover:opacity-100"
                  aria-label="Dismiss import message"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {importFeedback.errors.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {importFeedback.errors.slice(0, 20).map((error, index) => (
                    <li key={`${index}-${error}`}>{error}</li>
                  ))}
                  {importFeedback.errors.length > 20 ? (
                    <li>+{importFeedback.errors.length - 20} more issue(s)</li>
                  ) : null}
                </ul>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
            <p>
              Grab the handle in the Sort column to reorder products. The shop and home page follow
              this order.
            </p>
            {reordering ? (
              <span className="inline-flex items-center gap-1.5 text-neutral-400" role="status">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving order…
              </span>
            ) : null}
          </div>

          <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-xs uppercase text-neutral-400">
                <tr>
                  <th className="px-5 py-3">Sort</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {pagedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-6 text-center text-neutral-500">
                      No products found.
                    </td>
                  </tr>
                ) : (
                  pagedProducts.map((product) => {
                    const isDragging = draggingProductId === product.id;
                    const isDropTarget = dragOverProductId === product.id && !isDragging;
                    return (
                      <tr
                        key={product.id}
                        onDragOver={(e) => {
                          if (!draggingProductId || reordering) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverProductId !== product.id) {
                            setDragOverProductId(product.id);
                          }
                        }}
                        onDrop={(e) => {
                          if (!draggingProductId || reordering) return;
                          e.preventDefault();
                          const draggedId =
                            e.dataTransfer.getData("text/plain") || draggingProductId;
                          setDragOverProductId(null);
                          setDraggingProductId(null);
                          moveProduct(draggedId, product.id);
                        }}
                        className={`transition-colors ${isDragging ? "opacity-50" : ""} ${
                          isDropTarget ? "bg-red-500/10 outline outline-1 -outline-offset-1 outline-red-500/60" : ""
                        }`}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              draggable={!reordering}
                              disabled={reordering}
                              onDragStart={(e) => {
                                if (reordering) {
                                  e.preventDefault();
                                  return;
                                }
                                setDraggingProductId(product.id);
                                setDragOverProductId(null);
                                e.dataTransfer.effectAllowed = "move";
                                e.dataTransfer.setData("text/plain", product.id);
                                const row = e.currentTarget.closest("tr");
                                if (row) e.dataTransfer.setDragImage(row, 24, 24);
                              }}
                              onDragEnd={() => {
                                setDraggingProductId(null);
                                setDragOverProductId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "ArrowUp") {
                                  e.preventDefault();
                                  moveProductByOffset(product.id, -1);
                                } else if (e.key === "ArrowDown") {
                                  e.preventDefault();
                                  moveProductByOffset(product.id, 1);
                                }
                              }}
                              title="Drag to reorder, or focus and press ↑ / ↓"
                              aria-label={`Reorder ${product.name}. Sort position ${product.sort_order}. Drag, or press Up or Down arrow to move.`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-700 bg-neutral-950 text-neutral-400 cursor-grab active:cursor-grabbing hover:border-neutral-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <GripVertical className="h-4 w-4" />
                            </button>
                            <span className="inline-flex min-w-6 items-center justify-center rounded bg-neutral-800 px-1.5 py-0.5 text-xs font-medium text-neutral-300">
                              {product.sort_order}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-white">{product.name}</span>
                            {product.badge ? (
                              <span className="rounded bg-yellow-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-yellow-300">
                                {product.badge}
                              </span>
                            ) : null}
                          </div>
                          <div className="text-xs text-neutral-500">{product.slug}</div>
                        </td>
                        <td className="px-5 py-3 text-neutral-300">
                          {SHOP_CATEGORY_LABELS[product.category] ?? product.category}
                        </td>
                        <td className="px-5 py-3 text-neutral-300">{formatNpr(product.price)}</td>
                        <td className="px-5 py-3 text-neutral-300">{product.stock}</td>
                        <td className="space-x-3 px-5 py-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="text-xs text-blue-400 cursor-pointer hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="text-xs text-red-400 cursor-pointer hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            <Pagination
              page={safeProductPage}
              totalItems={products.length}
              pageSize={PAGE_SIZE}
              onPageChange={setProductPage}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setOrderPage(1);
              }}
              className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white"
            >
              <option value="">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-xs uppercase text-neutral-400">
                <tr>
                  <th className="px-5 py-3">Order #</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {pagedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-6 text-center text-neutral-500">
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  pagedOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-5 py-3 align-top font-medium text-white">{o.order_number}</td>
                      <td className="px-5 py-3 align-top text-neutral-300">
                        <div>{o.customer_name}</div>
                        <div className="text-xs text-neutral-500">{o.customer_email ?? "—"}</div>
                        <div className="text-xs text-neutral-500">{o.customer_phone}</div>
                      </td>
                      <td className="px-5 py-3 align-top text-neutral-300">
                        <div>{formatNpr(o.total_npr)}</div>
                        <div className="text-xs text-neutral-500">
                          {o.items_count} item{o.items_count === 1 ? "" : "s"}
                        </div>
                      </td>
                      <td className="px-5 py-3 align-top text-neutral-300">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{paymentMethodLabel(o.payment_method)}</span>
                          {o.payment_is_demo ? (
                            <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-neutral-400">
                              Demo
                            </span>
                          ) : null}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${paymentStatusClass(o.payment_status)}`}
                          >
                            {paymentStatusLabel(o.payment_status)}
                          </span>
                        </div>
                        {o.payment_reference ? (
                          <div className="mt-1 text-xs text-neutral-500">
                            Ref {o.payment_reference}
                          </div>
                        ) : null}
                        {o.provider_reference ? (
                          <div className="text-xs text-neutral-500">
                            Provider {o.provider_reference}
                          </div>
                        ) : null}
                        {o.payments.length > 0 ? (
                          <details className="mt-1 text-xs text-neutral-400">
                            <summary className="cursor-pointer">
                              {o.payments.length} payment attempt
                              {o.payments.length === 1 ? "" : "s"}
                            </summary>
                            <ul className="mt-1 space-y-1">
                              {o.payments.map((payment) => (
                                <li key={payment.id} className="text-neutral-500">
                                  {payment.gateway} · {payment.status} · {payment.reference}
                                  {payment.provider_reference
                                    ? ` · ${payment.provider_reference}`
                                    : ""}
                                </li>
                              ))}
                            </ul>
                          </details>
                        ) : null}
                      </td>
                      <td className="px-5 py-3 align-top capitalize text-neutral-200">{o.status}</td>
                      <td className="px-5 py-3 align-top">
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                          className="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs text-white"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <Pagination
              page={safeOrderPage}
              totalItems={orders.length}
              pageSize={PAGE_SIZE}
              onPageChange={setOrderPage}
            />
          </div>
        </div>
      )}

      {productModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={closeProductModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="product-modal-title" className="text-lg font-semibold text-white">
                {editingId ? "Edit Product" : "Add Product"}
              </h2>
              <button
                type="button"
                onClick={closeProductModal}
                disabled={savingProduct}
                className="rounded-lg p-1 text-neutral-400 cursor-pointer hover:bg-neutral-800 hover:text-white disabled:opacity-50"
                aria-label="Close product form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="block text-xs uppercase text-neutral-400">Name</span>
                  <input
                    required
                    maxLength={160}
                    placeholder="Product name"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs uppercase text-neutral-400">Slug</span>
                  <input
                    maxLength={120}
                    placeholder="Auto-generated from name if blank"
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs uppercase text-neutral-400">Category</span>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (isProductCategory(value)) {
                        setForm((prev) => ({ ...prev, category: value }));
                      }
                    }}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  >
                    {PRODUCT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {SHOP_CATEGORY_LABELS[category]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs uppercase text-neutral-400">Badge</span>
                  <input
                    maxLength={50}
                    placeholder="e.g. New, Limited"
                    value={form.badge}
                    onChange={(e) => setForm((prev) => ({ ...prev, badge: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs uppercase text-neutral-400">Price (NPR)</span>
                  <input
                    required
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Price (NPR)"
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs uppercase text-neutral-400">Stock</span>
                  <input
                    required
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Stock"
                    value={form.stock}
                    onChange={(e) => setForm((prev) => ({ ...prev, stock: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="space-y-1.5 md:col-span-2">
                  <span className="block text-xs uppercase text-neutral-400">Description</span>
                  <textarea
                    rows={3}
                    placeholder="Description"
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <div className="space-y-3 md:col-span-2">
                  {token ? (
                    <ImageDropzone
                      token={token}
                      folder="products"
                      label="Product Image"
                      value={form.image_url}
                      onChange={(url) => setForm((prev) => ({ ...prev, image_url: url }))}
                      fit="contain"
                    />
                  ) : null}
                  <label className="block space-y-1.5">
                    <span className="block text-xs uppercase text-neutral-400">
                      Or paste an image URL
                    </span>
                    <input
                      maxLength={255}
                      placeholder="/images/products/example.svg or https://..."
                      value={form.image_url}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, image_url: e.target.value }))
                      }
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                    />
                  </label>
                </div>
                <label className="space-y-1.5 md:col-span-2">
                  <span className="block text-xs uppercase text-neutral-400">Image alt text</span>
                  <input
                    maxLength={255}
                    placeholder="Defaults to product name"
                    value={form.image_alt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, image_alt: e.target.value }))
                    }
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <fieldset className="space-y-2 md:col-span-2">
                  <legend className="text-xs uppercase text-neutral-400">Sizes</legend>
                  <div className="flex flex-wrap gap-3">
                    {PRODUCT_SIZES.map((size) => (
                      <label
                        key={size}
                        className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-sm text-neutral-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={form.sizes.includes(size)}
                          onChange={() => toggleSize(size)}
                          className="accent-red-600"
                        />
                        {size}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="space-y-1.5 md:col-span-2">
                  <span className="block text-xs uppercase text-neutral-400">
                    Details (one per line)
                  </span>
                  <textarea
                    rows={3}
                    placeholder={"Sizes S to XXL\nYellow and blue home colours"}
                    value={form.details}
                    onChange={(e) => setForm((prev) => ({ ...prev, details: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-neutral-300">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, featured: e.target.checked }))
                    }
                    className="accent-red-600"
                  />
                  Featured product
                </label>
                <label className="space-y-1.5">
                  <span className="block text-xs uppercase text-neutral-400">Sort order</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    placeholder={`Auto (${nextSortOrder(products)})`}
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sort_order: e.target.value }))
                    }
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                  />
                  <span className="block text-[11px] text-neutral-500">
                    New products follow the previous product automatically (first product is 1).
                  </span>
                </label>
              </div>

              {modalError ? (
                <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {modalError}
                </p>
              ) : null}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeProductModal}
                  disabled={savingProduct}
                  className="rounded-lg bg-neutral-800 px-4 py-2 text-sm text-neutral-300 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-red-500 disabled:opacity-50"
                >
                  {savingProduct
                    ? "Saving..."
                    : editingId
                      ? "Update Product"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
