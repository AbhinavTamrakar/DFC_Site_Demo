"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi } from "@/lib/admin/api";

type DashboardData = Awaited<ReturnType<typeof adminApi.getDashboard>>;

export default function AdminOverviewPage() {
  const { token } = useAdminAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    adminApi.getDashboard(token).then(setData).catch((e) => setError(e.message));
  }, [token]);

  if (error) return <div className="text-red-400 text-sm">{error}</div>;
  if (!data) return <div className="text-neutral-400 text-sm">Loading overview...</div>;

  const pages = [
    { title: "Home Page", desc: "Hero copy & shared section links", href: "/admin/home", stat: "Active" },
    { title: "Club Page", desc: "Profile, honours, milestones & sponsors", href: "/admin/club", stat: "Club Info" },
    { title: "Squad Page", desc: "Players & roster management", href: "/admin/squad", stat: `${data.counts.players} Players` },
    { title: "Fixtures Page", desc: "Matches, schedules & league results", href: "/admin/fixtures", stat: `${data.counts.matches} Matches` },
    { title: "News Page", desc: "Club news & announcements", href: "/admin/news", stat: `${data.counts.news} Articles` },
    { title: "Shop & Orders", desc: "Storefront products & customer orders", href: "/admin/shop", stat: `${data.counts.products} Products · ${data.counts.orders} Orders` },
    { title: "Contact Page", desc: "Contact details & message inbox", href: "/admin/contact", stat: `${data.counts.messages} Messages` },
    { title: "Site Settings", desc: "Logos, favicons & social links", href: "/admin/settings", stat: "Global" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Page-by-Page Admin Control</h1>
        <p className="text-sm text-neutral-400 mt-1">Select a public page below to manage its content.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {pages.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 hover:border-red-500/60 transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="text-base font-semibold text-white">{p.title}</div>
              <p className="text-xs text-neutral-400 mt-1">{p.desc}</p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="text-neutral-300 font-medium">{p.stat}</span>
              <span className="text-red-400">Manage →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
