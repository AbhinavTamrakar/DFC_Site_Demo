"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";
import { ImageDropzone } from "@/components/admin/ImageDropzone";

export default function AdminClubPage() {
  const { token } = useAdminAuth();
  const [tab, setTab] = useState<"profile" | "honours" | "milestones" | "sponsors" | "backers">("profile");

  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [honours, setHonours] = useState<Array<Record<string, unknown>>>([]);
  const [milestones, setMilestones] = useState<Array<Record<string, unknown>>>([]);
  const [sponsors, setSponsors] = useState<Array<Record<string, unknown>>>([]);
  const [backers, setBackers] = useState<Array<Record<string, unknown>>>([]);
  const [saved, setSaved] = useState(false);

  const [honourForm, setHonourForm] = useState({ title: "", year: "2025", competition: "Nepal Super League", note: "" });
  const [milestoneForm, setMilestoneForm] = useState({ year: "2021", title: "", description: "" });
  const [sponsorForm, setSponsorForm] = useState({ name: "", tier: "Principal", image_url: "" });
  const [backerForm, setBackerForm] = useState({ name: "", role: "Owner", image_url: "" });

  const load = useCallback(async () => {
    if (!token) return;
    const res = await adminApi.getClub(token);
    if (res.profile && typeof res.profile === "object") {
      setProfile(res.profile as Record<string, unknown>);
    }
    if (Array.isArray(res.honours)) setHonours(res.honours as Array<Record<string, unknown>>);
    if (Array.isArray(res.milestones)) setMilestones(res.milestones as Array<Record<string, unknown>>);
    if (Array.isArray(res.sponsors)) setSponsors(res.sponsors as Array<Record<string, unknown>>);
    if (Array.isArray(res.backers)) setBackers(res.backers as Array<Record<string, unknown>>);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaved(false);
    await adminApi.updateClubProfile(token, profile);
    setSaved(true);
  }

  async function handleAddSponsor(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    await adminApi.createSponsor(token, sponsorForm);
    setSponsorForm({ name: "", tier: "Principal", image_url: "" });
    await load();
  }

  async function handleAddBacker(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    await adminApi.createBacker(token, backerForm);
    setBackerForm({ name: "", role: "Owner", image_url: "" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Club Page Admin</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Controls /club and Home Section 7 (Behind the Scene: Sponsors & Owners/Backers).
          </p>
        </div>
        <div className="flex flex-wrap rounded-lg border border-neutral-800 bg-neutral-900 p-1">
          {(["profile", "honours", "milestones", "sponsors", "backers"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize cursor-pointer ${
                tab === t ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
              }`}
            >
              {t === "backers" ? "Owners / Backers" : t}
            </button>
          ))}
        </div>
      </div>

      {tab === "profile" && (
        <form onSubmit={handleProfileSubmit} className="max-w-3xl rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
          {saved && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              Club profile updated.
            </div>
          )}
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
      )}

      {tab === "honours" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!token) return;
              await adminApi.createHonour(token, { ...honourForm, year: Number(honourForm.year) });
              setHonourForm({ title: "", year: "2025", competition: "Nepal Super League", note: "" });
              await load();
            }}
            className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 grid grid-cols-1 md:grid-cols-4 gap-4"
          >
            <input
              required
              placeholder="Title (e.g. Runners-up)"
              value={honourForm.title}
              onChange={(e) => setHonourForm({ ...honourForm, title: e.target.value })}
              className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              type="number"
              placeholder="Year"
              value={honourForm.year}
              onChange={(e) => setHonourForm({ ...honourForm, year: e.target.value })}
              className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              placeholder="Competition"
              value={honourForm.competition}
              onChange={(e) => setHonourForm({ ...honourForm, competition: e.target.value })}
              className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
              Add Honour
            </button>
          </form>

          <div className="space-y-3">
            {honours.map((h) => (
              <div key={String(h.id)} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">{String(h.title)} ({String(h.year)})</div>
                  <div className="text-xs text-neutral-400">{String(h.competition ?? "")}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!token || !confirm("Delete this honour?")) return;
                    await adminApi.deleteHonour(token, String(h.id));
                    await load();
                  }}
                  className="text-xs text-red-400 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "milestones" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!token) return;
              await adminApi.createMilestone(token, { ...milestoneForm, year: Number(milestoneForm.year) });
              setMilestoneForm({ year: "2021", title: "", description: "" });
              await load();
            }}
            className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                type="number"
                placeholder="Year"
                value={milestoneForm.year}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, year: e.target.value })}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
              <input
                required
                placeholder="Milestone Title"
                value={milestoneForm.title}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="Description"
              value={milestoneForm.description}
              onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
              Add Milestone
            </button>
          </form>

          <div className="space-y-3">
            {milestones.map((m) => (
              <div key={String(m.id)} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-white">{String(m.year)} — {String(m.title)}</div>
                  <div className="text-xs text-neutral-400 mt-1">{String(m.description ?? "")}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!token || !confirm("Delete this milestone?")) return;
                    await adminApi.deleteMilestone(token, String(m.id));
                    await load();
                  }}
                  className="text-xs text-red-400 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "sponsors" && (
        <div className="space-y-6">
          <form onSubmit={handleAddSponsor} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                placeholder="Sponsor Name"
                value={sponsorForm.name}
                onChange={(e) => setSponsorForm({ ...sponsorForm, name: e.target.value })}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
              <input
                placeholder="Tier (e.g. Principal, Kit Partner)"
                value={sponsorForm.tier}
                onChange={(e) => setSponsorForm({ ...sponsorForm, tier: e.target.value })}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
            </div>
            {token && (
              <ImageDropzone
                token={token}
                folder="sponsors"
                label="Sponsor Logo"
                value={sponsorForm.image_url}
                onChange={(url) => setSponsorForm({ ...sponsorForm, image_url: url })}
              />
            )}
            <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
              Add Sponsor
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sponsors.map((s) => (
              <div key={String(s.id)} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {s.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={String(s.image_url)} alt={String(s.name)} className="h-12 w-12 object-contain rounded bg-white p-1" />
                  ) : null}
                  <div>
                    <div className="font-medium text-white">{String(s.name)}</div>
                    <div className="text-xs text-neutral-400">{String(s.tier ?? "")}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!token || !confirm("Delete this sponsor?")) return;
                    await adminApi.deleteSponsor(token, String(s.id));
                    await load();
                  }}
                  className="text-xs text-red-400 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "backers" && (
        <div className="space-y-6">
          <form onSubmit={handleAddBacker} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                placeholder="Owner / Backer Name"
                value={backerForm.name}
                onChange={(e) => setBackerForm({ ...backerForm, name: e.target.value })}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
              <input
                placeholder="Role (e.g. Owner, Co-Owner)"
                value={backerForm.role}
                onChange={(e) => setBackerForm({ ...backerForm, role: e.target.value })}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
            </div>
            {token && (
              <ImageDropzone
                token={token}
                folder="backers"
                label="Owner / Backer Photo"
                value={backerForm.image_url}
                onChange={(url) => setBackerForm({ ...backerForm, image_url: url })}
              />
            )}
            <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
              Add Owner / Backer
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {backers.map((b) => (
              <div key={String(b.id)} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {b.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={String(b.image_url)} alt={String(b.name)} className="h-12 w-12 object-cover rounded-full" />
                  ) : null}
                  <div>
                    <div className="font-medium text-white">{String(b.name)}</div>
                    <div className="text-xs text-neutral-400">{String(b.role ?? "")}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!token || !confirm("Delete this owner/backer?")) return;
                    await adminApi.deleteBacker(token, String(b.id));
                    await load();
                  }}
                  className="text-xs text-red-400 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
