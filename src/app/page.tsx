import Link from "next/link";
import { Icon, Logo } from "@/components/ui";
import { formatReference } from "@/lib/citations";
import { STYLES } from "@/lib/styles";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: "code", title: "Structured report editor", body: "Fifteen lab sections with rich formatting, autosave, reordering and per-section guidance." },
  { icon: "templates", title: "IEEE · ACM · APA engines", body: "Separate rule sets for numbering, fonts, margins, captions and reference style — not one reskinned template." },
  { icon: "citations", title: "Crossref DOI autofetch", body: "Type a DOI and Crossref metadata is pulled in. Verification is only claimed when the lookup actually succeeds." },
  { icon: "table", title: "Table generator", body: "Rows, columns, header styling and automatic TABLE I / Table 1 numbering in order of appearance." },
  { icon: "sigma", title: "LaTeX equations", body: "Write LaTeX, preview it instantly with KaTeX, and export with right-aligned equation numbers." },
  { icon: "image", title: "Figure management", body: "Upload graphs, circuit diagrams and terminal screenshots as PNG or JPEG, then caption and size them." },
  { icon: "code", title: "Nine code languages", body: "C, C++, C#, Python, Java, JavaScript, HTML, CSS and SQL with highlighting and copy-to-clipboard." },
  { icon: "sparkles", title: "Optional Gemini assistant", body: "Improve clarity, organise observations or audit missing sections — without inventing results or citations." },
  { icon: "download", title: "DOCX + PDF export", body: "Editable Word documents and print-quality PDFs that preserve headings, tables, figures and bibliography." },
];

