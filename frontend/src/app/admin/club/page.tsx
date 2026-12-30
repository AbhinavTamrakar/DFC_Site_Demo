"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import { useAdminToast } from "@/components/admin/Toast";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { Pagination } from "@/components/admin/Pagination";

type Tab = "profile" | "honours" | "milestones" | "sponsors" | "backers";
const PAGE_SIZE = 10;

export default function AdminClubPage() {
  const { token } = useAdminAuth();
  const { showToast } = useAdminToast();
  const [tab, setTab] = useState<Tab>("profile");
  const [page, setPage] = useState(1);

  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [honours, setHonours] = useState<Array<Record<string, unknown>>>([]);
  const [milestones, setMilestones] = useState<Array<Record<string, unknown>>>([]);
  const [sponsors, setSponsors] = useState<Array<Record<string, unknown>>>([]);
  const [backers, setBackers] = useState<Array<Record<string, unknown>>>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<{ tab: Exclude<Tab, "profile">; id: string } | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await adminApi.getClub(token);
      if (res.profile && typeof res.profile === "object") setProfile(res.profile as Record<string, unknown>);
      if (Array.isArray(res.honours)) setHonours(res.honours as Array<Record<string, unknown>>);
      if (Array.isArray(res.milestones)) setMilestones(res.milestones as Array<Record<string, unknown>>);
      if (Array.isArray(res.sponsors)) setSponsors(res.sponsors as Array<Record<string, unknown>>);
      if (Array.isArray(res.backers)) setBackers(res.backers as Array<Record<string, unknown>>);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load club data", "error");
    }
  }, [token, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  function switchTab(next: Tab) {
    setTab(next);
    setPage(1);
    setModalOpen(false);
  }

  function openAdd() {
    setEditingId(null);
    if (tab === "honours") setForm({ result: "", years: "2025", competition: "Nepal Super League", note: "" });
    else if (tab === "milestones") setForm({ year: "2021", title: "", description: "" });
    else if (tab === "sponsors") setForm({ name: "", tier: "Principal", image_url: "" });
    else if (tab === "backers") setForm({ name: "", role: "Owner", image_url: "" });
    setModalOpen(true);
  }

  function openEdit(item: Record<string, unknown>) {
    setEditingId(String(item.id));
    if (tab === "honours") {
      setForm({
        result: String(item.result ?? item.title ?? ""),
        years: Array.isArray(item.years) ? item.years.join(", ") : String(item.years ?? item.year ?? ""),
        competition: String(item.competition ?? ""),
        note: String(item.note ?? ""),
      });
    } else if (tab === "milestones") {
      setForm({
        year: String(item.year ?? "2021"),
        title: String(item.title ?? ""),
        description: String(item.description ?? ""),
      });
    } else if (tab === "sponsors") {
      setForm({
        name: String(item.name ?? ""),
        tier: String(item.tier ?? ""),
        image_url: String(item.image_url ?? ""),
      });
    } else if (tab === "backers") {
      setForm({
        name: String(item.name ?? ""),
        role: String(item.role ?? item.relationship ?? ""),
        image_url: String(item.image_url ?? ""),
      });
    }
    setModalOpen(true);
  }

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      await adminApi.updateClubProfile(token, profile);
      showToast("Club profile updated.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update profile", "error");
    }
  }

  async function handleModalSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || tab === "profile") return;
    try {
      if (tab === "honours") {
        const yearsArr = form.years
          .split(",")
          .map((y) => Number(y.trim()))
          .filter((y) => !Number.isNaN(y) && y > 0);
        const payload = {
          result: form.result,
          years: yearsArr,
          competition: form.competition,
          note: form.note ?? "",
        };
        if (editingId) await adminApi.updateHonour(token, editingId, payload);
        else await adminApi.createHonour(token, payload);
      } else if (tab === "milestones") {
        const payload = { ...form, year: Number(form.year) };
        if (editingId) await adminApi.updateMilestone(token, editingId, payload);
        else await adminApi.createMilestone(token, payload);
      } else if (tab === "sponsors") {
        if (editingId) await adminApi.updateSponsor(token, editingId, form);
        else await adminApi.createSponsor(token, form);
      } else if (tab === "backers") {
        if (editingId) await adminApi.updateBacker(token, editingId, form);
        else await adminApi.createBacker(token, form);
      }
      showToast(editingId ? "Updated successfully." : "Created successfully.");
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    }
  }

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    try {
      if (deleteTarget.tab === "honours") await adminApi.deleteHonour(token, deleteTarget.id);
      else if (deleteTarget.tab === "milestones") await adminApi.deleteMilestone(token, deleteTarget.id);
      else if (deleteTarget.tab === "sponsors") await adminApi.deleteSponsor(token, deleteTarget.id);
      else await adminApi.deleteBacker(token, deleteTarget.id);
      showToast("Deleted successfully.");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  }

  const activeList =
    tab === "honours" ? honours : tab === "milestones" ? milestones : tab === "sponsors" ? sponsors : backers;
  const pagedList = activeList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Club Page Admin</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Controls /club and Home Section 7 (Behind the Scene: Sponsors & Owners/Backers).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-wrap rounded-lg border border-neutral-800 bg-neutral-900 p-1">
            {(["profile", "honours", "milestones", "sponsors", "backers"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => switchTab(t)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize cursor-pointer ${
                  tab === t ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
                }`}
              >
                {t === "backers" ? "Owners / Backers" : t}
              </button>
            ))}
          </div>
          {tab !== "profile" && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          )}
        </div>
      </div>

      {tab === "profile" ? (
        <form onSubmit={handleProfileSubmit} className="max-w-3xl rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Club Name</label>
            <input
              value={String(profile.name ?? "")}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Summary</label>
            <textarea
              rows={3}
              value={String(profile.summary ?? "")}
              onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase text-neutral-400 mb-1">Founded Year</label>
              <input
                type="number"
                value={String(profile.founded_year ?? "")}
                onChange={(e) => setProfile({ ...profile, founded_year: Number(e.target.value) })}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs uppercase text-neutral-400 mb-1">League</label>
              <input
                value={String(profile.league ?? "")}
                onChange={(e) => setProfile({ ...profile, league: e.target.value })}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Stadium</label>
            <input
              value={String(profile.stadium ?? "")}
              onChange={(e) => setProfile({ ...profile, stadium: e.target.value })}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
            Save Club Profile
          </button>
        </form>
      ) : (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-x-auto">
          {tab === "honours" && (
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Year</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Competition</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {pagedList.map((h) => (
                  <tr key={String(h.id)}>
                    <td className="px-5 py-3 text-neutral-300">
                      {Array.isArray(h.years) ? h.years.join(", ") : String(h.years ?? h.year ?? "-")}
                    </td>
                    <td className="px-5 py-3 text-white font-medium">{String(h.result ?? h.title ?? "-")}</td>
                    <td className="px-5 py-3 text-neutral-300">{String(h.competition ?? "-")}</td>
                    <td className="px-5 py-3 space-x-3">
                      <button type="button" onClick={() => openEdit(h)} className="text-xs text-blue-400 hover:underline cursor-pointer">Edit</button>
                      <button type="button" onClick={() => setDeleteTarget({ tab: "honours", id: String(h.id) })} className="text-xs text-red-400 hover:underline cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === "milestones" && (
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Year</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {pagedList.map((m) => (
                  <tr key={String(m.id)}>
                    <td className="px-5 py-3 text-neutral-300">{String(m.year ?? "-")}</td>
                    <td className="px-5 py-3 text-white font-medium">{String(m.title ?? "-")}</td>
                    <td className="px-5 py-3 text-neutral-300 max-w-md truncate">{String(m.description ?? "-")}</td>
                    <td className="px-5 py-3 space-x-3">
                      <button type="button" onClick={() => openEdit(m)} className="text-xs text-blue-400 hover:underline cursor-pointer">Edit</button>
                      <button type="button" onClick={() => setDeleteTarget({ tab: "milestones", id: String(m.id) })} className="text-xs text-red-400 hover:underline cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === "sponsors" && (
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Logo</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Tier</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {pagedList.map((s) => (
                  <tr key={String(s.id)}>
                    <td className="px-5 py-3">
                      {s.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={String(s.image_url)} alt={String(s.name)} className="h-9 w-9 rounded bg-white object-contain p-0.5" />
                      ) : "-"}
                    </td>
                    <td className="px-5 py-3 text-white font-medium">{String(s.name ?? "-")}</td>
                    <td className="px-5 py-3 text-neutral-300">{String(s.tier ?? "-")}</td>
                    <td className="px-5 py-3 space-x-3">
                      <button type="button" onClick={() => openEdit(s)} className="text-xs text-blue-400 hover:underline cursor-pointer">Edit</button>
                      <button type="button" onClick={() => setDeleteTarget({ tab: "sponsors", id: String(s.id) })} className="text-xs text-red-400 hover:underline cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === "backers" && (
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Photo</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {pagedList.map((b) => (
                  <tr key={String(b.id)}>
                    <td className="px-5 py-3">
                      {b.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={String(b.image_url)} alt={String(b.name)} className="h-9 w-9 rounded-full object-cover" />
                      ) : "-"}
                    </td>
                    <td className="px-5 py-3 text-white font-medium">{String(b.name ?? "-")}</td>
                    <td className="px-5 py-3 text-neutral-300">{String(b.role ?? b.relationship ?? "-")}</td>
                    <td className="px-5 py-3 space-x-3">
                      <button type="button" onClick={() => openEdit(b)} className="text-xs text-blue-400 hover:underline cursor-pointer">Edit</button>
                      <button type="button" onClick={() => setDeleteTarget({ tab: "backers", id: String(b.id) })} className="text-xs text-red-400 hover:underline cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <Pagination page={page} totalItems={activeList.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </div>
      )}

      {modalOpen && tab !== "profile" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-white capitalize">
                {editingId ? `Edit ${tab.slice(0, -1)}` : `Add ${tab.slice(0, -1)}`}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              {tab === "honours" && (
                <>
                  <input required placeholder="Result (e.g. Runners-up)" value={form.result ?? ""} onChange={(e) => setForm({ ...form, result: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input required placeholder="Years (e.g. 2021, 2023)" value={form.years ?? ""} onChange={(e) => setForm({ ...form, years: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input required placeholder="Competition" value={form.competition ?? ""} onChange={(e) => setForm({ ...form, competition: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <textarea rows={2} placeholder="Note" value={form.note ?? ""} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                </>
              )}

              {tab === "milestones" && (
                <>
                  <input required type="number" placeholder="Year" value={form.year ?? ""} onChange={(e) => setForm({ ...form, year: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input required placeholder="Milestone Title" value={form.title ?? ""} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <textarea required rows={3} placeholder="Description" value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                </>
              )}

              {tab === "sponsors" && (
                <>
                  <input required placeholder="Sponsor Name" value={form.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input placeholder="Tier (e.g. Principal, Kit Partner)" value={form.tier ?? ""} onChange={(e) => setForm({ ...form, tier: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  {token && <ImageDropzone token={token} folder="sponsors" label="Sponsor Logo" value={form.image_url ?? ""} onChange={(url) => setForm({ ...form, image_url: url })} />}
                </>
              )}

              {tab === "backers" && (
                <>
                  <input required placeholder="Owner / Backer Name" value={form.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input placeholder="Role (e.g. Owner, Co-Owner)" value={form.role ?? ""} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  {token && <ImageDropzone token={token} folder="backers" label="Owner / Backer Photo" value={form.image_url ?? ""} onChange={(url) => setForm({ ...form, image_url: url })} />}
                </>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg bg-neutral-800 px-4 py-2 text-sm text-neutral-300 cursor-pointer">Cancel</button>
                <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">{editingId ? "Update" : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal open={Boolean(deleteTarget)} onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
