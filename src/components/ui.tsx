import type { ReactNode } from "react";
import Link from "next/link";
import type { StyleKey } from "@/lib/styles";

export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="grid h-9 w-9 place-items-center rounded-xl text-white shadow-sm"
        style={{ background: "linear-gradient(145deg, #1d3f7d, #0f766e)" }}
        aria-hidden
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
          <path d="M7 3h7l4 4v14H7z" />
          <path d="M13 3v5h5" />
          <path d="M9.5 12h6M9.5 15.5h6M9.5 8.5h2" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className={`block text-[15px] font-semibold tracking-tight ${light ? "text-white" : "text-[var(--navy)]"}`}>
            LabFormat <span className="text-[#0f766e]">AI</span>
          </span>
          <span className={`block text-[10px] font-medium uppercase tracking-[0.16em] ${light ? "text-white/55" : "text-slate-400"}`}>
            Lab report & citation studio
          </span>
        </span>
      )}
    </span>
  );
}

export function StyleBadge({ style }: { style: StyleKey | string }) {
  const key = (["IEEE", "ACM", "APA"].includes(style) ? style : "IEEE") as StyleKey;
  return <span className={`badge badge-${key.toLowerCase()}`}>{key === "APA" ? "APA 7" : key}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "completed") return <span className="badge badge-complete">Completed</span>;
  return <span className="badge badge-draft">Draft</span>;
}

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "reports":
      return (
        <svg {...common}>
          <path d="M7 3h7l4 4v14H7z" />
          <path d="M13 3v5h5M9.5 12h6M9.5 15.5h6" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "templates":
      return (
        <svg {...common}>
          <path d="M12 3l9 5-9 5-9-5 9-5z" />
          <path d="M3 13l9 5 9-5" />
        </svg>
      );
    case "citations":
      return (
        <svg {...common}>
          <path d="M9 7H5v6h4l-2 4M19 7h-4v6h4l-2 4" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 01-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.2a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 01-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.2a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1A2 2 0 017.1 4.5l.1.1a1.7 1.7 0 001.9.3H9.2a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.2a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 012.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v.1a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.2a1.7 1.7 0 00-1.5 1z" />
        </svg>
      );
    case "help":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9a2.4 2.4 0 114.1 1.6c-.9.8-1.7 1.3-1.7 2.4M12 17h.01" />
        </svg>
      );
    case "logout":
      return (
        <svg {...common}>
          <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 8l-4 4 4 4M6 12h10" />
        </svg>
      );
    case "menu":
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="M4 12.5l5 5L20 6.5" />
        </svg>
      );
    case "download":
      return (
        <svg {...common}>
          <path d="M12 3v12M7 11l5 5 5-5M4 21h16" />
        </svg>
      );
    case "eye":
      return (
        <svg {...common}>
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "sparkles":
      return (
        <svg {...common}>
          <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
          <path d="M18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" />
        </svg>
      );
    case "link":
      return (
        <svg {...common}>
          <path d="M10 13a5 5 0 007 0l2-2a5 5 0 00-7-7l-1 1" />
          <path d="M14 11a5 5 0 00-7 0l-2 2a5 5 0 007 7l1-1" />
        </svg>
      );
    case "table":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M3 14h18M9 4v16" />
        </svg>
      );
    case "code":
      return (
        <svg {...common}>
          <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" />
        </svg>
      );
    case "image":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="M21 16l-5-5-6 6-3-3-4 4" />
        </svg>
      );
    case "sigma":
      return (
        <svg {...common}>
          <path d="M17 5H7l5 7-5 7h10" />
        </svg>
      );
    case "trash":
      return (
        <svg {...common}>
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg {...common}>
          <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
      );
    case "refresh":
      return (
        <svg {...common}>
          <path d="M20 12a8 8 0 11-2.3-5.6M20 4v5h-5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

export function StatCard({
  label,
  value,
  hint,
  tone = "navy",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "navy" | "teal" | "amber" | "slate";
}) {
  const tones: Record<string, string> = {
    navy: "bg-[#eef3fc] text-[#1e3a8a]",
    teal: "bg-[#ecfdf5] text-[#0f766e]",
    amber: "bg-[#fff7ed] text-[#b45309]",
    slate: "bg-[#f1f5f9] text-[#475569]",
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--navy)]">{value}</p>
        </div>
        <span className={`grid h-9 w-9 place-items-center rounded-lg text-xs font-bold ${tones[tone]}`}>
          {label.slice(0, 2).toUpperCase()}
        </span>
      </div>
      {hint && <p className="mt-3 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = "reports",
}: {
  title: string;
  description: string;
  action?: { href: string; label: string };
  icon?: string;
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#eef3fc] text-[#1e3a8a]">
        <Icon name={icon} size={22} />
      </span>
      <h3 className="text-base font-semibold text-[var(--navy)]">{title}</h3>
      <p className="max-w-sm text-sm text-slate-500">{description}</p>
      {action && (
        <Link href={action.href} className="btn btn-primary btn-sm mt-1">
          {action.label}
          <Icon name="arrow-right" size={15} />
        </Link>
      )}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-[var(--line)] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="section-label mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-[26px] font-semibold text-[var(--navy)] sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Alert({
  tone = "info",
  children,
}: {
  tone?: "info" | "success" | "warn" | "danger";
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    info: "border-[#c7d8fb] bg-[#f2f6ff] text-[#1e3a8a]",
    success: "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]",
    warn: "border-[#fed7aa] bg-[#fffbeb] text-[#92400e]",
    danger: "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]",
  };
  return <div className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${tones[tone]}`}>{children}</div>;
}
