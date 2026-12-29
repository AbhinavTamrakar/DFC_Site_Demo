"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Download, Plus, UploadCloud, X } from "lucide-react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";
import { useAdminToast } from "@/components/admin/Toast";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { Pagination } from "@/components/admin/Pagination";

type Tab = "results" | "schedules" | "matches";
const PAGE_SIZE = 10;

export default function AdminFixturesPage() {
  const { token } = useAdminAuth();
  const { showToast } = useAdminToast();
  const [tab, setTab] = useState<Tab>("results");
  const [page, setPage] = useState(1);

  const [results, setResults] = useState<Array<Record<string, unknown>>>([]);
  const [schedules, setSchedules] = useState<Array<Record<string, unknown>>>([]);
  const [matches, setMatches] = useState<Array<Record<string, unknown>>>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<{ tab: Tab; id: string } | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function downloadTemplate() {
    const templates: Record<Tab, string> = {
      results: [
        "season , opponent        , outcome , dhangadhi_score , opponent_score , competition",
        "2025   , Butwal Lumbini  , W       , 4               , 1              , Nepal Super League",
      ].join("\n") + "\n",
      schedules: [
        "season , status_label , notes",
        "2027   , Fixtures TBA , Upcoming season schedule",
      ].join("\n") + "\n",
      matches: [
        "competition        , opponent          , venue               , kickoff_at       , status",
        "Nepal Super League , Kathmandu Rayzrs  , Dasharath Rangasala , 2027-03-15 15:00 , scheduled",
      ].join("\n") + "\n",
    };
    const blob = new Blob(["\uFEFF" + templates[tab]], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tab}-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportFile(file: File) {
    if (!token) return;
    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        showToast("File must contain a header row and at least one data row.", "error");
        return;
      }
      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      let count = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim());
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h] = cols[idx] ?? "";
        });
        if (tab === "results") {
          await adminApi.createResult(token, { ...row, season: Number(row.season || 2025) });
        } else if (tab === "schedules") {
          await adminApi.createSchedule(token, { ...row, season: Number(row.season || 2027) });
        } else {
          await adminApi.createMatch(token, row);
        }
        count++;
      }
      showToast(`Imported ${count} ${tab} record(s).`);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Import failed", "error");
    } finally {
      setImporting(false);
    }
  }

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [r, s, m] = await Promise.all([
        adminApi.getResults(token),
        adminApi.getSchedules(token),
        adminApi.getMatches(token),
      ]);
      setResults(r);
      setSchedules(s);
      setMatches(m);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load fixtures", "error");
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
    if (tab === "results") {
      setForm({ season: "2025", opponent: "", outcome: "W", score: "", competition: "Nepal Super League" });
    } else if (tab === "schedules") {
      setForm({ season: "2027", status_label: "Fixtures TBA", notes: "" });
    } else {
      setForm({ competition: "Nepal Super League", opponent: "", venue: "Dasharath Rangasala", kickoff_at: "", status: "scheduled" });
    }
    setModalOpen(true);
  }

  function openEdit(item: Record<string, unknown>) {
    setEditingId(String(item.id));
    if (tab === "results") {
      setForm({
        season: String(item.season ?? "2025"),
        opponent: String(item.opponent ?? ""),
        outcome: String(item.outcome ?? "W"),
        score:
          item.dhangadhi_score !== undefined && item.opponent_score !== undefined
            ? `${item.dhangadhi_score}-${item.opponent_score}`
            : String(item.score ?? ""),
        competition: String(item.competition ?? "Nepal Super League"),
      });
    } else if (tab === "schedules") {
      setForm({
        season: String(item.season ?? "2027"),
        status_label: String(item.status_label ?? item.title ?? ""),
        notes: String(item.notes ?? ""),
      });
    } else {
      setForm({
        competition: String(item.competition ?? ""),
        opponent: String(item.opponent ?? item.home_team ?? ""),
        venue: String(item.venue ?? ""),
        kickoff_at: String(item.kickoff_at ?? ""),
        status: String(item.status ?? "scheduled"),
      });
    }
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      if (tab === "results") {
        const payload = { ...form, season: Number(form.season) };
        if (editingId) await adminApi.updateResult(token, editingId, payload);
        else await adminApi.createResult(token, payload);
      } else if (tab === "schedules") {
        const payload = { ...form, season: Number(form.season) };
        if (editingId) await adminApi.updateSchedule(token, editingId, payload);
        else await adminApi.createSchedule(token, payload);
      } else {
        if (editingId) await adminApi.updateMatch(token, editingId, form);
        else await adminApi.createMatch(token, form);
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
      if (deleteTarget.tab === "results") await adminApi.deleteResult(token, deleteTarget.id);
      else if (deleteTarget.tab === "schedules") await adminApi.deleteSchedule(token, deleteTarget.id);
      else await adminApi.deleteMatch(token, deleteTarget.id);
      showToast("Deleted successfully.");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  }

  const activeList = tab === "results" ? results : tab === "schedules" ? schedules : matches;
  const pagedList = activeList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Fixtures & Results Admin</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Controls Home Section 2 (Results & Schedule) and /fixtures.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-neutral-800 bg-neutral-900 p-1">
            {(["results", "schedules", "matches"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => switchTab(t)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize cursor-pointer ${
                  tab === t ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 px-3 py-2 text-sm font-medium text-neutral-200 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Template
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </div>

      <div
        onDragOver={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          setDraggingFile(true);
        }}
        onDragLeave={() => setDraggingFile(false)}
        onDrop={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          setDraggingFile(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleImportFile(f);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`flex items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 text-xs transition-colors cursor-pointer ${
          draggingFile
            ? "border-red-500 bg-red-500/10 text-white"
            : "border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-600"
        }`}
      >
        <UploadCloud className="h-4 w-4" />
        <span>
          {importing
            ? "Importing..."
            : `Drag & drop Excel/CSV file here to bulk-import ${tab}, or click to browse`}
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleImportFile(f);
          }}
          className="hidden"
        />
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-x-auto">
        {tab === "results" && (
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Season</th>
                <th className="px-5 py-3">Opponent</th>
                <th className="px-5 py-3">Outcome</th>
                <th className="px-5 py-3">Score</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {pagedList.map((r) => (
                <tr key={String(r.id)}>
                  <td className="px-5 py-3 text-neutral-300">{String(r.season ?? "-")}</td>
                  <td className="px-5 py-3 text-white font-medium">{String(r.opponent ?? "-")}</td>
                  <td className="px-5 py-3 text-neutral-300">{String(r.outcome ?? "-")}</td>
                  <td className="px-5 py-3 text-neutral-300">
                    {r.dhangadhi_score !== undefined && r.opponent_score !== undefined
                      ? `${r.dhangadhi_score}-${r.opponent_score}`
                      : String(r.score ?? "-")}
                  </td>
                  <td className="px-5 py-3 space-x-3">
                    <button type="button" onClick={() => openEdit(r)} className="text-xs text-blue-400 hover:underline cursor-pointer">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ tab: "results", id: String(r.id) })}
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "schedules" && (
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Season</th>
                <th className="px-5 py-3">Status Label</th>
                <th className="px-5 py-3">Notes</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {pagedList.map((s) => (
                <tr key={String(s.id)}>
                  <td className="px-5 py-3 text-neutral-300">{String(s.season ?? "-")}</td>
                  <td className="px-5 py-3 text-white font-medium">{String(s.status_label ?? s.title ?? "-")}</td>
                  <td className="px-5 py-3 text-neutral-300">{String(s.notes ?? "-")}</td>
                  <td className="px-5 py-3 space-x-3">
                    <button type="button" onClick={() => openEdit(s)} className="text-xs text-blue-400 hover:underline cursor-pointer">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ tab: "schedules", id: String(s.id) })}
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "matches" && (
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950/60 text-neutral-400 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Competition</th>
                <th className="px-5 py-3">Opponent</th>
                <th className="px-5 py-3">Venue</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {pagedList.map((m) => (
                <tr key={String(m.id)}>
                  <td className="px-5 py-3 text-white font-medium">{String(m.competition ?? "-")}</td>
                  <td className="px-5 py-3 text-neutral-300">{String(m.opponent ?? m.home_team ?? "-")}</td>
                  <td className="px-5 py-3 text-neutral-300">{String(m.venue ?? "-")}</td>
                  <td className="px-5 py-3 text-neutral-300 capitalize">{String(m.status ?? "-")}</td>
                  <td className="px-5 py-3 space-x-3">
                    <button type="button" onClick={() => openEdit(m)} className="text-xs text-blue-400 hover:underline cursor-pointer">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ tab: "matches", id: String(m.id) })}
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <Pagination page={page} totalItems={activeList.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      {modalOpen && (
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

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "results" && (
                <>
                  <input required type="number" placeholder="Season" value={form.season ?? ""} onChange={(e) => setForm({ ...form, season: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input required placeholder="Opponent" value={form.opponent ?? ""} onChange={(e) => setForm({ ...form, opponent: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <select value={form.outcome ?? "W"} onChange={(e) => setForm({ ...form, outcome: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white">
                    <option value="W">Win (W)</option>
                    <option value="D">Draw (D)</option>
                    <option value="L">Loss (L)</option>
                  </select>
                  <input required placeholder="Score (e.g. 2-1)" value={form.score ?? ""} onChange={(e) => setForm({ ...form, score: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input placeholder="Competition" value={form.competition ?? ""} onChange={(e) => setForm({ ...form, competition: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                </>
              )}

              {tab === "schedules" && (
                <>
                  <input required type="number" placeholder="Season (e.g. 2027)" value={form.season ?? ""} onChange={(e) => setForm({ ...form, season: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input required placeholder="Status Label (e.g. Fixtures TBA)" value={form.status_label ?? ""} onChange={(e) => setForm({ ...form, status_label: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <textarea rows={3} placeholder="Notes" value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                </>
              )}

              {tab === "matches" && (
                <>
                  <input required placeholder="Competition" value={form.competition ?? ""} onChange={(e) => setForm({ ...form, competition: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input required placeholder="Opponent" value={form.opponent ?? ""} onChange={(e) => setForm({ ...form, opponent: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input placeholder="Venue" value={form.venue ?? ""} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input placeholder="Kickoff (e.g. 2027-03-15 15:00)" value={form.kickoff_at ?? ""} onChange={(e) => setForm({ ...form, kickoff_at: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                  <input placeholder="Status (e.g. scheduled, completed)" value={form.status ?? ""} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white" />
                </>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg bg-neutral-800 px-4 py-2 text-sm text-neutral-300 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
                  {editingId ? "Update" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
