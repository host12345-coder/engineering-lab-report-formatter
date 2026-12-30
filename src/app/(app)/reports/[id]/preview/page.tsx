import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getReportBundle } from "@/lib/reports";
import { buildDocumentModel } from "@/lib/doc-model";
import { ReportPreview } from "@/components/ReportPreview";
import { PrintButton } from "@/components/PrintButton";
import { Icon, StyleBadge } from "@/components/ui";
import { citationIssues } from "@/lib/citations";

export const dynamic = "force-dynamic";

export default async function ReportPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const bundle = await getReportBundle(Number(id), user.id);
  if (!bundle) notFound();
  const model = buildDocumentModel(bundle);
  const unresolved = bundle.citations.filter((citation) => citationIssues(citation).length > 0);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-col gap-3 border-b border-[var(--line)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <Link href="/reports" className="hover:text-[var(--navy)]">My reports</Link>
            <span>/</span>
            <Link href={`/reports/${bundle.report.id}`} className="hover:text-[var(--navy)]">Editor</Link>
            <span>/</span>
            <span>Preview</span>
          </div>
          <h1 className="font-display mt-1 text-[24px] font-semibold text-[var(--navy)]">Document preview</h1>
          <p className="mt-1 text-[12px] text-slate-500">
            Exactly what the DOCX and PDF pipelines generate — same numbering, captions, typography and bibliography.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StyleBadge style={model.style} />
          <span className="badge badge-neutral">{model.counts.tables} tables</span>
          <span className="badge badge-neutral">{model.counts.figures} figures</span>
          <span className="badge badge-neutral">{model.counts.equations} equations</span>
          <span className="badge badge-neutral">{model.counts.references} references</span>
        </div>
      </div>

      <div className="no-print flex flex-wrap gap-2">
        <Link href={`/reports/${bundle.report.id}`} className="btn btn-secondary btn-sm">
          <Icon name="arrow-right" size={14} />
          Back to editor
        </Link>
        <a href={`/api/reports/${bundle.report.id}/export?format=docx`} className="btn btn-primary btn-sm">
          <Icon name="download" size={14} />
          Download Word (.docx)
        </a>
        <a href={`/api/reports/${bundle.report.id}/export?format=pdf`} className="btn btn-primary btn-sm">
          <Icon name="download" size={14} />
          Download PDF
        </a>
        <PrintButton />
      </div>

      <div className="no-print grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Page margins</p>
          <p className="mt-0.5 text-[12px] font-medium text-[var(--navy)]">
            {model.spec.marginsIn.top}″ top · {model.spec.marginsIn.left}″ sides
          </p>
        </div>
        <div className="card p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Body typography</p>
          <p className="mt-0.5 text-[12px] font-medium text-[var(--navy)]">
            {model.spec.bodySizePt} pt · {model.spec.alignment === "justify" ? "justified" : "left aligned"} · {model.spec.lineSpacing}×
          </p>
        </div>
        <div className="card p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Heading numbering</p>
          <p className="mt-0.5 text-[12px] font-medium text-[var(--navy)] capitalize">
            {model.spec.headingNumbering === "none" ? "APA unnumbered levels" : model.spec.headingNumbering}
          </p>
        </div>
        <div className="card p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Page numbers</p>
          <p className="mt-0.5 text-[12px] font-medium text-[var(--navy)] capitalize">
            {model.spec.pageNumberPosition.replace("-", " ")}
          </p>
        </div>
      </div>

      {unresolved.length > 0 && (
        <div className="no-print rounded-xl border border-[#fed7aa] bg-[#fffbeb] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#92400e]">
          <strong>{unresolved.length} reference(s) still need attention:</strong>{" "}
          {unresolved
            .slice(0, 4)
            .map((citation) => `${citation.title.slice(0, 40)} — ${citationIssues(citation).join(", ")}`)
            .join(" · ")}
          . Fix these in the References tab before submitting.
        </div>
      )}

      <div className="rounded-xl border border-[var(--line)] bg-[#dfe4ec] p-3 print:border-0 print:bg-white print:p-0">
        <ReportPreview model={model} />
      </div>
    </div>
  );
}
