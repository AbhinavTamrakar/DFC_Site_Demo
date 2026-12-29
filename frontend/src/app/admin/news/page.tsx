"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";
import { ImageDropzone } from "@/components/admin/ImageDropzone";

export default function AdminNewsPage() {
  const { token } = useAdminAuth();
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ title: "", category: "Club News", excerpt: "", content: "", image_url: "" });

  const load = useCallback(async () => {
    if (!token) return;
    setItems(await adminApi.getNews(token));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const payload = { ...form, image_url: form.image_url || null };
    if (editingId) {
      await adminApi.updateNews(token, editingId, payload);
    } else {
      await adminApi.createNews(token, payload);
    }
    setEditingId(null);
    setForm({ title: "", category: "Club News", excerpt: "", content: "", image_url: "" });
    await load();
  }

  async function handleDelete(id: number) {
    if (!token || !confirm("Delete this article?")) return;
    await adminApi.deleteNews(token, id);
    await load();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">News & Stories Admin</h1>
        <p className="text-sm text-neutral-400 mt-1">Controls Home Section 6 (News & Stories) and /news.</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            required
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
          <input
            required
            placeholder="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
        </div>
        <input
          required
          placeholder="Excerpt"
          value={form.excerpt}
          onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
        />
        <textarea
          required
          rows={4}
          placeholder="Content"
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
        />
        {token && (
          <ImageDropzone
            token={token}
            folder="news"
            label="Article Cover Image"
            value={form.image_url}
            onChange={(url) => setForm({ ...form, image_url: url })}
          />
        )}
        <div className="flex gap-3">
          <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
            {editingId ? "Update Article" : "Publish Article"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ title: "", category: "Club News", excerpt: "", content: "", image_url: "" });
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
              <th className="px-5 py-3">Title</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {items.map((a) => (
              <tr key={String(a.id)}>
                <td className="px-5 py-3 font-medium text-white">{String(a.title)}</td>
                <td className="px-5 py-3 text-neutral-300">{String(a.category)}</td>
                <td className="px-5 py-3 space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(Number(a.id));
                      setForm({
                        title: String(a.title ?? ""),
                        category: String(a.category ?? ""),
                        excerpt: String(a.excerpt ?? ""),
                        content: String(a.content ?? ""),
                        image_url: String(a.image_url ?? ""),
                      });
                    }}
                    className="text-xs text-blue-400 hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(Number(a.id))}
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
  );
}
