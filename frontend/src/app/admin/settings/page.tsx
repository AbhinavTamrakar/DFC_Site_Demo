"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import { useAdminToast } from "@/components/admin/Toast";
import { useAdminAuth } from "@/lib/admin/auth";
import {
  adminApi,
  type AdminPaymentGateway,
  type AdminPaymentGatewayName,
  type AdminPaymentGatewayUpdate,
  type AdminSocialLinks,
} from "@/lib/admin/api";
import { useBranding } from "@/lib/branding/branding-context";
import { getErrorMessage } from "@/lib/services/errors";

interface GatewayDraft {
  enabled: boolean;
  mode: "sandbox" | "live";
  merchantCode: string;
  secretKey: string;
  clearSecret: boolean;
}

type SettingsTab = "site" | "payments";

const TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: "site", label: "Site Settings" },
  { id: "payments", label: "Payments" },
];

const GATEWAY_ORDER: AdminPaymentGatewayName[] = ["esewa", "khalti"];

const EMPTY_GATEWAY_DRAFT: GatewayDraft = {
  enabled: false,
  mode: "sandbox",
  merchantCode: "",
  secretKey: "",
  clearSecret: false,
};

const EMPTY_SOCIAL_LINKS: AdminSocialLinks = {
  facebook: "",
  instagram: "",
  twitter: "",
  youtube: "",
  tiktok: "",
};

const SOCIAL_FIELDS: Array<{
  key: keyof AdminSocialLinks;
  label: string;
  placeholder: string;
}> = [
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/dhangadhifc" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/dhangadhifc" },
  { key: "twitter", label: "X (Twitter)", placeholder: "https://x.com/dhangadhifc" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@dhangadhifc" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@dhangadhifc" },
];

function draftFromGateway(gateway: AdminPaymentGateway): GatewayDraft {
  return {
    enabled: gateway.enabled,
    mode: gateway.mode,
    merchantCode: gateway.merchant_code ?? "",
    secretKey: "",
    clearSecret: false,
  };
}

