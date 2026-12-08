"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingBag, Menu, X, Sun, Moon, Bell, User, LogOut,
  LayoutDashboard, ChevronDown, Languages, Package, CalendarHeart,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { cx, fmtDateTime, etb } from "@/lib/format";
import type { Notification } from "@/lib/types";
import { JebenaIcon, Img } from "@/components/ui";

function NotificationBell() {
  const { user } = useAuth();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const load = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) setItems(await res.json());
    } catch {}
  };
  useEffect(() => {
    if (!user) return;
    load();
    const iv = setInterval(load, 60_000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  if (!user) return null;
  const unread = items.filter((n) => !n.read).length;
  const markAll = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };
  return (
    <div className="relative">
      <button
        onClick={() => { setOpen(!open); if (!open) load(); }}
        className="relative grid h-10 w-10 place-items-center rounded-full text-[var(--ink)] hover:bg-[var(--bg2)]"
        aria-label={t("notifications")}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <p className="text-sm font-bold">{t("notifications")}</p>
              {unread > 0 && (
                <button onClick={markAll} className="text-xs font-semibold text-[var(--gold)] hover:underline">
                  {t("markAllRead")}
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {items.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">{t("noNotifications")}</p>
              )}
              {items.map((n) => (
                <div key={n.id} className={cx("border-b border-[var(--line)] px-4 py-3", !n.read && "bg-[var(--gold-soft)]/40")}>
                  <div className="flex items-start gap-2">
                    {n.type === "order" && <Package className="mt-0.5 h-4 w-4 shrink-0 text-[var(--coffee)]" />}
                    {n.type === "booking" && <CalendarHeart className="mt-0.5 h-4 w-4 shrink-0 text-[var(--coffee)]" />}
                    {(n.type === "promo" || n.type === "info") && <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" />}
                    <div>
                      <p className="text-[13px] font-semibold leading-snug">{n.title}</p>
                      <p className="mt-0.5 text-xs leading-snug text-[var(--muted)]">{n.message}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wide text-[var(--muted)]">{fmtDateTime(n.createdAt)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MiniCart() {
  const { items, count, subtotal } = useCart();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative grid h-10 w-10 place-items-center rounded-full text-[var(--ink)] hover:bg-[var(--bg2)]"
        aria-label={t("cart")}
      >
        <ShoppingBag className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-[var(--gold)] px-1 text-[10px] font-bold text-[#241a0e]">
            {count}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <p className="text-sm font-bold">{t("cart")} ({count})</p>
              <Link href="/cart" className="text-xs font-semibold text-[var(--gold)] hover:underline">
                {t("viewDetails")}
              </Link>
            </div>
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <ShoppingBag className="mx-auto h-8 w-8 text-[var(--line)]" />
                <p className="mt-2 text-sm text-[var(--muted)]">{t("emptyCart")}</p>
                <Link href="/shop" className="btn-outline mt-3 !py-2 text-xs">{t("browseProducts")}</Link>
              </div>
            ) : (
              <>
                <div className="max-h-64 overflow-y-auto">
                  {items.slice(0, 4).map((i) => (
                    <div key={i.key} className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-2.5">
                      <Img src={i.image} alt={i.name} className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold">{i.name}</p>
                        <p className="text-[11px] text-[var(--muted)]">× {i.qty}</p>
                      </div>
                      <p className="text-[13px] font-bold">{etb(i.unitPrice * i.qty)}</p>
                    </div>
                  ))}
                  {items.length > 4 && (
                    <p className="px-4 py-2 text-center text-[11px] font-semibold text-[var(--muted)]">
                      +{items.length - 4} more in cart
                    </p>
                  )}
                </div>
                <div className="p-4">
                  <div className="mb-3 flex justify-between text-sm font-bold">
                    <span>{t("subtotal")}</span>
                    <span>{etb(subtotal)}</span>
                  </div>
                  <div className="flex gap-2">
                    <Link href="/cart" className="btn-outline flex-1 !py-2.5 text-xs">{t("cart")}</Link>
                    <Link href="/checkout" className="btn-gold flex-1 !py-2.5 text-xs">{t("checkout")}</Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const { theme, toggle } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setUserOpen(false);
  }, [pathname]);

  const links = [
    { href: "/", label: t("home") },
    { href: "/about", label: t("about") },
    { href: "/ceremony", label: t("ceremony") },
    { href: "/shop", label: t("shop") },
    { href: "/story", label: t("story") },
    { href: "/contact", label: t("contact") },
  ];
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="pattern-strip" aria-hidden />
      <div className="container-x flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--espresso)] text-[var(--gold)] dark:bg-[var(--gold)] dark:text-[#241a0e]">
            <JebenaIcon className="h-5.5 w-5.5" />
          </span>
          <span className="leading-none">
            <span className="font-display block text-lg font-bold tracking-tight">Habesha Buna</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--gold)]">ሐበሻ ቡና</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cx(
                "rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors",
                isActive(l.href)
                  ? "bg-[var(--gold-soft)] text-[var(--ink)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setLocale(locale === "en" ? "am" : "en")}
            className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[var(--muted)] hover:bg-[var(--bg2)] hover:text-[var(--ink)] sm:flex"
            aria-label="Switch language"
            title="English / አማርኛ"
          >
            <Languages className="h-4 w-4" />
            {locale === "en" ? "አማ" : "EN"}
          </button>
          <button
            onClick={toggle}
            className="grid h-10 w-10 place-items-center rounded-full text-[var(--ink)] hover:bg-[var(--bg2)]"
            aria-label="Toggle dark mode"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <NotificationBell />
          <MiniCart />

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setUserOpen(!userOpen)}
                className="flex h-10 items-center gap-1.5 rounded-full border border-[var(--line)] px-3 text-sm font-semibold hover:border-[var(--gold)]"
              >
                <User className="h-4 w-4 text-[var(--gold)]" />
                <span className="hidden max-w-24 truncate md:block">{user.name.split(" ")[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" />
              </button>
              {userOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] py-2 shadow-2xl">
                    <div className="border-b border-[var(--line)] px-4 pb-2 pt-1">
                      <p className="truncate text-sm font-bold">{user.name}</p>
                      <p className="truncate text-xs text-[var(--muted)]">{user.email}</p>
                    </div>
                    <Link href="/account" className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium hover:bg-[var(--bg2)]">
                      <User className="h-4 w-4 text-[var(--coffee)]" /> {t("account")}
                    </Link>
                    {user.role === "admin" && (
                      <Link href="/admin" className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium hover:bg-[var(--bg2)]">
                        <LayoutDashboard className="h-4 w-4 text-[var(--coffee)]" /> {t("admin")}
                      </Link>
                    )}
                    <button
                      onClick={async () => { await logout(); router.push("/"); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-[var(--bg2)]"
                    >
                      <LogOut className="h-4 w-4" /> {t("logout")}
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link href="/login" className="btn-primary ml-1 hidden !px-4 !py-2 sm:inline-flex">
              {t("login")}
            </Link>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-[var(--bg2)] lg:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--line)] bg-[var(--card)] lg:hidden">
          <nav className="container-x flex flex-col py-3">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cx(
                  "rounded-xl px-3 py-3 text-[15px] font-semibold",
                  isActive(l.href) ? "bg-[var(--gold-soft)]" : "text-[var(--muted)]",
                )}
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center gap-2 border-t border-[var(--line)] pt-3">
              <button
                onClick={() => setLocale(locale === "en" ? "am" : "en")}
                className="btn-outline !py-2 text-xs"
              >
                <Languages className="h-4 w-4" /> {locale === "en" ? "አማርኛ" : "English"}
              </button>
              {!user && (
                <>
                  <Link href="/login" className="btn-primary flex-1 !py-2">{t("login")}</Link>
                  <Link href="/register" className="btn-outline flex-1 !py-2">{t("register")}</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}