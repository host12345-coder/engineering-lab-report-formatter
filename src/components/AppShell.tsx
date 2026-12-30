"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo, Icon } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/reports", label: "My Reports", icon: "reports" },
  { href: "/reports/new", label: "Create New Report", icon: "plus" },
  { href: "/templates", label: "Templates", icon: "templates" },
  { href: "/citations", label: "Citation Manager", icon: "citations" },
  { href: "/settings", label: "Settings", icon: "settings" },
  { href: "/help", label: "Help and Support", icon: "help" },
];

export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: { name: string; email: string; institution?: string };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(`${href}/`);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n.charAt(0).toUpperCase())
    .join("");

  return (
    <div className="min-h-screen bg-[var(--canvas)] lg:flex">
      {/* sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-[var(--navy)] transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <Link href="/dashboard" onClick={() => setOpen(false)}>
            <Logo light />
          </Link>
          <button className="text-white/70 hover:text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation">
            <Icon name="close" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Workspace</p>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`nav-link ${isActive(item.href) ? "nav-link-active" : ""}`}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="m-3 rounded-xl bg-white/[0.06] p-3">
          <p className="text-[11px] font-semibold text-white/80">Formatting engine</p>
          <p className="mt-1 text-[11px] leading-relaxed text-white/50">
            IEEE · ACM · APA 7 — numbered headings, captions, equations and references.
          </p>
        </div>
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/12 text-xs font-semibold text-white">
              {initials || "LF"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-white">{user.name}</p>
              <p className="truncate text-[11px] text-white/45">{user.email}</p>
            </div>
            <button
              onClick={logout}
              disabled={busy}
              className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
              title="Sign out"
              aria-label="Sign out"
            >
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[var(--line)] bg-white/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-2">
            <button
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
            >
              <Icon name="menu" size={20} />
            </button>
            <div className="lg:hidden">
              <Logo compact />
            </div>
            <span className="hidden text-xs font-medium text-slate-500 lg:block">
              {user.institution || "Engineering laboratory workspace"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/reports/new" className="btn btn-secondary btn-sm hidden sm:inline-flex">
              <Icon name="plus" size={15} />
              New report
            </Link>
            <Link href="/dashboard" className="btn btn-primary btn-sm">
              <Icon name="dashboard" size={15} />
              Workspace
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        <footer className="no-print border-t border-[var(--line)] px-4 py-4 text-[11px] text-slate-400 lg:px-8">
          LabFormat AI · Engineering Lab Report &amp; Citation Auto-Formatter · Punjab Tianjin University of Technology
        </footer>
      </div>
    </div>
  );
}