const WORKFLOW = [
  { step: "01", title: "Create the report", body: "Pick a template, choose IEEE, ACM or APA 7, and fill in course, experiment and student details." },
  { step: "02", title: "Enter raw lab work", body: "Type observations as you measured them. Insert tables, LaTeX equations, code listings and graph screenshots." },
  { step: "03", title: "Attach real references", body: "Search by DOI through Crossref or add manual entries. Editing a DOI automatically clears its verified badge." },
  { step: "04", title: "Format and audit", body: "The engine numbers everything in document order. The AI assistant can audit gaps if a Gemini key is configured." },
  { step: "05", title: "Preview and export", body: "Check the paginated preview, then download an editable .docx or a submission-ready .pdf." },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  const sampleCitation = {
    id: 1,
    type: "journal",
    authors: "Claude E. Shannon",
    title: "A Mathematical Theory of Communication",
    containerTitle: "Bell System Technical Journal",
    publisher: "",
    year: "1948",
    volume: "27",
    issue: "3",
    pages: "379-423",
    doi: "10.1002/j.1538-7305.1948.tb01338.x",
    url: "",
    accessed: "",
    verificationStatus: "manual",
  };

  return (
    <div className="bg-[#fbfcfe]">
      {/* nav */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href="/">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a className="hover:text-[var(--navy)]" href="#features">Features</a>
            <a className="hover:text-[var(--navy)]" href="#standards">Standards</a>
            <a className="hover:text-[var(--navy)]" href="#workflow">Workflow</a>
            <a className="hover:text-[var(--navy)]" href="#roadmap">Roadmap</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/dashboard" className="btn btn-primary btn-sm">
                Open dashboard
                <Icon name="arrow-right" size={15} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                  Sign in
                </Link>
                <Link href="/register" className="btn btn-primary btn-sm">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden border-b border-[var(--line)] bg-white">
        <div className="hero-grid absolute inset-0 opacity-60" />
        <div
          className="absolute -right-40 -top-32 h-[420px] w-[420px] rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #1d4ed8, transparent 70%)" }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="animate-rise">
            <span className="badge badge-neutral">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]" />
              Project #018 · EdTech &amp; student productivity
            </span>
            <h1 className="font-display mt-5 text-[38px] font-semibold leading-[1.08] text-[var(--navy)] sm:text-[52px]">
              Lab reports that look like <span className="gradient-text">journal papers</span>, without the formatting
              panic.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-slate-600">
              LabFormat AI turns your raw observations, code and graph screenshots into a correctly structured
              engineering laboratory report. Numbered headings, captioned tables and figures, LaTeX equations,
              Crossref-checked references, and one-click Word or PDF export — in IEEE, ACM or APA 7.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={user ? "/reports/new" : "/register"} className="btn btn-primary">
                <Icon name="plus" size={16} />
                {user ? "Create a new report" : "Create your first report"}
              </Link>
              <Link href="/login" className="btn btn-secondary">
                <Icon name="eye" size={16} />
                Explore the demo workspace
              </Link>
            </div>
            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4">
              {[
                ["3", "formatting standards"],
                ["15", "structured lab sections"],
                ["4", "milestone modules"],
              ].map(([value, label]) => (
                <div key={label} className="border-l border-[var(--line)] pl-3">
                  <dt className="text-2xl font-semibold text-[var(--navy)]">{value}</dt>
                  <dd className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-slate-400">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative animate-rise">
            <div className="card overflow-hidden border-white/60 p-2.5 shadow-[var(--shadow-lg)]">
              <div className="rounded-xl bg-white p-5 ring-1 ring-slate-200/80">
                <div className="flex items-center justify-between text-[8px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  <span>Experiment 03 · Graph Algorithms</span>
                  <span className="rounded bg-[#eef3fc] px-1.5 py-0.5 text-[#1e3a8a]">IEEE</span>
                </div>
                <p className="font-display mt-3 text-center text-[15px] font-semibold leading-snug text-[var(--navy)]">
                  Implementation and Analysis of Dijkstra&apos;s Shortest Path Algorithm
                </p>
                <p className="mt-1 text-center text-[8.5px] text-slate-500">
                  Ayesha Khan · F21-BSCS-018 · Punjab Tianjin University of Technology
                </p>

                <p className="mt-3 text-[7.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">Abstract</p>
                <div className="mt-1.5 space-y-[3px]">
                  <div className="h-[3px] w-full rounded-full bg-slate-200" />
                  <div className="h-[3px] w-[94%] rounded-full bg-slate-200" />
                  <div className="h-[3px] w-[88%] rounded-full bg-slate-200" />
                </div>

                <p className="mt-3 text-[7.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">I. Experimental Observations</p>
                <div className="mt-1.5 space-y-[3px]">
                  <div className="h-[3px] w-full rounded-full bg-slate-200" />
                  <div className="h-[3px] w-[91%] rounded-full bg-slate-200" />
                </div>

                <div className="mt-2.5 overflow-hidden rounded border border-slate-200">
                  <div className="grid grid-cols-4 bg-[#f1f5f9] text-[6.5px] font-semibold uppercase tracking-wide text-slate-500">
                    <span className="border-r border-slate-200 px-1.5 py-1">V</span>
                    <span className="border-r border-slate-200 px-1.5 py-1">E</span>
                    <span className="border-r border-slate-200 px-1.5 py-1">Time</span>
                    <span className="px-1.5 py-1">Memory</span>
                  </div>
                  {[
                    ["100", "396", "1.8 ms", "12 MB"],
                    ["1,600", "6,336", "46.2 ms", "37 MB"],
                    ["6,400", "25,344", "221.7 ms", "78 MB"],
                  ].map((row) => (
                    <div key={row[0]} className="grid grid-cols-4 border-t border-slate-100 text-[7px] text-slate-600">
                      {row.map((cell, index) => (
                        <span key={index} className={`px-1.5 py-[3px] ${index < 3 ? "border-r border-slate-100" : ""}`}>
                          {cell}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
                <p className="mt-1 text-center text-[6.5px] font-semibold uppercase tracking-wide text-slate-500">
                  Table I. Measured median execution time
                </p>

                <div className="mt-2 flex items-center justify-between rounded bg-[#f8fafc] px-2 py-1.5">
                  <span className="font-mono text-[8px] italic text-slate-600">T(V,E) = O((V + E) log V)</span>
                  <span className="text-[7.5px] text-slate-400">(2)</span>
                </div>

                <div className="mt-2 rounded-md bg-[#0f172a] px-2.5 py-2 font-mono text-[7px] leading-[1.6] text-[#cbd5e1]">
                  <span className="text-[#93c5fd]">def</span>{" "}
                  <span className="text-[#c4b5fd]">dijkstra</span>(graph, source):
                  <br />
                  {"    "}
                  <span className="text-[#93c5fd]">while</span> queue:
                  <br />
                  {"        "}distance, vertex = heapq.<span className="text-[#c4b5fd]">heappop</span>(queue)
                </div>
              </div>
            </div>
            <div className="card absolute -bottom-6 -left-4 hidden w-[220px] p-3.5 sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Auto numbering</p>
              <p className="mt-1 font-display text-lg font-semibold text-[var(--navy)]">TABLE I · Eq. (2)</p>
              <p className="mt-1 text-[11px] text-slate-500">Ordered exactly as they appear, in every style.</p>
            </div>
            <div className="card absolute -top-5 right-0 hidden items-center gap-2 p-3 md:flex">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#ecfdf5] text-[#0f766e]">
                <Icon name="check" size={16} />
              </span>
              <div>
                <p className="text-[11px] font-semibold text-[var(--navy)]">Crossref DOI lookup</p>
                <p className="text-[10px] text-slate-500">Metadata validated server-side</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* problem / solution */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card p-6">
            <p className="section-label text-[#b91c1c]">The problem</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-[var(--navy)]">
              Marks are lost on formatting, not on engineering.
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              {[
                "IEEE and APA rules collide in your head at 2 a.m.",
                "Tables and figures numbered out of order or missing captions.",
                "Equations pasted as screenshots with no numbers.",
                "Bibliography links that never resolve, or DOIs nobody checked.",
                "Code listings that break the page layout.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b91c1c]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="card border-[#c7d8fb] bg-[#f7faff] p-6">
            <p className="section-label text-[#1e3a8a]">The LabFormat AI approach</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-[var(--navy)]">
              One structured workspace, three formatting engines.
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              {[
                "Sections, tables, figures, equations and listings numbered automatically.",
                "Style switches re-render the entire document — no manual rework.",
                "Crossref metadata fetched from the DOI you supply, with honest verification states.",
                "Code captured with real syntax highlighting for nine languages.",
                "Exports served from the backend with the selected standard applied.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#dbeafe] text-[#1e3a8a]">
                    <Icon name="check" size={11} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* features */}
      <section id="features" className="border-y border-[var(--line)] bg-white py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <p className="section-label">Capabilities</p>
            <h2 className="font-display mt-2 text-[30px] font-semibold text-[var(--navy)]">
              Everything a lab report needs, in one workspace
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Built around the four-month milestone plan: the report parser and Markdown editor, the Crossref citation
              fetcher, the code highlighter and table generator, then Word export and evaluation tooling.
            </p>
          </div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="card card-hover p-5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#eef3fc] text-[#1e3a8a]">
                  <Icon name={feature.icon} size={17} />
                </span>
                <h3 className="mt-3.5 text-[15px] font-semibold text-[var(--navy)]">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* standards */}
      <section id="standards" className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-label">Formatting engine</p>
            <h2 className="font-display mt-2 text-[30px] font-semibold text-[var(--navy)]">
              IEEE, ACM and APA are implemented separately
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-500">
            Each standard has its own numbering scheme, typography, caption placement, page furniture and bibliography
            rules. The preview and both exports reuse the same server-side engine.
          </p>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {(["IEEE", "ACM", "APA"] as const).map((key) => {
            const spec = STYLES[key];
            return (
              <div key={key} className="card flex flex-col p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-semibold text-[var(--navy)]">{spec.name}</h3>
                  <span className={`badge badge-${key.toLowerCase()}`}>{key === "APA" ? "APA 7" : key}</span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{spec.tagline}</p>
                <ul className="mt-4 flex-1 space-y-2 text-[12.5px] text-slate-600">
                  {spec.exportNotes.map((note) => (
                    <li key={note} className="flex gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                      {note}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 rounded-xl border border-[var(--line)] bg-[#fbfcfe] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    Sample reference output
                  </p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-600">
                    {formatReference(sampleCitation, key)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* workflow */}
      <section id="workflow" className="border-y border-[var(--line)] bg-white py-16">
        <div className="mx-auto max-w-6xl px-5">
          <p className="section-label">Workflow</p>
          <h2 className="font-display mt-2 text-[30px] font-semibold text-[var(--navy)]">From observation sheet to submission</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-5">
            {WORKFLOW.map((item) => (
              <div key={item.step} className="rounded-xl border border-[var(--line)] bg-[#fbfcfe] p-4">
                <span className="font-display text-2xl font-semibold text-[#c3d2ea]">{item.step}</span>
                <h3 className="mt-1.5 text-[14px] font-semibold text-[var(--navy)]">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-slate-500">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* roadmap + security */}
      <section id="roadmap" className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="card p-6">
            <p className="section-label">Implementation milestones</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-[var(--navy)]">Four-month roadmap, shipped</h2>
            <ol className="mt-5 space-y-4">
              {[
                ["Month 1", "IEEE template parser & Markdown editor", "Section blueprint, headings parser, live preview, draft autosave."],
                ["Month 2", "Crossref DOI citation auto-fetcher", "Server-side DOI lookup, metadata merging, honest verification states, bibliography generation."],
                ["Month 3", "Code syntax highlighter & table generator", "Nine languages, copy support, add/remove rows and columns, automatic numbering."],
                ["Month 4", "Word export & faculty evaluation", "Editable .docx, print-ready .pdf, figure and equation embedding, demo evaluation account."],
              ].map(([month, title, body]) => (
                <li key={month} className="flex gap-4">
                  <span className="w-[74px] shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                    {month}
                  </span>
                  <div className="border-l border-[var(--line)] pl-4">
                    <p className="text-sm font-semibold text-[var(--navy)]">{title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="card p-6">
            <p className="section-label">Security &amp; integrity</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-[var(--navy)]">Honest by design</h2>
            <ul className="mt-4 space-y-3 text-[13px] text-slate-600">
              {[
                "Salted scrypt password hashes, HTTP-only session cookies, server-side authorization on every report.",
                "Uploads restricted to PNG/JPEG/GIF/WebP under 3 MB and stored per report owner.",
                "A DOI is only labelled “verified” after a successful Crossref response.",
                "The AI assistant is opt-in, never edits content on its own, and is disabled unless a Gemini key is configured.",
                "API keys stay in server environment variables — nothing sensitive ships to the browser.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#ecfdf5] text-[#0f766e]">
                    <Icon name="check" size={11} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-16">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-[var(--navy)] px-7 py-12 text-center">
          <div className="hero-grid absolute inset-0 opacity-30" />
          <div className="relative">
            <h2 className="font-display text-[30px] font-semibold leading-tight text-white">
              Your observations deserve a report that reads like research.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/65">
              Start with a template, choose your standard, and let the formatting engine handle numbering, captions and
              citations while you focus on the engineering.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn bg-white text-[var(--navy)] hover:bg-slate-100">
                Create free student account
              </Link>
              <Link href="/login" className="btn border border-white/25 text-white hover:bg-white/10">
                View the demo report
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--line)] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Logo />
            <p className="mt-2 max-w-md text-[11.5px] leading-relaxed text-slate-400">
              LabFormat AI — Engineering Lab Report &amp; Citation Auto-Formatter. Project #018, Department of Software
              Engineering Technology, Punjab Tianjin University of Technology. Professor: Dr. Zaigham Mushtaq.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
            <Link href="/login" className="hover:text-[var(--navy)]">Sign in</Link>
            <Link href="/register" className="hover:text-[var(--navy)]">Register</Link>
            <Link href="/help" className="hover:text-[var(--navy)]">Help &amp; support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
