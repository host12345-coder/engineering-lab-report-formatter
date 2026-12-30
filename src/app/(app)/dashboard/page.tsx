import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { citations, reportExports, reports, templates } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { EmptyState, Icon, PageHeader, StatCard, StatusBadge, StyleBadge } from "@/components/ui";
import { STYLES, type StyleKey } from "@/lib/styles";

export const dynamic = "force-dynamic";

function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

export default async function DashboardPage() {
  await ensureSeed();
  const user = await requireUser();

  const [myReports, myCitations, recentExports, availableTemplates] = await Promise.all([
    db.select().from(reports).where(eq(reports.userId, user.id)).orderBy(desc(reports.updatedAt)),
    db.select({ id: citations.id, verified: citations.verificationStatus }).from(citations).where(eq(citations.userId, user.id)),
    db
      .select({
        id: reportExports.id,
        filename: reportExports.filename,
        format: reportExports.format,
        style: reportExports.style,
        createdAt: reportExports.createdAt,
        sizeBytes: reportExports.sizeBytes,
        reportId: reportExports.reportId,
        reportTitle: reports.title,
      })
      .from(reportExports)
      .innerJoin(reports, eq(reports.id, reportExports.reportId))
      .where(eq(reportExports.userId, user.id))
      .orderBy(desc(reportExports.createdAt))
      .limit(5),
    db.select().from(templates).where(eq(templates.isActive, true)).limit(3),
  ]);

  const drafts = myReports.filter((report) => report.status === "draft");
  const completed = myReports.filter((report) => report.status === "completed");
  const verifiedRefs = myCitations.filter((citation) => citation.verified === "verified").length;
  const recent = myReports.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Welcome back, ${user.name.split(" ")[0]}`}
        title="Your lab report workspace"
        description="Draft, format and export engineering laboratory reports in IEEE, ACM or APA 7. Everything autosaves and stays private to your account."
        actions={
          <>
            <Link href="/templates" className="btn btn-secondary btn-sm">
              <Icon name="templates" size={15} />
              Browse templates
            </Link>
            <Link href="/reports/new" className="btn btn-primary btn-sm">
              <Icon name="plus" size={15} />
              Create new report
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total reports" value={myReports.length} hint={`${myCitations.length} references stored`} tone="navy" />
        <StatCard label="Drafts" value={drafts.length} hint="Still in progress" tone="amber" />
        <StatCard label="Completed" value={completed.length} hint="Ready for submission" tone="teal" />
        <StatCard label="References" value={myCitations.length} hint={`${verifiedRefs} Crossref-verified DOIs`} tone="slate" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--navy)]">Recently edited reports</p>
              <p className="mt-0.5 text-[11.5px] text-slate-500">Pick up where you left off — every keystroke is saved.</p>
            </div>
            <Link href="/reports" className="text-[11.5px] font-semibold text-[#1d4ed8] hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4">
            {recent.length === 0 ? (
              <EmptyState
                title="No reports yet"
                description="Start from an IEEE, ACM or APA template and your first numbered lab report is a few minutes away."
                action={{ href: "/reports/new", label: "Create your first report" }}
              />
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {recent.map((report) => (
                  <li key={report.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <Link href={`/reports/${report.id}`} className="block truncate text-[13.5px] font-semibold text-[var(--navy)] hover:underline">
                        {report.title}
                      </Link>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {[report.course, report.experimentNumber && `Experiment ${report.experimentNumber}`, `Updated ${formatDate(report.updatedAt)}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StyleBadge style={report.style as StyleKey} />
                      <StatusBadge status={report.status} />
                      <Link href={`/reports/${report.id}`} className="btn btn-secondary btn-sm">
                        Open
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <p className="text-sm font-semibold text-[var(--navy)]">Formatting standards</p>
            <p className="mt-0.5 text-[11.5px] text-slate-500">Each standard has its own numbering and typography rules.</p>
            <div className="mt-3 space-y-2">
              {(["IEEE", "ACM", "APA"] as StyleKey[]).map((key) => {
                const used = myReports.filter((report) => report.style === key).length;
                return (
                  <div key={key} className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2">
                    <div>
                      <p className="text-[12.5px] font-semibold text-[var(--navy)]">{STYLES[key].name}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {STYLES[key].bodySizePt} pt · {STYLES[key].headingNumbering === "none" ? "unnumbered" : STYLES[key].headingNumbering} headings
                      </p>
                    </div>
                    <span className="badge badge-neutral">{used} used</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--navy)]">Recent exports</p>
              <span className="badge badge-neutral">{recentExports.length}</span>
            </div>
            {recentExports.length === 0 ? (
              <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">
                Exports you generate as Word or PDF appear here with their file size.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {recentExports.map((record) => (
                  <li key={record.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-700">{record.filename}</p>
                      <p className="text-[10.5px] text-slate-400">
                        {formatDate(record.createdAt)} · {(record.sizeBytes / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <span className="badge badge-neutral uppercase">{record.format}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--navy)]">Available report templates</p>
            <p className="mt-0.5 text-[11.5px] text-slate-500">Pre-built section structures for common engineering lab courses.</p>
          </div>
          <Link href="/templates" className="text-[11.5px] font-semibold text-[#1d4ed8] hover:underline">
            All templates
          </Link>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {availableTemplates.map((template) => (
            <Link
              key={template.id}
              href={`/reports/new?template=${template.id}`}
              className="card card-hover flex flex-col p-4"
            >
              <span className="badge badge-neutral w-fit">{template.discipline}</span>
              <p className="mt-2 text-[13px] font-semibold leading-snug text-[var(--navy)]">{template.name}</p>
              <p className="mt-1 line-clamp-3 flex-1 text-[11.5px] leading-relaxed text-slate-500">{template.description}</p>
              <span className="mt-2 text-[11px] font-semibold text-[#1d4ed8]">Use template →</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
