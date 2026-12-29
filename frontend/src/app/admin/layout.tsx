"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Home,
  Shield,
  Users,
  Trophy,
  Newspaper,
  ShoppingBag,
  Mail,
  Settings,
  LogOut,
} from "lucide-react";
import { AdminAuthProvider, useAdminAuth } from "@/lib/admin/auth";
import { AdminToastProvider } from "@/components/admin/Toast";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/home", label: "Home Page", icon: Home },
  { href: "/admin/club", label: "Club Page", icon: Shield },
  { href: "/admin/squad", label: "Squad Page", icon: Users },
  { href: "/admin/fixtures", label: "Fixtures Page", icon: Trophy },
  { href: "/admin/news", label: "News Page", icon: Newspaper },
  { href: "/admin/shop", label: "Shop & Orders", icon: ShoppingBag },
  { href: "/admin/contact", label: "Contact Page", icon: Mail },
  { href: "/admin/settings", label: "Site Settings", icon: Settings },
];

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, logout } = useAdminAuth();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-300">
        <div className="text-sm tracking-wide uppercase">Verifying admin session...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-neutral-950 text-neutral-100">
      <aside className="w-64 shrink-0 border-r border-neutral-800 bg-neutral-900/60 flex flex-col">
        <div className="px-6 py-5 border-b border-neutral-800">
          <Link href="/admin" className="text-lg font-bold tracking-wider uppercase text-white">
            Dhangadhi FC
          </Link>
          <p className="text-xs text-neutral-400 mt-0.5">Admin Portal</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-red-600 text-white"
                    : "text-neutral-300 hover:bg-neutral-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-800">
          <div className="text-xs text-neutral-400 truncate mb-3">{user.email}</div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-8 overflow-y-auto">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthProvider>
      <AdminToastProvider>
        <AdminShell>{children}</AdminShell>
      </AdminToastProvider>
    </AdminAuthProvider>
  );
}
