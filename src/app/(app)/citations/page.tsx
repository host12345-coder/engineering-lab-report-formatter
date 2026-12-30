import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { citationsForUser, listReports } from "@/lib/reports";
import { PageHeader, Icon, Alert } from "@/components/ui";
import { ReferencesManager } from "@/components/editor/ReferencesManager";
import { isStyleKey, type StyleKey } from "@/lib/styles";

export const dynamic = "force-dynamic";

export default async function CitationsPage() {
  const user = await requireUser();
  const [myCitations, myReports] = await Promise.all([citationsForUser(user.id), listReports(user.id)]);
  const reportTitles = Object.fromEntries(myReports.map((report) => [report.id, report.title]));
  const defaultStyle: StyleKey = isStyleKey(user.preferredStyle) ? user.preferredStyle : "IEEE";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Citation manager"
        title="References & DOI validation"
        description="Every record here belongs to you. DOIs are resolved against the live Crossref REST API on the server; a reference is only labelled verified when Crossref actually returns the metadata."
        actions={
          <>
            <Link href="/reports" className="btn btn-secondary btn-sm">
              <Icon name="reports" size={15} />
              My reports
            </Link>
            <Link href="/reports/new" className="btn btn-primary btn-sm">
              <Icon name="plus" size={15} />
              New report
            </Link>
          </>
        }
      />

      <Alert tone="info">
        References saved here live in your personal library. To include one in a specific report, add it from that
        report&apos;s <strong>References</strong> tab so it is numbered in that document&apos;s bibliography.
      </Alert>

      <ReferencesManager
        initialCitations={myCitations}
        reportId={null}
        defaultStyle={defaultStyle}
        reportTitles={reportTitles}
      />

      <div className="card p-5">
        <p className="text-sm font-semibold text-[var(--navy)]">How verification works</p>
        <div className="mt-2 grid gap-3 text-[11.5px] leading-relaxed text-slate-600 md:grid-cols-3">
          <div className="rounded-xl border border-[var(--line)] p-3">
            <p className="font-semibold text-[var(--navy)]">1 · DOI resolution</p>
            <p className="mt-1">
              The server requests <span className="font-mono text-[10.5px]">api.crossref.org/works/&lt;doi&gt;</span>. A 404
              or network failure leaves the record unverified with the reason stored.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--line)] p-3">
            <p className="font-semibold text-[var(--navy)]">2 · Metadata merge</p>
            <p className="mt-1">
              Title, authors, venue, year, volume, issue, pages and publisher are taken from Crossref. Anything missing can
              be edited by you.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--line)] p-3">
            <p className="font-semibold text-[var(--navy)]">3 · Honest states</p>
            <p className="mt-1">
              Manual entries stay “manual”. Editing a DOI clears any earlier verification. Nothing is ever generated to
              look like a real citation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
