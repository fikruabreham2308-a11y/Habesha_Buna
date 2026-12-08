"use client";
import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, CalendarHeart, ShoppingBag, Users, Megaphone,
  Settings, ArrowLeft, Sun, Moon, Wallet,
} from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cx } from "@/lib/format";
import { JebenaIcon } from "@/components/ui";
import type { SessionUser } from "@/lib/auth";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/packages", label: "Ceremony Packages", icon: CalendarHeart },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarHeart },
  { href: "/admin/payments", label: "Payments", icon: Wallet },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/marketing", label: "Marketing & Reviews", icon: Megaphone },
  { href: "/admin/settings", label: "Business Settings", icon: Settings },
];

export function AdminShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-[var(--line)] bg-[var(--card)] lg:flex">
        <div className="flex items-center gap-2.5 border-b border-[var(--line)] px-5 py-5">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--espresso)] text-[var(--gold)] dark:bg-[var(--gold)] dark:text-[#241a0e]">
            <JebenaIcon className="h-5 w-5" />
          </span>
          <div className="leading-none">
            <p className="font-display text-[16px] font-bold">Habesha Buna</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--gold)]">Admin Console</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cx(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors",
                isActive(n.href)
                  ? "bg-[var(--gold-soft)] text-[var(--ink)]"
                  : "text-[var(--muted)] hover:bg-[var(--bg2)] hover:text-[var(--ink)]",
              )}
            >
              <n.icon className={cx("h-4.5 w-4.5", isActive(n.href) && "text-[var(--gold)]")} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-[var(--line)] p-4">
          <p className="truncate text-sm font-bold">{user.name}</p>
          <p className="truncate text-xs text-[var(--muted)]">{user.email}</p>
          <Link href="/" className="mt-3 flex items-center gap-2 text-xs font-bold text-[var(--gold)] hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to website
          </Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-8">
            <Link href="/admin" className="flex items-center gap-2 lg:hidden">
              <JebenaIcon className="h-5 w-5 text-[var(--gold)]" />
              <span className="font-display text-[15px] font-bold">Admin</span>
            </Link>
            <p className="hidden text-sm font-semibold text-[var(--muted)] lg:block">
              Single-business console · ceremonies & coffee orders
            </p>
            <div className="flex items-center gap-2">
              <button onClick={toggle} className="grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--bg2)]" aria-label="Toggle theme">
                {theme === "dark" ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
              </button>
              <Link href="/" className="btn-outline !px-3.5 !py-1.5 text-xs">
                <ArrowLeft className="h-3.5 w-3.5" /> Website
              </Link>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold",
                  isActive(n.href) ? "bg-[var(--gold)] text-[#241a0e]" : "bg-[var(--bg2)] text-[var(--muted)]",
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}