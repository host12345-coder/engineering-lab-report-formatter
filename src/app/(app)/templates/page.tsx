import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { templates } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { Icon, PageHeader, StyleBadge } from "@/components/ui";
import { STYLES, type StyleKey } from "@/lib/styles";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  await ensureSeed();
  await requireUser();
  const rows = await db.select().from(templates).where(eq(templates.isActive, true));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Templates"
        title="Report templates"
        description="Each template seeds the section headings expected by that course, paired with a formatting standard you can change later."
        actions={
          <Link href="/reports/new" className="btn btn-primary btn-sm">
            <Icon name="plus" size={15} />
            Create report
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((template) => (
          <div key={template.id} className="card card-hover flex flex-col p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="badge badge-neutral">{template.discipline}</span>
              <StyleBadge style={template.defaultStyle as StyleKey} />
            </div>
            <h2 className="mt-2.5 text-[15px] font-semibold text-[var(--navy)]">{template.name}</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{template.description}</p>
            <div className="mt-3 rounded-xl border border-[var(--line)] bg-[#fbfcfe] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Section blueprint</p>
              <ol className="mt-1.5 grid gap-x-4 gap-y-0.5 text-[11.5px] text-slate-600 sm:grid-cols-2">
                {template.sectionBlueprint.map((section, index) => (
                  <li key={`${template.id}-${section.heading}`} className="truncate">
                    {index + 1}. {section.heading}
                  </li>
                ))}
                <li className="text-slate-400">{template.sectionBlueprint.length + 1}. References (auto)</li>
              </ol>
            </div>
            <div className="mt-4 flex flex-1 items-end justify-between gap-2">
              <Link href={`/reports/new?template=${template.id}`} className="btn btn-primary btn-sm">
                <Icon name="plus" size={13} />
                Use this template
              </Link>
              <span className="text-[10.5px] text-slate-400">Default: {STYLES[template.defaultStyle as StyleKey]?.name}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <p className="text-sm font-semibold text-[var(--navy)]">How the formatting engines differ</p>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {(["IEEE", "ACM", "APA"] as StyleKey[]).map((key) => (
            <div key={key} className="rounded-xl border border-[var(--line)] p-3">
              <p className="text-[13px] font-semibold text-[var(--navy)]">{STYLES[key].name}</p>
              <ul className="mt-1.5 space-y-1 text-[11px] text-slate-500">
                {STYLES[key].exportNotes.slice(0, 4).map((note) => (
                  <li key={note}>• {note}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
