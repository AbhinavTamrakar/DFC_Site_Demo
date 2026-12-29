"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";

interface SocialLinks {
  facebook: string;
  instagram: string;
  twitter: string;
  youtube: string;
  tiktok: string;
}

export default function AdminSettingsPage() {
  const { token } = useAdminAuth();
  const [logoUrl, setLogoUrl] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactAddress, setContactAddress] = useState("");
  const [social, setSocial] = useState<SocialLinks>({
    facebook: "",
    instagram: "",
    twitter: "",
    youtube: "",
    tiktok: "",
  });
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!token) return;
    adminApi.getSettings(token).then((s) => {
      setLogoUrl(String(s.logo_url ?? ""));
      setFaviconUrl(String(s.favicon_url ?? ""));
      setContactEmail(String(s.contact_email ?? ""));
      setContactPhone(String(s.contact_phone ?? ""));
      setContactAddress(String(s.contact_address ?? ""));
      const links = (s.social_links ?? {}) as Partial<SocialLinks>;
      setSocial({
        facebook: links.facebook ?? "",
        instagram: links.instagram ?? "",
        twitter: links.twitter ?? "",
        youtube: links.youtube ?? "",
        tiktok: links.tiktok ?? "",
      });
    });
  }, [token]);

  async function handleUpload(e: ChangeEvent<HTMLInputElement>, type: "logo" | "favicon") {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadSettingFile(token, file, type);
      if (type === "logo") setLogoUrl(res.url);
      else setFaviconUrl(res.url);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaved(false);
    await adminApi.updateSettings(token, {
      logo_url: logoUrl || null,
      favicon_url: faviconUrl || null,
      contact_email: contactEmail || null,
      contact_phone: contactPhone || null,
      contact_address: contactAddress || null,
      social_links: social,
    });
    setSaved(true);
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Site Settings</h1>
        <p className="text-sm text-neutral-400 mt-1">Manage club logos, favicons, contact information, and social links.</p>
      </div>

      {saved && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Settings saved successfully.
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Logo URL</label>
            <input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white mb-2"
            />
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => handleUpload(e, "logo")}
              className="text-xs text-neutral-400"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Favicon URL</label>
            <input
              value={faviconUrl}
              onChange={(e) => setFaviconUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white mb-2"
            />
            <input
              type="file"
              accept="image/*,.ico"
              disabled={uploading}
              onChange={(e) => handleUpload(e, "favicon")}
              className="text-xs text-neutral-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Contact Email</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-neutral-400 mb-1">Contact Phone</label>
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs uppercase text-neutral-400 mb-1">Club Address</label>
          <input
            value={contactAddress}
            onChange={(e) => setContactAddress(e.target.value)}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Social Links</h2>
          {(["facebook", "instagram", "twitter", "youtube", "tiktok"] as const).map((key) => (
            <div key={key}>
              <label className="block text-xs uppercase text-neutral-400 mb-1">{key}</label>
              <input
                value={social[key]}
                onChange={(e) => setSocial({ ...social, [key]: e.target.value })}
                placeholder={`https://${key}.com/...`}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
              />
            </div>
          ))}
        </div>

        <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer">
          Save Settings
        </button>
      </form>
    </div>
  );
}