export default function AdminSettingsPage() {
  const { token } = useAdminAuth();
  const { showToast } = useAdminToast();
  const { refresh: refreshBranding } = useBranding();
  const [tab, setTab] = useState<SettingsTab>("site");

  // Site settings state
  const [logoUrl, setLogoUrl] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactAddress, setContactAddress] = useState("");
  const [social, setSocial] = useState<AdminSocialLinks>(EMPTY_SOCIAL_LINKS);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsLoadError, setSettingsLoadError] = useState<string | null>(null);
  const [settingsSaveError, setSettingsSaveError] = useState<string | null>(null);
  const [settingsReloadKey, setSettingsReloadKey] = useState(0);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saved, setSaved] = useState(false);

  // Payment gateways state
  const [gateways, setGateways] = useState<Record<AdminPaymentGatewayName, AdminPaymentGateway> | null>(null);
  const [gatewayDrafts, setGatewayDrafts] = useState<Record<AdminPaymentGatewayName, GatewayDraft>>({
    esewa: { ...EMPTY_GATEWAY_DRAFT },
    khalti: { ...EMPTY_GATEWAY_DRAFT },
  });
  const [gatewaysLoading, setGatewaysLoading] = useState(true);
  const [gatewaysError, setGatewaysError] = useState<string | null>(null);
  const [gatewaySaving, setGatewaySaving] = useState<AdminPaymentGatewayName | null>(null);
  const [gatewayMessages, setGatewayMessages] = useState<
    Partial<Record<AdminPaymentGatewayName, { type: "success" | "error"; text: string }>>
  >({});

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    adminApi
      .getSettings(token)
      .then((settings) => {
        if (cancelled) return;
        setLogoUrl(settings.logo_url ?? "");
        setFaviconUrl(settings.favicon_url ?? "");
        setContactEmail(settings.contact_email ?? "");
        setContactPhone(settings.contact_phone ?? "");
        setContactAddress(settings.contact_address ?? "");
        setSocial({
          facebook: settings.social_links?.facebook ?? "",
          instagram: settings.social_links?.instagram ?? "",
          twitter: settings.social_links?.twitter ?? "",
          youtube: settings.social_links?.youtube ?? "",
          tiktok: settings.social_links?.tiktok ?? "",
        });
        setSettingsLoadError(null);
        setSettingsLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setSettingsLoadError(getErrorMessage(error));
        setSettingsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, settingsReloadKey]);

  function retrySettingsLoad() {
    setSettingsLoading(true);
    setSettingsLoadError(null);
    setSettingsReloadKey((key) => key + 1);
  }

  const loadGateways = useCallback(async () => {
    if (!token) return;
    setGatewaysLoading(true);
    setGatewaysError(null);
    try {
      const res = await adminApi.getPaymentGateways(token);
      setGateways(res.gateways);
      setGatewayDrafts({
        esewa: draftFromGateway(res.gateways.esewa),
        khalti: draftFromGateway(res.gateways.khalti),
      });
    } catch (error: unknown) {
      setGatewaysError(getErrorMessage(error));
    } finally {
      setGatewaysLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (tab !== "payments" || !token || gateways) return;
    void loadGateways();
  }, [tab, token, gateways, loadGateways]);

  async function handleRemoveBranding(type: "logo" | "favicon") {
    if (!token) return;
    await adminApi.updateSettings(token, type === "logo" ? { logo_url: null } : { favicon_url: null });
    if (type === "logo") {
      setLogoUrl("");
      showToast("Logo removed.");
    } else {
      setFaviconUrl("");
      showToast("Favicon removed.");
    }
    setSaved(false);
    void refreshBranding();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || savingSettings) return;
    setSaved(false);
    setSettingsSaveError(null);
    setSavingSettings(true);
    try {
      await adminApi.updateSettings(token, {
        logo_url: logoUrl.trim() || null,
        favicon_url: faviconUrl.trim() || null,
        contact_email: contactEmail.trim() || null,
        contact_phone: contactPhone.trim() || null,
        contact_address: contactAddress.trim() || null,
        social_links: social,
      });
      setSaved(true);
      showToast("Settings saved.");
      void refreshBranding();
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      setSettingsSaveError(message);
      showToast(message, "error");
    } finally {
      setSavingSettings(false);
    }
  }

  function updateGatewayDraft(name: AdminPaymentGatewayName, patch: Partial<GatewayDraft>) {
    setGatewayDrafts((current) => ({ ...current, [name]: { ...current[name], ...patch } }));
  }

  async function handleGatewaySubmit(e: FormEvent, name: AdminPaymentGatewayName) {
    e.preventDefault();
    if (!token) return;
    const draft = gatewayDrafts[name];
    setGatewaySaving(name);
    setGatewayMessages((current) => ({ ...current, [name]: undefined }));

    const payload: AdminPaymentGatewayUpdate = {
      enabled: draft.enabled,
      mode: draft.mode,
      clear_secret: draft.clearSecret,
    };
    if (name === "esewa") {
      payload.merchant_code = draft.merchantCode.trim() || null;
    }
    const secret = draft.secretKey.trim();
    if (secret !== "") {
      payload.secret_key = secret;
    }

    try {
      const res = await adminApi.updatePaymentGateway(token, name, payload);
      setGateways((current) => (current ? { ...current, [name]: res.gateway } : current));
      setGatewayDrafts((current) => ({
        ...current,
        [name]: draftFromGateway(res.gateway),
      }));
      setGatewayMessages((current) => ({
        ...current,
        [name]: { type: "success", text: `${res.gateway.label} settings saved.` },
      }));
    } catch (error: unknown) {
      setGatewayMessages((current) => ({
        ...current,
        [name]: { type: "error", text: getErrorMessage(error) },
      }));
    } finally {
      setGatewaySaving(null);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Site Settings</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Manage club logos, favicons, contact information, social links, and payment gateways.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Settings sections"
        className="inline-flex rounded-xl border border-neutral-800 bg-neutral-900 p-1"
      >
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`settings-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`settings-panel-${id}`}
            onClick={() => setTab(id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium cursor-pointer transition-colors ${
              tab === id ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "site" ? (
        <div
          role="tabpanel"
          id="settings-panel-site"
          aria-labelledby="settings-tab-site"
          className="space-y-4"
        >
          {saved ? (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              Settings saved successfully.
            </div>
          ) : null}

          {settingsLoading ? (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 text-sm text-neutral-400">
              Loading site settings…
            </div>
          ) : settingsLoadError ? (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-300">
              <p>{settingsLoadError}</p>
              <button
                type="button"
                onClick={retrySettingsLoad}
                className="mt-3 rounded-lg bg-neutral-800 px-3 py-1.5 text-xs font-medium text-white cursor-pointer hover:bg-neutral-700"
              >
                Try again
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-6"
            >
              {settingsSaveError ? (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {settingsSaveError}
                </div>
              ) : null}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {token ? (
                  <ImageDropzone
                    label="Club logo"
                    value={logoUrl}
                    onChange={(url) => {
                      setLogoUrl(url);
                      setSaved(false);
                      showToast("Logo updated.");
                      void refreshBranding();
                    }}
                    onRemove={() => handleRemoveBranding("logo")}
                    uploadFile={async (file) => {
                      if (!token) throw new Error("Not signed in.");
                      const res = await adminApi.uploadSettingFile(token, file, "logo");
                      return res.url;
                    }}
                    fit="contain"
                    previewClassName="h-24 w-40"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    maxSizeMb={2}
                  />
                ) : null}

                {token ? (
                  <ImageDropzone
                    label="Favicon"
                    value={faviconUrl}
                    onChange={(url) => {
                      setFaviconUrl(url);
                      setSaved(false);
                      showToast("Favicon updated.");
                      void refreshBranding();
                    }}
                    onRemove={() => handleRemoveBranding("favicon")}
                    uploadFile={async (file) => {
                      if (!token) throw new Error("Not signed in.");
                      const res = await adminApi.uploadSettingFile(token, file, "favicon");
                      return res.url;
                    }}
                    fit="contain"
                    previewClassName="h-24 w-24"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,.ico"
                    maxSizeMb={2}                    
                  />
                ) : null}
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
                <div>
                  <h2 className="text-sm font-semibold text-white">Social Links</h2>
                  <p className="mt-1 text-xs text-neutral-500">
                    Add a full profile link to show that platform&apos;s icon in the public footer.
                    Leave a field blank to hide it.
                  </p>
                </div>
                {SOCIAL_FIELDS.map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs uppercase text-neutral-400 mb-1">{label}</label>
                    <input
                      type="url"
                      inputMode="url"
                      value={social[key]}
                      onChange={(e) => setSocial({ ...social, [key]: e.target.value })}
                      placeholder={placeholder}
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? "Saving…" : "Save Settings"}
              </button>
            </form>
          )}
        </div>
      ) : (
        <div
          role="tabpanel"
          id="settings-panel-payments"
          aria-labelledby="settings-tab-payments"
        >
          <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Payment Gateways</h2>
              <p className="mt-1 text-sm text-neutral-400">
                Connect eSewa and Khalti for online checkout. Credentials are encrypted at rest and
                secrets are never shown again. Leave the secret blank to keep the saved key. Online
                methods stay disabled at checkout until their credentials are saved.
              </p>
            </div>

            {gatewaysLoading && !gateways ? (
              <p className="text-sm text-neutral-400">Loading gateway settings…</p>
            ) : null}

            {gatewaysError ? (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                <p>{gatewaysError}</p>
                <button
                  type="button"
                  onClick={() => void loadGateways()}
                  disabled={gatewaysLoading}
                  className="mt-3 rounded-lg bg-neutral-800 px-3 py-1.5 text-xs font-medium text-white cursor-pointer hover:bg-neutral-700 disabled:opacity-50"
                >
                  {gatewaysLoading ? "Retrying…" : "Try again"}
                </button>
              </div>
            ) : null}

            {gateways
              ? GATEWAY_ORDER.map((name) => {
                  const gateway = gateways[name];
                  const draft = gatewayDrafts[name];
                  const saving = gatewaySaving === name;
                  const message = gatewayMessages[name];

                  return (
                    <form
                      key={name}
                      onSubmit={(e) => handleGatewaySubmit(e, name)}
                      className="rounded-lg border border-neutral-800 bg-neutral-950/50 p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-white">{gateway.label}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              gateway.enabled
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-neutral-800 text-neutral-400"
                            }`}
                          >
                            {gateway.enabled ? "Enabled" : "Disabled"}
                          </span>
                          {gateway.enabled ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                gateway.mode === "live"
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-sky-500/15 text-sky-300"
                              }`}
                            >
                              {gateway.mode === "live" ? "Live" : "Sandbox"}
                            </span>
                          ) : null}
                        </div>
                        <label className="flex items-center gap-2 text-sm text-neutral-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.enabled}
                            onChange={(e) => updateGatewayDraft(name, { enabled: e.target.checked })}
                            className="h-4 w-4 accent-red-600"
                          />
                          Enable at checkout
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-xs uppercase text-neutral-400 mb-1">Mode</label>
                          <select
                            value={draft.mode}
                            onChange={(e) =>
                              updateGatewayDraft(name, {
                                mode: e.target.value === "live" ? "live" : "sandbox",
                              })
                            }
                            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                          >
                            <option value="sandbox">Sandbox (test)</option>
                            <option value="live">Live</option>
                          </select>
                          {draft.mode === "live" ? (
                            <p className="mt-1.5 text-xs text-amber-300">
                              Live mode charges real customers.
                            </p>
                          ) : null}
                        </div>

                        {name === "esewa" ? (
                          <div>
                            <label className="block text-xs uppercase text-neutral-400 mb-1">
                              eSewa product code (merchant code)
                            </label>
                            <input
                              value={draft.merchantCode}
                              onChange={(e) =>
                                updateGatewayDraft(name, { merchantCode: e.target.value })
                              }
                              placeholder="e.g. EPAYTEST in sandbox"
                              autoComplete="off"
                              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-xs uppercase text-neutral-400 mb-1">
                              Callback URL
                            </label>
                            <input
                              readOnly
                              value={gateway.callback_url}
                              onFocus={(e) => e.currentTarget.select()}
                              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-300"
                            />
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs uppercase text-neutral-400 mb-1">
                          Secret key{" "}
                          {gateway.secret_key_configured ? (
                            <span className="text-emerald-400 normal-case">· saved</span>
                          ) : (
                            <span className="text-neutral-500 normal-case">· not set</span>
                          )}
                        </label>
                        <input
                          type="password"
                          value={draft.secretKey}
                          onChange={(e) => updateGatewayDraft(name, { secretKey: e.target.value })}
                          disabled={draft.clearSecret}
                          placeholder={
                            gateway.secret_key_configured
                              ? "Leave blank to keep the saved secret"
                              : `Enter ${gateway.label} secret key`
                          }
                          autoComplete="new-password"
                          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white disabled:opacity-50"
                        />
                        <p className="mt-1 text-xs text-neutral-500">
                          {name === "esewa"
                            ? "Used to sign eSewa requests and verify its callbacks."
                            : "Used to initiate Khalti payments and verify their status."}
                        </p>
                        {gateway.secret_key_configured ? (
                          <label className="mt-2 flex items-center gap-2 text-xs text-neutral-400 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.clearSecret}
                              onChange={(e) =>
                                updateGatewayDraft(name, {
                                  clearSecret: e.target.checked,
                                  secretKey: e.target.checked ? "" : draft.secretKey,
                                })
                              }
                              className="h-3.5 w-3.5 accent-red-600"
                            />
                            Clear the saved secret key
                          </label>
                        ) : null}
                      </div>

                      {name === "esewa" ? (
                        <div>
                          <label className="block text-xs uppercase text-neutral-400 mb-1">
                            Callback URL (configure in eSewa merchant settings)
                          </label>
                          <input
                            readOnly
                            value={gateway.callback_url}
                            onFocus={(e) => e.currentTarget.select()}
                            className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-neutral-300"
                          />
                        </div>
                      ) : null}

                      {message ? (
                        <div
                          className={`rounded-lg border px-4 py-3 text-sm ${
                            message.type === "success"
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                              : "border-red-500/40 bg-red-500/10 text-red-300"
                          }`}
                        >
                          {message.text}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={saving}
                          className="rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
                        >
                          {saving ? "Saving…" : `Save ${gateway.label} settings`}
                        </button>
                        {gateway.updated_at ? (
                          <span className="text-xs text-neutral-500">
                            Last updated {new Date(gateway.updated_at).toLocaleString()}
                          </span>
                        ) : null}
                      </div>
                    </form>
                  );
                })
              : null}
          </section>
        </div>
      )}
    </div>
  );
}
