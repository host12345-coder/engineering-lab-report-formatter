import Link from "next/link";
import { PageHeader, Icon } from "@/components/ui";
import { STYLES, type StyleKey } from "@/lib/styles";

export const dynamic = "force-dynamic";

const FAQ = [
  {
    q: "How do table, figure and equation numbers work?",
    a: "Numbers are assigned by the formatting engine in document order every time the preview or an export is generated. You never type “Table 1” yourself — add a caption only, and the engine adds the IEEE “TABLE I.” or ACM/APA “Table 1” label. Moving a block between sections automatically renumbers everything after it.",
  },
  {
    q: "Is a DOI marked verified automatically?",
    a: "No. A reference becomes “Crossref verified” only after the server successfully resolves the DOI through api.crossref.org and merges the returned metadata. If Crossref returns 404 or the request fails, the reference is saved as unverified with the reason. Editing a DOI later clears the verified badge.",
  },
  {
    q: "Why is the AI assistant disabled?",
    a: "The assistant requires a Google Gemini API key. Set GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY / GOOGLE_API_KEY) in the server environment. The app deliberately shows a configuration notice instead of simulating AI output.",
  },
  {
    q: "What can the AI assistant do — and not do?",
    a: "It can improve grammar, organise observations, summarise your own findings, audit structure and produce a formatting checklist. It is instructed never to invent measurements, results or citations, and its output is never inserted unless you press “Append”. Always review it against your lab notebook.",
  },
  {
    q: "How do I get a Word document that my instructor can edit?",
    a: "Open the report and use “Export” (or the export panel) and choose Microsoft Word (.docx). Headings use Word heading styles, tables are native Word tables, figures are embedded images, equations carry right-aligned numbers, and the bibliography uses hanging indents.",
  },
  {
    q: "Which image formats are supported?",
    a: "PNG, JPEG, GIF and WebP up to 3 MB. Exports embed PNG and JPEG most reliably, so convert screenshots to PNG before uploading if a PDF figure looks wrong.",
  },
  {
    q: "Can another student open my report?",
    a: "No. Every report query is scoped to the signed-in user on the server, and session cookies are HTTP-only. API requests for a report you do not own return 404.",
  },
];

export default function HelpPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Help & support"
        title="Reference guide"
        description="How the formatting engine, citations and exports behave, plus the quickest way to fix the usual lab-report problems."
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-3">
          {FAQ.map((item) => (
            <details key={item.q} className="card group p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-semibold text-[var(--navy)]">
                {item.q}
                <span className="text-slate-400 transition group-open:rotate-45">
                  <Icon name="plus" size={16} />
                </span>
              </summary>
              <p className="mt-2 text-[12px] leading-relaxed text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <p className="text-sm font-semibold text-[var(--navy)]">Quick workflow</p>
            <ol className="mt-2 space-y-2 text-[11.5px] text-slate-600">
              {[
                "Create a report from a template and choose IEEE, ACM or APA 7.",
                "Fill the Details tab: course, experiment, student and abstract.",
                "Write each section in the Sections tab (autosaves).",
                "Insert observation tables, equations, code and figures.",
                "Add references by DOI so Crossref can validate them.",
                "Preview, run the audit, then export DOCX and PDF.",
              ].map((step, index) => (
                <li key={step} className="flex gap-2">
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#eef3fc] text-[9.5px] font-bold text-[#1e3a8a]">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="card p-5">
            <p className="text-sm font-semibold text-[var(--navy)]">Editor formatting</p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] text-slate-600">
              <li><span className="font-mono">**bold**</span> · <span className="font-mono">*italic*</span> · <span className="font-mono">__underline__</span></li>
              <li><span className="font-mono">- item</span> bulleted list</li>
              <li><span className="font-mono">1. item</span> numbered list</li>
              <li><span className="font-mono">## Title</span> sub-heading</li>
              <li><span className="font-mono">[1]</span> citation marker (match your reference order)</li>
            </ul>
          </div>

          <div className="card p-5">
            <p className="text-sm font-semibold text-[var(--navy)]">Standards at a glance</p>
            <div className="mt-2 space-y-2">
              {(["IEEE", "ACM", "APA"] as StyleKey[]).map((key) => (
                <div key={key} className="rounded-lg border border-[var(--line)] p-2.5">
                  <p className="text-[12px] font-semibold text-[var(--navy)]">{STYLES[key].name}</p>
                  <p className="text-[10.5px] text-slate-500">{STYLES[key].tagline}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <p className="text-sm font-semibold text-[var(--navy)]">Course project</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
              Project #018 — LabFormat AI, Department of Software Engineering Technology, Punjab Tianjin University of
              Technology. Professor: Dr. Zaigham Mushtaq.
            </p>
            <Link href="/reports/new" className="btn btn-primary btn-sm mt-3">
              <Icon name="plus" size={13} />
              Start a report
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
