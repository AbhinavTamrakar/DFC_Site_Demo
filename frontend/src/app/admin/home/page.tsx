"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";
import { ImageDropzone } from "@/components/admin/ImageDropzone";

export default function AdminHomePage() {
  const { token } = useAdminAuth();
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!token) return;
    adminApi.getClub(token).then((res) => {
      if (res.profile && typeof res.profile === "object") {
        setProfile(res.profile as Record<string, unknown>);
      }
    });
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaved(false);
    await adminApi.updateClubProfile(token, profile);
    setSaved(true);
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Home Page Admin</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Manage the Home page hero banner, copy, and jump to shared sections displayed on Home.
        </p>
      </div>

      {saved && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Home hero & club details updated.
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Section 1: Hero Banner</h2>
        {token && (
          <ImageDropzone
            token={token}
            folder="hero"
            label="Hero Banner Image"
            value={String(profile.hero_image_url ?? "")}
            onChange={(url) => setProfile({ ...profile, hero_image_url: url })}
          />
        )}
        <div>
          <label className="block text-xs uppercase text-neutral-400 mb-1">Hero Summary</label>
          <textarea
            rows={3}
            value={String(profile.summary ?? "")}
            onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Club Name</label>
            <input
              value={String(profile.name ?? "")}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Founded Year</label>
            <input
              type="number"
              value={String(profile.founded_year ?? "")}
              onChange={(e) => setProfile({ ...profile, founded_year: Number(e.target.value) })}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>
        <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
          Save Hero Banner
        </button>
      </form>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-3">
        <h2 className="text-base font-semibold text-white">Shared Sections on Home Page</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <Link href="/admin/fixtures" className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm text-neutral-200 hover:border-red-500/60">
            Sec 2: Results →
          </Link>
          <Link href="/admin/squad" className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm text-neutral-200 hover:border-red-500/60">
            Sec 3–4: Squad →
          </Link>
          <Link href="/admin/news" className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm text-neutral-200 hover:border-red-500/60">
            Sec 6: News →
          </Link>
          <Link href="/admin/club" className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm text-neutral-200 hover:border-red-500/60">
            Sec 7: Sponsors & Owners →
          </Link>
        </div>
      </div>
    </div>
  );
}
