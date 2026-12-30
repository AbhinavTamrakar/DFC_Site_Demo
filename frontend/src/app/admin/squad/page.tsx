"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Search, X } from "lucide-react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import { Pagination } from "@/components/admin/Pagination";

const ROLES = ["Marquee", "City star", "Player", "Coach", "Staff"];

const EMPTY_FORM = {
  name: "",
  role: "Player",
  position: "Forward",
  birth_year: "",
  birthplace: "",
  sort_order: "0",
  image_url: "",
};

export default function AdminSquadPage() {
  const { token } = useAdminAuth();
  const [players, setPlayers] = useState<Array<Record<string, unknown>>>([]);
  const [tab, setTab] = useState<"players" | "staff">("players");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const load = useCallback(async () => {
    if (!token) return;
    setPlayers(await adminApi.getPlayers(token));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  function openAddModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      role: tab === "staff" ? "Coach" : "Player",
      position: tab === "staff" ? "Head Coach" : "Forward",
    });
    setModalOpen(true);
  }

  function openEditModal(p: Record<string, unknown>) {
    setEditingId(String(p.id));
    setForm({
      name: String(p.name ?? ""),
      role: String(p.role ?? "Player"),
      position: String(p.position ?? ""),
      birth_year: p.birth_year ? String(p.birth_year) : "",
      birthplace: String(p.birthplace ?? ""),
      sort_order: String(p.sort_order ?? 0),
      image_url: String(p.image_url ?? ""),
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const payload = {
      name: form.name,
      role: form.role,
      position: form.position || null,
      birth_year: form.birth_year ? Number(form.birth_year) : null,
      birthplace: form.birthplace || null,
      sort_order: Number(form.sort_order),
      image_url: form.image_url || null,
    };
    if (editingId) {
      await adminApi.updatePlayer(token, editingId as unknown as number, payload);
    } else {
      await adminApi.createPlayer(token, payload);
    }
    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    await load();
  }

  async function handleDelete(id: string) {
    if (!token || !confirm("Remove this player?")) return;
    await adminApi.deletePlayer(token, id as unknown as number);
    await load();
  }

  const tabPlayers = players.filter((p) => {
    const isStaff = ["Coach", "Staff"].includes(String(p.role ?? ""));
    return tab === "staff" ? isStaff : !isStaff;
  });

  const filteredPlayers = tabPlayers.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.name ?? "").toLowerCase().includes(q) ||
      String(p.role ?? "").toLowerCase().includes(q) ||
      String(p.position ?? "").toLowerCase().includes(q)
    );
  });
  const pagedPlayers = filteredPlayers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Squad Page Admin</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Controls Home Section 3 (Marquee Player), Home Section 4 (Squad Details), and /squad.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-neutral-800 bg-neutral-900 p-1">
            <button
              type="button"
              onClick={() => {
                setTab("players");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
                tab === "players" ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              Players
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("staff");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
                tab === "staff" ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              Coaching Staff
            </button>
          </div>
          <div className="relative">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search players..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-neutral-700 bg-neutral-900 pl-9 pr-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
            <tr>
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Position</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {pagedPlayers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-6 text-center text-neutral-500">
                  No players found.
                </td>
              </tr>
            ) : (
              pagedPlayers.map((p) => (
                <tr key={String(p.id)}>
                  <td className="px-5 py-3 text-neutral-400">{String(p.sort_order ?? 0)}</td>
                  <td className="px-5 py-3 text-white font-medium">{String(p.name)}</td>
                  <td className="px-5 py-3 text-neutral-300">{String(p.role)}</td>
                  <td className="px-5 py-3 text-neutral-300">{String(p.position ?? "-")}</td>
                  <td className="px-5 py-3 space-x-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="text-xs text-blue-400 hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(String(p.id))}
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination page={page} totalItems={filteredPlayers.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? "Edit Player" : "Add Player"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Player Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                />
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <input
                  placeholder="Position"
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  placeholder="Birth Year (e.g. 1998)"
                  value={form.birth_year}
                  onChange={(e) => setForm({ ...form, birth_year: e.target.value })}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                />
                <input
                  placeholder="Birthplace"
                  value={form.birthplace}
                  onChange={(e) => setForm({ ...form, birthplace: e.target.value })}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  placeholder="Sort Order"
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                />
              </div>

              {token && (
                <ImageDropzone
                  token={token}
                  folder="players"
                  label="Player Photo"
                  value={form.image_url}
                  onChange={(url) => setForm({ ...form, image_url: url })}
                />
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg bg-neutral-800 px-4 py-2 text-sm text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                >
                  {editingId ? "Update Player" : "Add Player"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
