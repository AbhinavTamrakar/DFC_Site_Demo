"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Download, Plus, Search, UploadCloud, X } from "lucide-react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import { Pagination } from "@/components/admin/Pagination";
import { useAdminToast } from "@/components/admin/Toast";

type SquadTab = "players" | "staff";

const ROLES = ["Marquee", "City star", "Player", "Squad", "Coach", "Staff"];
const STAFF_ROLES = ["Coach", "Staff"];
const CSV_HEADERS = ["name", "role", "position", "birth_year", "birthplace", "sort_order", "image_url"] as const;

const TAB_CONFIG: Record<
  SquadTab,
  {
    label: string;
    defaultRole: string;
    allowedRoles: readonly string[];
    filenamePrefix: string;
  }
> = {
  players: {
    label: "players",
    defaultRole: "Player",
    allowedRoles: ["Marquee", "City star", "Player", "Squad"],
    filenamePrefix: "players",
  },
  staff: {
    label: "coaches",
    defaultRole: "Coach",
    allowedRoles: STAFF_ROLES,
    filenamePrefix: "coaches",
  },
};

const TEMPLATE_ROWS: Record<SquadTab, Record<(typeof CSV_HEADERS)[number], string>> = {
  players: {
    name: "New Player",
    role: "Player",
    position: "Forward",
    birth_year: "2000",
    birthplace: "Dhangadhi, Nepal",
    sort_order: "23",
    image_url: "",
  },
  staff: {
    name: "New Coach",
    role: "Coach",
    position: "Head Coach",
    birth_year: "",
    birthplace: "",
    sort_order: "1",
    image_url: "",
  },
};

const EMPTY_FORM = {
  name: "",
  role: "Player",
  position: "Forward",
  birth_year: "",
  birthplace: "",
  sort_order: "0",
  image_url: "",
};

function isStaffRole(role: unknown): boolean {
  return STAFF_ROLES.includes(String(role ?? ""));
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && field === "") {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }

  return rows;
}

function escapeCsvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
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

