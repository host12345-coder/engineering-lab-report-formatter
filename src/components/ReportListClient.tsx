"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Report } from "@/db/schema";
import { EmptyState, Icon, StyleBadge } from "@/components/ui";

type SortKey = "recent" | "title" | "created";

export function ReportListClient({ reports }: { reports: Report[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [style, setStyle] = useState("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const list = reports.filter((report) => {
      const matchesQuery =
        !query.trim() ||
        `${report.title} ${report.course} ${report.subject} ${report.experimentNumber}`.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = status === "all" || report.status === status;
      const matchesStyle = style === "all" || report.style === style;
      return matchesQuery && matchesStatus && matchesStyle;
    });
    return list.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "created") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [reports, query, status, style, sort]);

  async function remove(id: number) {
    if (!window.confirm("Delete this report and all of its content? This cannot be undone.")) return;
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(`/api/reports/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        setError(payload.error || "Could not delete the report.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon name="reports" size={15} />
          </span>
          <input
            className="input pl-9"
            placeholder="Search by title, course or experiment number"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select className="select w-auto min-w-[120px]" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="draft">Drafts</option>
            <option value="completed">Completed</option>
          </select>
          <select className="select w-auto min-w-[110px]" value={style} onChange={(event) => setStyle(event.target.value)}>
            <option value="all">All standards</option>
            <option value="IEEE">IEEE</option>
            <option value="ACM">ACM</option>
            <option value="APA">APA 7</option>
          </select>
          <select className="select w-auto min-w-[130px]" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="recent">Last edited</option>
            <option value="created">Newest first</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      {error && <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b]">{error}</p>}

      {filtered.length === 0 ? (
        <EmptyState
          title={reports.length === 0 ? "No reports yet" : "No reports match those filters"}
          description={
            reports.length === 0
              ? "Choose a template and formatting standard to create your first laboratory report."
              : "Try clearing the search box or switching the status and standard filters."
          }
          action={reports.length === 0 ? { href: "/reports/new", label: "Create a report" } : undefined}
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((report) => (
            <div key={report.id} className="card card-hover flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StyleBadge style={report.style} />
                  <span className={`badge ${report.status === "completed" ? "badge-complete" : "badge-draft"}`}>
                    {report.status === "completed" ? "Completed" : "Draft"}
                  </span>
                  {report.experimentNumber && <span className="badge badge-neutral">Exp. {report.experimentNumber}</span>}
                </div>
                <Link href={`/reports/${report.id}`} className="mt-1.5 block truncate text-[14.5px] font-semibold text-[var(--navy)] hover:underline">
                  {report.title}
                </Link>
                <p className="mt-0.5 truncate text-[11.5px] text-slate-500">
                  {[report.course, report.subject, report.studentName].filter(Boolean).join(" · ") || "No course details yet"}
                </p>
                <p className="mt-0.5 text-[10.5px] text-slate-400">
                  Last edited {new Date(report.updatedAt).toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5">
                <Link href={`/reports/${report.id}`} className="btn btn-primary btn-sm">
                  <Icon name="code" size={13} />
                  Edit
                </Link>
                <Link href={`/reports/${report.id}/preview`} className="btn btn-secondary btn-sm">
                  <Icon name="eye" size={13} />
                  Preview
                </Link>
                <a href={`/api/reports/${report.id}/export?format=docx`} className="btn btn-secondary btn-sm">
                  <Icon name="download" size={13} />
                  Word
                </a>
                <button className="btn btn-danger btn-sm" onClick={() => remove(report.id)} disabled={busyId === report.id}>
                  <Icon name="trash" size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
