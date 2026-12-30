"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Eye,
  Package,
  ShoppingBag,
  TrendingUp,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useAdminAuth } from "@/lib/admin/auth";
import { adminApi, type DashboardAnalyticsDay, type DashboardStockStatus } from "@/lib/admin/api";

type DashboardData = Awaited<ReturnType<typeof adminApi.getDashboard>>;

const numberFormat = new Intl.NumberFormat("en-US");

const STOCK_LABELS: Record<DashboardStockStatus, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};

const STOCK_BADGE_CLASSES: Record<DashboardStockStatus, string> = {
  in_stock: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  low_stock: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  out_of_stock: "border-red-500/30 bg-red-500/10 text-red-400",
};

function formatNumber(value: number): string {
  return numberFormat.format(value);
}

function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatOrderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminOverviewPage() {
  const { token } = useAdminAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let active = true;
    adminApi
      .getDashboard(token)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (error) return <div className="text-red-400 text-sm">{error}</div>;
  if (!data) return <div className="text-neutral-400 text-sm">Loading overview...</div>;

  const { analytics, shop, counts, recent_orders: recentOrders } = data;

  const pages = [
    { title: "Home Page", desc: "Hero copy & shared section links", href: "/admin/home", stat: "Active" },
    { title: "Club Page", desc: "Profile, honours, milestones & sponsors", href: "/admin/club", stat: "Club Info" },
    { title: "Squad Page", desc: "Players & roster management", href: "/admin/squad", stat: `${counts.players} Players` },
    { title: "Fixtures Page", desc: "Matches, schedules & league results", href: "/admin/fixtures", stat: `${counts.matches} Matches` },
    { title: "News Page", desc: "Club news & announcements", href: "/admin/news", stat: `${counts.news} Articles` },
    { title: "Shop & Orders", desc: "Storefront products & customer orders", href: "/admin/shop", stat: `${counts.products} Products · ${counts.orders} Orders` },
    { title: "Contact Page", desc: "Contact details & message inbox", href: "/admin/contact", stat: `${counts.messages} Messages` },
    { title: "Site Settings", desc: "Logos, favicons & social links", href: "/admin/settings", stat: "Global" },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Website traffic, shop orders and stock at a glance.
        </p>
      </div>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-red-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Website traffic</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total page views" value={formatNumber(analytics.total_views)} hint="All public pages" icon={Eye} />
          <StatCard label="Unique visitors" value={formatNumber(analytics.unique_visitors)} hint="Anonymous visitor count" icon={Users} />
          <StatCard label="Today's views" value={formatNumber(analytics.today_views)} hint="Since midnight Nepal time" icon={CalendarDays} />
          <StatCard label="Shop page views" value={formatNumber(analytics.shop_views)} hint="Views under /shop" icon={ShoppingBag} />
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Traffic flow</h3>
              <p className="mt-0.5 text-xs text-neutral-400">
                Daily page views over the last {analytics.daily.length} days
              </p>
            </div>
            <p className="text-[11px] text-neutral-500">Hover a bar to see visitors</p>
          </div>
          <TrafficBarChart daily={analytics.daily} />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-red-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Shop &amp; orders</h2>
          </div>
          <Link href="/admin/shop" className="text-xs text-red-400 transition-colors hover:text-red-300">
            Manage shop →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total orders"
            value={formatNumber(shop.total_orders)}
            hint={`${formatNumber(shop.orders_today)} today · ${formatNumber(shop.orders_last_7_days)} in last 7 days`}
            icon={ShoppingBag}
          />
          <StatCard
            label="Items bought"
            value={formatNumber(shop.items_bought)}
            hint="Units sold, excluding cancelled orders"
            icon={TrendingUp}
          />
          <StatCard
            label="Revenue"
            value={`Rs ${formatNumber(shop.revenue)}`}
            hint="Excludes cancelled orders"
            icon={TrendingUp}
          />
          <StatCard
            label="Pending orders"
            value={formatNumber(shop.pending_orders)}
            hint={`${formatNumber(shop.cancelled_orders)} cancelled`}
            icon={TriangleAlert}
          />
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 px-5 py-4">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-neutral-400" />
              <div>
                <h3 className="text-base font-semibold text-white">Product stock</h3>
                <p className="mt-0.5 text-xs text-neutral-400">Stock and units bought per item</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-full border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-neutral-300">
                {formatNumber(shop.total_products)} products
              </span>
              <span className="rounded-full border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-neutral-300">
                {formatNumber(shop.total_stock_units)} units in stock
              </span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-400">
                {formatNumber(shop.low_stock_products)} low stock
              </span>
              <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-red-400">
                {formatNumber(shop.out_of_stock_products)} out of stock
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950/60 text-xs uppercase text-neutral-400">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Bought</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {shop.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-6 text-center text-neutral-500">
                      No products yet.
                    </td>
                  </tr>
                ) : (
                  shop.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-3">
                        <div className="font-medium text-white">{item.name}</div>
                        <div className="text-xs text-neutral-500">/{item.slug}</div>
                      </td>
                      <td className="px-5 py-3 capitalize text-neutral-300">{item.category}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-neutral-200">Rs {formatNumber(item.price)}</td>
                      <td className="px-5 py-3 text-neutral-200">{formatNumber(item.units_bought)}</td>
                      <td className="px-5 py-3 font-semibold text-white">{formatNumber(item.stock)}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${STOCK_BADGE_CLASSES[item.status]}`}
                        >
                          {STOCK_LABELS[item.status]}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900">
          <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
            <h3 className="text-base font-semibold text-white">Recent orders</h3>
            <Link href="/admin/shop" className="text-xs text-red-400 transition-colors hover:text-red-300">
              View all →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="px-5 py-6 text-sm text-neutral-500">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-950/60 text-xs uppercase text-neutral-400">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800">
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-white">{order.order_number}</td>
                      <td className="px-5 py-3">
                        <div className="text-neutral-200">{order.customer_name}</div>
                        <div className="text-xs text-neutral-500">{order.customer_email}</div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-neutral-200">Rs {formatNumber(order.total_npr)}</td>
                      <td className="px-5 py-3 capitalize text-neutral-300">{order.status}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-neutral-400">{formatOrderDate(order.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Page-by-Page Admin Control</h2>
          <p className="mt-1 text-sm text-neutral-400">Select a public page below to manage its content.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {pages.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-5 transition-colors hover:border-red-500/60"
            >
              <div>
                <div className="text-base font-semibold text-white">{p.title}</div>
                <p className="mt-1 text-xs text-neutral-400">{p.desc}</p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-300">{p.stat}</span>
                <span className="text-red-400">Manage →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold text-white">{value}</p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-[11px] leading-snug text-neutral-500">{hint}</p>
    </div>
  );
}

function TrafficBarChart({ daily }: { daily: DashboardAnalyticsDay[] }) {
  const maxViews = Math.max(1, ...daily.map((day) => day.views));

  return (
    <div className="mt-6">
      {daily.length === 0 ? (
        <p className="py-10 text-center text-sm text-neutral-500">No traffic data yet.</p>
      ) : (
        <div
          className="flex items-end gap-1.5 sm:gap-2"
          role="img"
          aria-label={`Daily page views for the last ${daily.length} days`}
        >
          {daily.map((day) => {
            const height = day.views === 0 ? 0 : Math.max(6, (day.views / maxViews) * 100);

            return (
              <div key={day.date} className="group relative flex min-w-0 flex-1 flex-col items-center gap-2">
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-[11px] text-neutral-200 shadow-xl group-hover:block">
                  <span className="block font-semibold text-white">{formatDate(day.date)}</span>
                  <span className="block text-neutral-400">
                    {formatNumber(day.views)} views · {formatNumber(day.visitors)} visitors
                  </span>
                </div>

                <div className="flex h-40 w-full items-end justify-center">
                  <div
                    title={`${formatDate(day.date)}: ${formatNumber(day.views)} views, ${formatNumber(day.visitors)} visitors`}
                    className={`w-full max-w-[26px] rounded-t-sm transition-colors ${
                      day.views > 0 ? "bg-red-500 group-hover:bg-red-400" : "bg-neutral-800"
                    }`}
                    style={{ height: `${height}%`, minHeight: "2px" }}
                  />
                </div>
                <span className="text-[10px] text-neutral-500 sm:text-[11px]">{day.date.slice(-2)}</span>
              </div>
            );
          })}
        </div>
      )}

      {daily.length > 0 && (
        <div className="mt-4 flex items-center justify-between text-[11px] text-neutral-500">
          <span>{formatDate(daily[0].date)}</span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-red-500" />
            Page views
          </span>
          <span>{formatDate(daily[daily.length - 1].date)}</span>
        </div>
      )}
    </div>
  );
}