function todayFileStamp(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function AdminSquadPage() {
  const { token } = useAdminAuth();
  const { showToast } = useAdminToast();
  const [players, setPlayers] = useState<Array<Record<string, unknown>>>([]);
  const [tab, setTab] = useState<SquadTab>("players");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [draggingFile, setDraggingFile] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const PAGE_SIZE = 10;
  const config = TAB_CONFIG[tab];

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setPlayers(await adminApi.getPlayers(token));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load squad", "error");
    }
  }, [token, showToast]);

  useEffect(() => {
    if (!token) return;
    let active = true;

    adminApi
      .getPlayers(token)
      .then((data) => {
        if (active) setPlayers(data);
      })
      .catch((err: unknown) => {
        if (active) showToast(err instanceof Error ? err.message : "Failed to load squad", "error");
      });

    return () => {
      active = false;
    };
  }, [token, showToast]);

  const tabPlayers = players.filter((p) => {
    const isStaff = isStaffRole(p.role);
    return tab === "staff" ? isStaff : !isStaff;
  });

  function switchTab(next: SquadTab) {
    setTab(next);
    setPage(1);
    setModalOpen(false);
    setDraggingFile(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function downloadTemplate() {
    downloadCsv(`${config.filenamePrefix}-template.csv`, [
      [...CSV_HEADERS],
      CSV_HEADERS.map((header) => TEMPLATE_ROWS[tab][header]),
    ]);
  }

  function exportRecords() {
    downloadCsv(`${config.filenamePrefix}-export-${todayFileStamp()}.csv`, [
      [...CSV_HEADERS],
      ...tabPlayers.map((player) => CSV_HEADERS.map((header) => String(player[header] ?? ""))),
    ]);
    showToast(`Exported ${tabPlayers.length} ${config.label} record(s).`);
  }

  async function handleImportFile(file: File) {
    if (!token) return;
    if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
      showToast("Please upload a .csv file.", "error");
      return;
    }

    setImporting(true);
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) {
        showToast("File must contain a header row and at least one data row.", "error");
        return;
      }

      const headers = rows[0].map((header) => header.trim().toLowerCase());
      if (!headers.includes("name")) {
        showToast('CSV is missing the required "name" column.', "error");
        return;
      }

      let imported = 0;
      const errors: string[] = [];

      for (let i = 1; i < rows.length; i++) {
        const record: Record<string, string> = {};
        headers.forEach((header, index) => {
          record[header] = (rows[i][index] ?? "").trim();
        });

        const rowNumber = i + 1;
        const name = record.name ?? "";
        if (!name) {
          errors.push(`Row ${rowNumber}: name is required`);
          continue;
        }

        const rawRole = record.role ?? "";
        let role = config.defaultRole;
        if (rawRole) {
          const canonicalRole = ROLES.find((candidate) => candidate.toLowerCase() === rawRole.toLowerCase());
          if (!canonicalRole) {
            errors.push(`Row ${rowNumber}: unknown role "${rawRole}"`);
            continue;
          }
          if (!config.allowedRoles.includes(canonicalRole)) {
            errors.push(`Row ${rowNumber}: role "${canonicalRole}" is not allowed in ${config.label}`);
            continue;
          }
          role = canonicalRole;
        }

        const rawBirthYear = record.birth_year ?? "";
        let birthYear: number | null = null;
        if (rawBirthYear) {
          if (!/^\d+$/.test(rawBirthYear)) {
            errors.push(`Row ${rowNumber}: birth_year must be a number`);
            continue;
          }
          birthYear = Number(rawBirthYear);
          if (birthYear < 1950 || birthYear > 2015) {
            errors.push(`Row ${rowNumber}: birth_year must be between 1950 and 2015`);
            continue;
          }
        }

        const rawSortOrder = record.sort_order ?? "";
        let sortOrder = 0;
        if (rawSortOrder) {
          if (!/^\d+$/.test(rawSortOrder)) {
            errors.push(`Row ${rowNumber}: sort_order must be a non-negative number`);
            continue;
          }
          sortOrder = Number(rawSortOrder);
        }

        try {
          await adminApi.createPlayer(token, {
            name,
            role,
            position: record.position || null,
            birth_year: birthYear,
            birthplace: record.birthplace || null,
            sort_order: sortOrder,
            image_url: record.image_url || null,
          });
          imported++;
        } catch (err) {
          errors.push(`Row ${rowNumber}: ${err instanceof Error ? err.message : "Save failed"}`);
        }
      }

      if (imported > 0) showToast(`Imported ${imported} ${config.label} record(s).`);
      if (errors.length > 0) {
        const preview = errors.slice(0, 3).join(" | ");
        const more = errors.length > 3 ? ` (+${errors.length - 3} more)` : "";
        showToast(`${errors.length} row(s) skipped: ${preview}${more}`, "error");
      }
      if (imported === 0 && errors.length === 0) {
        showToast("No rows to import.", "error");
      }
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Import failed", "error");
    } finally {
      setImporting(false);
    }
  }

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
      await adminApi.updatePlayer(token, editingId, payload);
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
    await adminApi.deletePlayer(token, id);
    await load();
  }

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
              onClick={() => switchTab("players")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
                tab === "players" ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              Players
            </button>
            <button
              type="button"
              onClick={() => switchTab("staff")}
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
              placeholder={`Search ${config.label}...`}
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
              ? `Importing ${config.label}...`
              : `Drag & drop CSV file here to import ${config.label}, or click to browse`}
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 px-3 py-2 text-sm font-medium text-neutral-200 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {config.label === "players" ? "Player template" : "Coach template"}
          </button>
          <button
            type="button"
            onClick={exportRecords}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 px-3 py-2 text-sm font-medium text-neutral-200 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export {config.label}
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
                  No {config.label} found.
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
