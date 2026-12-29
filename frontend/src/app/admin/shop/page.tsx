"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";

const STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];

export default function AdminShopPage() {
  const { token } = useAdminAuth();
  const [tab, setTab] = useState<"products" | "orders">("products");

  // Products state
  const [products, setProducts] = useState<Array<Record<string, unknown>>>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", category: "Jerseys", price_npr: "0", stock: "0", description: "" });

  // Orders state
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [statusFilter, setStatusFilter] = useState("");

  const loadProducts = useCallback(async () => {
    if (!token) return;
    setProducts(await adminApi.getProducts(token));
  }, [token]);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    setOrders(await adminApi.getOrders(token, statusFilter || undefined));
  }, [token, statusFilter]);

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, [loadProducts, loadOrders]);

  async function handleProductSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const payload = { ...form, price_npr: Number(form.price_npr), stock: Number(form.stock) };
    if (editingId) {
      await adminApi.updateProduct(token, editingId, payload);
    } else {
      await adminApi.createProduct(token, payload);
    }
    setEditingId(null);
    setForm({ name: "", category: "Jerseys", price_npr: "0", stock: "0", description: "" });
    await loadProducts();
  }

  async function handleDeleteProduct(id: number) {
    if (!token || !confirm("Delete this product?")) return;
    await adminApi.deleteProduct(token, id);
    await loadProducts();
  }

  async function handleOrderStatus(id: number, status: string) {
    if (!token) return;
    await adminApi.updateOrderStatus(token, id, status);
    await loadOrders();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Shop & Orders Admin</h1>
          <p className="text-sm text-neutral-400 mt-1">Manage /shop products and customer orders.</p>
        </div>
        <div className="flex rounded-lg border border-neutral-800 bg-neutral-900 p-1">
          <button
            type="button"
            onClick={() => setTab("products")}
            className={`px-4 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
              tab === "products" ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
            }`}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`px-4 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
              tab === "orders" ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
            }`}
          >
            Orders ({orders.length})
          </button>
        </div>
      </div>

      {tab === "products" ? (
        <div className="space-y-6">
          <form onSubmit={handleProductSubmit} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              required
              placeholder="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              placeholder="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              type="number"
              placeholder="Price (NPR)"
              value={form.price_npr}
              onChange={(e) => setForm({ ...form, price_npr: e.target.value })}
              className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              type="number"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="md:col-span-2 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <div className="md:col-span-2 flex gap-3">
              <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
                {editingId ? "Update Product" : "Add Product"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm({ name: "", category: "Jerseys", price_npr: "0", stock: "0", description: "" });
                  }}
                  className="rounded-lg bg-neutral-800 px-4 py-2 text-sm text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {products.map((p) => (
                  <tr key={String(p.id)}>
                    <td className="px-5 py-3 font-medium text-white">{String(p.name)}</td>
                    <td className="px-5 py-3 text-neutral-300">{String(p.category)}</td>
                    <td className="px-5 py-3 text-neutral-300">NPR {Number(p.price_npr).toLocaleString()}</td>
                    <td className="px-5 py-3 text-neutral-300">{String(p.stock)}</td>
                    <td className="px-5 py-3 space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(Number(p.id));
                          setForm({
                            name: String(p.name ?? ""),
                            category: String(p.category ?? ""),
                            price_npr: String(p.price_npr ?? 0),
                            stock: String(p.stock ?? 0),
                            description: String(p.description ?? ""),
                          });
                        }}
                        className="text-xs text-blue-400 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(Number(p.id))}
                        className="text-xs text-red-400 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Order #</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {orders.map((o) => (
                  <tr key={String(o.id)}>
                    <td className="px-5 py-3 font-medium text-white">{String(o.order_number)}</td>
                    <td className="px-5 py-3 text-neutral-300">
                      <div>{String(o.customer_name)}</div>
                      <div className="text-xs text-neutral-500">{String(o.customer_email)}</div>
                    </td>
                    <td className="px-5 py-3 text-neutral-300">NPR {Number(o.total_npr).toLocaleString()}</td>
                    <td className="px-5 py-3 capitalize text-neutral-200">{String(o.status)}</td>
                    <td className="px-5 py-3">
                      <select
                        value={String(o.status)}
                        onChange={(e) => handleOrderStatus(Number(o.id), e.target.value)}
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
