"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";

export default function AdminContactPage() {
  const { token } = useAdminAuth();
  const [messages, setMessages] = useState<Array<Record<string, unknown>>>([]);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    const [msgs, settings] = await Promise.all([
      adminApi.getMessages(token),
      adminApi.getSettings(token),
    ]);
    setMessages(msgs);
    setEmail(String(settings.contact_email ?? ""));
    setPhone(String(settings.contact_phone ?? ""));
    setAddress(String(settings.contact_address ?? ""));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveInfo(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaved(false);
    await adminApi.updateSettings(token, {
      contact_email: email || null,
      contact_phone: phone || null,
      contact_address: address || null,
    });
    setSaved(true);
  }

  async function handleDelete(id: number) {
    if (!token || !confirm("Delete this message?")) return;
    await adminApi.deleteMessage(token, id);
    await load();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Contact Page Admin</h1>
        <p className="text-sm text-neutral-400 mt-1">Manage /contact details and view submitted messages.</p>
      </div>

      {saved && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Contact information updated.
        </div>
      )}

      <form onSubmit={handleSaveInfo} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs uppercase text-neutral-400 mb-1">Contact Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs uppercase text-neutral-400 mb-1">Contact Phone</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs uppercase text-neutral-400 mb-1">Club Address</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-3">
          <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
            Save Contact Info
          </button>
        </div>
      </form>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Inbox ({messages.length})</h2>
        {messages.length === 0 ? (
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 text-sm text-neutral-500">
            No messages yet.
          </div>
        ) : (
          messages.map((m) => (
            <div key={String(m.id)} className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 flex justify-between gap-4">
              <div>
                <div className="font-semibold text-white">{String(m.name ?? "Anonymous")}</div>
                <div className="text-xs text-neutral-400">{String(m.email ?? "")}</div>
                <p className="text-sm text-neutral-300 mt-2 whitespace-pre-wrap">{String(m.message ?? "")}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(Number(m.id))}
                className="text-xs text-red-400 hover:underline self-start cursor-pointer"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
