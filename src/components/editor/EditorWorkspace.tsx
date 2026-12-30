"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { Citation, Report, ReportBlock, ReportExport, ReportSection } from "@/db/schema";
import type { StyleKey } from "@/lib/styles";
import { STYLES } from "@/lib/styles";
import { buildDocumentModel } from "@/lib/doc-model";
import { wordCount } from "@/lib/markdown";
import { citationIssues, formatReference } from "@/lib/citations";
import { ReportPreview } from "@/components/ReportPreview";
import { ReferencesManager } from "@/components/editor/ReferencesManager";
import { BlocksManager } from "@/components/editor/BlocksManager";
import { Alert, Icon, StyleBadge } from "@/components/ui";

type UploadMeta = { id: number; filename: string; sizeBytes: number; dataUrl?: string };

type Tab = "details" | "sections" | "blocks" | "references" | "ai" | "export";

const TABS: { key: Tab; label: string }[] = [
  { key: "details", label: "Details" },
  { key: "sections", label: "Sections" },
  { key: "blocks", label: "Tables, code & figures" },
  { key: "references", label: "References" },
  { key: "ai", label: "AI assistant" },
  { key: "export", label: "Preview & export" },
];

const AI_MODES = [
  { value: "improve", label: "Improve clarity", hint: "Grammar and academic tone, facts unchanged." },
  { value: "observations", label: "Organise observations", hint: "Turn raw notes into a structured list." },
  { value: "summarize", label: "Summarise findings", hint: "Short academic summary of your own text." },
  { value: "structure", label: "Audit structure", hint: "Missing or thin sections and how to fix them." },
  { value: "checklist", label: "Formatting checklist", hint: "Captions, numbering and reference gaps." },
];

export function EditorWorkspace({
  report: initialReport,
  sections: initialSections,
  blocks: initialBlocks,
  citations: initialCitations,
  uploads: initialUploads,
  exports: initialExports,
  aiConfigured,
  aiModel,
}: {
  report: Report;
  sections: ReportSection[];
  blocks: ReportBlock[];
  citations: Citation[];
  uploads: UploadMeta[];
  exports: ReportExport[];
  aiConfigured: boolean;
  aiModel: string;
}) {
  const router = useRouter();
  const [report, setReport] = useState(initialReport);
  const [sections, setSections] = useState(initialSections);
  const [blocks, setBlocks] = useState(initialBlocks);
  const [uploads, setUploads] = useState(initialUploads);
  const [citations, setCitations] = useState(initialCitations);
  const [tab, setTab] = useState<Tab>("sections");
  const [activeSectionId, setActiveSectionId] = useState<number | null>(initialSections[0]?.id ?? null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "info" | "success" | "warn" | "danger"; text: string } | null>(null);
  const [newSectionHeading, setNewSectionHeading] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiMode, setAiMode] = useState("improve");
  const [aiInput, setAiInput] = useState("");
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const sectionTimers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const metaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeSection = sections.find((s) => s.id === activeSectionId) ?? sections[0] ?? null;

  const model = useMemo(
    () =>
      buildDocumentModel({
        report,
        sections,
        blocks,
        citations,
        uploads: uploads.map((upload) => ({
          id: upload.id,
          userId: report.userId,
          reportId: report.id,
          filename: upload.filename,
          mimeType: "image/png",
          sizeBytes: upload.sizeBytes,
          dataUrl: upload.dataUrl ?? "",
          createdAt: new Date(),
        })),
      }),
    [report, sections, blocks, citations, uploads],
  );

  const totalWords = sections.reduce((sum, section) => sum + wordCount(section.content), 0);

  const audit = useMemo(() => {
    const items: { ok: boolean; label: string }[] = [];
    items.push({ ok: report.title.trim().length > 8 && report.title !== "Untitled lab report", label: "Report title is descriptive" });
    items.push({ ok: report.abstract.trim().length > 80, label: "Abstract written (80+ characters)" });
    items.push({ ok: report.course.trim().length > 0 && report.instructor.trim().length > 0, label: "Course and instructor recorded" });
    items.push({ ok: sections.filter((s) => s.content.trim().length > 0).length >= 5, label: "At least five sections contain text" });
    items.push({ ok: citations.length > 0, label: "At least one reference listed" });
    items.push({
      ok: citations.every((citation) => !citation.doi || citation.verificationStatus === "verified"),
      label: "Every DOI verified through Crossref",
    });
    items.push({
      ok: citations.every((citation) => citationIssues(citation).length === 0),
      label: "No missing bibliographic fields",
    });
    items.push({
      ok: blocks.filter((b) => b.type !== "equation").every((b) => b.caption.trim().length > 0),
      label: "All tables, figures and listings captioned",
    });
    items.push({ ok: totalWords > 350, label: "Report body longer than 350 words" });
    return items;
  }, [report, sections, citations, blocks, totalWords]);

  function stamp() {
    const now = new Date();
    setLastSaved(now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  }

  function queueSectionSave(id: number, patch: Partial<ReportSection>) {
    setSaveState("saving");
    if (sectionTimers.current[id]) clearTimeout(sectionTimers.current[id]);
    sectionTimers.current[id] = setTimeout(async () => {
      try {
        const response = await fetch(`/api/sections/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ heading: patch.heading, content: patch.content, included: patch.included }),
        });
        if (!response.ok) throw new Error("save failed");
        setSaveState("saved");
        stamp();
      } catch {
        setSaveState("error");
        setMessage({ tone: "danger", text: "Autosave failed for a section. Copy your text and retry saving." });
      }
    }, 700);
  }

  function updateSection(id: number, patch: Partial<ReportSection>) {
    setSections((prev) => prev.map((section) => (section.id === id ? { ...section, ...patch } : section)));
    queueSectionSave(id, patch);
  }

  function updateMeta(patch: Partial<Report>) {
    setReport((prev) => ({ ...prev, ...patch }));
    setSaveState("saving");
    if (metaTimer.current) clearTimeout(metaTimer.current);
    metaTimer.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/reports/${report.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!response.ok) throw new Error("save failed");
        setSaveState("saved");
        stamp();
      } catch {
        setSaveState("error");
      }
    }, 700);
  }

  async function addSection() {
    const heading = newSectionHeading.trim();
    if (heading.length < 2) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/reports/${report.id}/sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ heading, kind: "custom" }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: payload.error || "Could not add the section." });
        return;
      }
      setSections((prev) => [...prev, payload.section as ReportSection]);
      setActiveSectionId(payload.section.id);
      setNewSectionHeading("");
      setMessage({ tone: "success", text: "Section added. It will be numbered automatically." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteSection(id: number) {
    setBusy(true);
    try {
      const response = await fetch(`/api/sections/${id}`, { method: "DELETE" });
      if (response.ok) {
        setSections((prev) => prev.filter((section) => section.id !== id));
        if (activeSectionId === id) setActiveSectionId(null);
      }
    } finally {
      setBusy(false);
    }
  }

  async function moveSection(id: number, direction: -1 | 1) {
    const ordered = [...sections].sort((a, b) => a.position - b.position);
    const index = ordered.findIndex((section) => section.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    const next = ordered.map((section, position) => ({ ...section, position }));
    setSections(next);
    await fetch(`/api/reports/${report.id}/sections`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: next.map((section) => section.id) }),
    });
  }

  function insertMarkdown(before: string, after = "") {
    const textarea = textareaRef.current;
    if (!textarea || !activeSection) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const content = activeSection.content;
    const selected = content.slice(start, end) || "text";
    const next = `${content.slice(0, start)}${before}${selected}${after}${content.slice(end)}`;
    updateSection(activeSection.id, { content: next });
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function prefixLine(prefix: string) {
    const textarea = textareaRef.current;
    if (!textarea || !activeSection) return;
    const start = textarea.selectionStart;
    const content = activeSection.content;
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    const next = `${content.slice(0, lineStart)}${prefix}${content.slice(lineStart)}`;
    updateSection(activeSection.id, { content: next });
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }

  async function runAi() {
    setAiBusy(true);
    setAiError(null);
    setAiResult(null);
    const source =
      aiInput.trim() ||
      (activeSection
        ? `${activeSection.heading}\n\n${activeSection.content}`
        : sections.map((s) => `${s.heading}\n${s.content}`).join("\n\n"));
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: aiMode,
          content: source,
          context: `${report.title} · ${report.course} · ${report.style} style`,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setAiError(payload.error || "The assistant could not respond.");
        return;
      }
      setAiResult(payload.result as string);
    } catch {
      setAiError("Network error while contacting the AI assistant.");
    } finally {
      setAiBusy(false);
    }
  }

  function appendAiResult() {
    if (!aiResult || !activeSection) return;
    updateSection(activeSection.id, {
      content: `${activeSection.content.trimEnd()}\n\n${aiResult}\n`,
    });
    setMessage({ tone: "success", text: `AI suggestion appended to “${activeSection.heading}”. Review it before exporting.` });
    setTab("sections");
  }

  async function deleteReport() {
    if (!window.confirm("Delete this report, its sections, figures and references? This cannot be undone.")) return;
    setBusy(true);
    const response = await fetch(`/api/reports/${report.id}`, { method: "DELETE" });
    if (response.ok) {
      router.push("/reports");
      router.refresh();
    } else {
      setBusy(false);
      setMessage({ tone: "danger", text: "The report could not be deleted." });
    }
  }

  const metaFields: { key: keyof Report; label: string; placeholder: string; wide?: boolean }[] = [
    { key: "course", label: "Course", placeholder: "CS-302: Design and Analysis of Algorithms" },
    { key: "subject", label: "Subject", placeholder: "Project 1 (Lab)" },
    { key: "experimentNumber", label: "Experiment number", placeholder: "03" },
    { key: "experimentDate", label: "Experiment date", placeholder: "2026-03-04" },
    { key: "studentName", label: "Student name", placeholder: "Ayesha Khan" },
    { key: "studentId", label: "Roll number", placeholder: "F21-BSCS-018" },
    { key: "instructor", label: "Instructor", placeholder: "Dr. Zaigham Mushtaq" },
    { key: "institution", label: "Institution", placeholder: "Punjab Tianjin University of Technology" },
    { key: "department", label: "Department", placeholder: "Software Engineering Technology" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <Link href="/reports" className="hover:text-[var(--navy)]">My reports</Link>
            <span>/</span>
            <span className="truncate">{report.style} report</span>
          </div>
          <input
            className="mt-1 w-full border-none bg-transparent p-0 font-display text-[24px] font-semibold leading-tight text-[var(--navy)] outline-none focus:ring-0 sm:text-[27px]"
            value={report.title}
            onChange={(event) => updateMeta({ title: event.target.value })}
            aria-label="Report title"
          />
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <StyleBadge style={report.style as StyleKey} />
            <span className={`badge ${report.status === "completed" ? "badge-complete" : "badge-draft"}`}>
              {report.status === "completed" ? "Completed" : "Draft"}
            </span>
            <span>{totalWords} words</span>
            <span className="text-slate-300">·</span>
            <span>
              {saveState === "saving" ? "Saving…" : saveState === "error" ? "Autosave failed" : lastSaved ? `Saved ${lastSaved}` : "All changes autosave"}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => updateMeta({ status: report.status === "completed" ? "draft" : "completed" })}
          >
            <Icon name="check" size={14} />
            {report.status === "completed" ? "Mark as draft" : "Mark completed"}
          </button>
          <Link href={`/reports/${report.id}/preview`} className="btn btn-secondary btn-sm">
            <Icon name="eye" size={14} />
            Preview
          </Link>
          <a href={`/api/reports/${report.id}/export?format=docx`} className="btn btn-primary btn-sm">
            <Icon name="download" size={14} />
            Export
          </a>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-[var(--line)] bg-white p-1.5">
        {TABS.map((item) => (
          <button key={item.key} onClick={() => setTab(item.key)} className={`tab-btn whitespace-nowrap ${tab === item.key ? "tab-btn-active" : ""}`}>
            {item.label}
          </button>
        ))}
      </div>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      {tab === "details" && (
        <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="card p-5">
            <p className="text-sm font-semibold text-[var(--navy)]">Report information</p>
            <p className="mt-1 text-[11.5px] text-slate-500">These details populate the title block of every export.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {metaFields.map((field) => (
                <div key={field.key}>
                  <label className="label">{field.label}</label>
                  <input
                    className="input"
                    value={String(report[field.key] ?? "")}
                    placeholder={field.placeholder}
                    onChange={(event) => updateMeta({ [field.key]: event.target.value } as Partial<Report>)}
                  />
                </div>
              ))}
            </div>
            <div className="mt-4">
              <label className="label">Abstract</label>
              <textarea
                className="textarea"
                value={report.abstract}
                placeholder="Two to five sentences: what you tested, how, and the headline result from your own measurements."
                onChange={(event) => updateMeta({ abstract: event.target.value })}
              />
            </div>
            <div className="mt-3">
              <label className="label">Keywords</label>
              <input
                className="input"
                value={report.keywords}
                placeholder="Dijkstra, shortest path, min-heap, complexity"
                onChange={(event) => updateMeta({ keywords: event.target.value })}
              />
            </div>
          </div>
          <div className="space-y-4">
            <div className="card p-5">
              <p className="text-sm font-semibold text-[var(--navy)]">Academic standard</p>
              <p className="mt-1 text-[11.5px] text-slate-500">Switching re-renders the whole document in the new standard.</p>
              <div className="mt-3 space-y-2">
                {(["IEEE", "ACM", "APA"] as StyleKey[]).map((key) => {
                  const spec = STYLES[key];
                  const selected = report.style === key;
                  return (
                    <button
                      key={key}
                      onClick={() => updateMeta({ style: key })}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selected ? "border-[#1e3a8a] bg-[#f5f8ff] shadow-sm" : "border-[var(--line)] hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-[var(--navy)]">{spec.name}</span>
                        {selected && <span className="badge badge-verified">Active</span>}
                      </div>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">{spec.tagline}</p>
                      <p className="mt-1.5 text-[10.5px] text-slate-400">
                        {spec.bodySizePt} pt · {spec.marginsIn.top}″ margins · {spec.headingNumbering === "roman" ? "Roman numerals" : spec.headingNumbering === "decimal" ? "Decimal numbering" : "No numbering"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="card border-[#fecaca] p-5">
              <p className="text-sm font-semibold text-[#991b1b]">Delete report</p>
              <p className="mt-1 text-[11.5px] text-slate-500">Removes sections, figures, references and export history.</p>
              <button className="btn btn-danger btn-sm mt-3" onClick={deleteReport} disabled={busy}>
                <Icon name="trash" size={14} />
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "sections" && (
        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <div className="card h-fit p-3">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Sections</p>
            <div className="mt-2 space-y-1">
              {[...sections]
                .sort((a, b) => a.position - b.position)
                .map((section, index) => (
                  <div key={section.id} className="group flex items-center gap-1">
                    <button
                      onClick={() => setActiveSectionId(section.id)}
                      className={`flex-1 truncate rounded-lg px-2 py-1.5 text-left text-[12px] transition ${
                        activeSectionId === section.id ? "bg-[#eef3fc] font-semibold text-[#1e3a8a]" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span className="mr-1 text-slate-400">{index + 1}.</span>
                      {section.heading}
                      {!section.included && <span className="ml-1 text-[9px] text-slate-400">(excluded)</span>}
                    </button>
                    <div className="hidden shrink-0 flex-col group-hover:flex">
                      <button onClick={() => moveSection(section.id, -1)} className="px-0.5 text-[9px] text-slate-400 hover:text-[var(--navy)]" title="Move up">▲</button>
                      <button onClick={() => moveSection(section.id, 1)} className="px-0.5 text-[9px] text-slate-400 hover:text-[var(--navy)]" title="Move down">▼</button>
                    </div>
                  </div>
                ))}
            </div>
            <div className="mt-3 border-t border-[var(--line)] pt-3">
              <input
                className="input text-[12px]"
                placeholder="New section heading"
                value={newSectionHeading}
                onChange={(event) => setNewSectionHeading(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") addSection();
                }}
              />
              <button className="btn btn-secondary btn-sm mt-2 w-full" onClick={addSection} disabled={busy}>
                <Icon name="plus" size={13} />
                Add section
              </button>
              <p className="mt-2 text-[10.5px] leading-relaxed text-slate-400">
                Standard lab reports include Objective, Introduction, Equipment, Theory, Methodology, Observations,
                Results, Discussion and Conclusion. References are generated from your bibliography.
              </p>
            </div>
          </div>

          <div className="card p-4">
            {activeSection ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    className="min-w-0 flex-1 border-none bg-transparent p-0 text-[16px] font-semibold text-[var(--navy)] outline-none"
                    value={activeSection.heading}
                    onChange={(event) => updateSection(activeSection.id, { heading: event.target.value })}
                    aria-label="Section heading"
                  />
                  <div className="flex items-center gap-1.5">
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <input
                        type="checkbox"
                        checked={activeSection.included}
                        onChange={(event) => updateSection(activeSection.id, { included: event.target.checked })}
                      />
                      Include in export
                    </label>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteSection(activeSection.id)} disabled={busy}>
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1 rounded-lg border border-[var(--line)] bg-[#fbfcfe] p-1">
                  {[
                    { label: "B", title: "Bold", before: "**", after: "**", className: "font-bold" },
                    { label: "I", title: "Italic", before: "*", after: "*", className: "italic" },
                    { label: "U", title: "Underline", before: "__", after: "__", className: "underline" },
                  ].map((button) => (
                    <button
                      key={button.label}
                      title={button.title}
                      onClick={() => insertMarkdown(button.before, button.after)}
                      className={`h-7 w-7 rounded text-[12px] text-slate-600 hover:bg-white ${button.className}`}
                    >
                      {button.label}
                    </button>
                  ))}
                  <span className="mx-1 h-4 w-px bg-[var(--line)]" />
                  <button title="Bulleted list" onClick={() => prefixLine("- ")} className="rounded px-2 py-1 text-[11px] text-slate-600 hover:bg-white">• List</button>
                  <button title="Numbered list" onClick={() => prefixLine("1. ")} className="rounded px-2 py-1 text-[11px] text-slate-600 hover:bg-white">1. List</button>
                  <button title="Sub-heading" onClick={() => prefixLine("## ")} className="rounded px-2 py-1 text-[11px] text-slate-600 hover:bg-white">H2</button>
                  <span className="mx-1 h-4 w-px bg-[var(--line)]" />
                  <button
                    title="Insert citation marker"
                    onClick={() => insertMarkdown("[1]", "")}
                    className="rounded px-2 py-1 text-[11px] text-slate-600 hover:bg-white"
                  >
                    Cite
                  </button>
                  <span className="ml-auto pr-2 text-[10.5px] text-slate-400">{wordCount(activeSection.content)} words</span>
                </div>

                <textarea
                  ref={textareaRef}
                  className="textarea mt-2 font-normal"
                  style={{ minHeight: 420, lineHeight: 1.7 }}
                  value={activeSection.content}
                  onChange={(event) => updateSection(activeSection.id, { content: event.target.value })}
                  placeholder={`Write your ${activeSection.heading.toLowerCase()} here.\n\nUse **bold**, *italic*, "- " bullet lists and "## " for sub-headings. Citation markers such as [1] are typed inline and matched to your reference list.`}
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Markdown supported · autosaves as you type · alignment and spacing come from your chosen standard</span>
                  <button className="btn btn-secondary btn-sm" onClick={() => setTab("blocks")}>
                    Add table / equation / code to this section
                  </button>
                </div>
              </>
            ) : (
              <div className="py-16 text-center">
                <p className="text-sm font-semibold text-[var(--navy)]">No section selected</p>
                <p className="mt-1 text-xs text-slate-500">Add a section on the left to begin writing.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "blocks" && (
        <BlocksManager
          reportId={report.id}
          sections={sections.map((section) => ({ id: section.id, heading: section.heading }))}
          initialBlocks={blocks}
          initialUploads={uploads}
          onChange={(nextBlocks, nextUploads) => {
            setBlocks(nextBlocks);
            setUploads(nextUploads);
          }}
        />
      )}

      {tab === "references" && (
        <ReferencesManager
          initialCitations={citations}
          reportId={report.id}
          defaultStyle={report.style as StyleKey}
          onChange={setCitations}
        />
      )}

      {tab === "ai" && (
        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--navy)]">AI writing assistant</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                  Powered by Google Gemini. Optional — your report is never modified unless you press “Append”.
                </p>
              </div>
              <span className={`badge ${aiConfigured ? "badge-verified" : "badge-warn"}`}>
                {aiConfigured ? aiModel : "Not configured"}
              </span>
            </div>

            {!aiConfigured && (
              <div className="mt-3">
                <Alert tone="warn">
                  No Gemini API key is configured for this deployment, so AI requests are disabled rather than faked. Add{" "}
                  <span className="font-mono">GEMINI_API_KEY</span> to the server environment to enable live assistance.
                </Alert>
              </div>
            )}

            <div className="mt-4 space-y-2">
              {AI_MODES.map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => setAiMode(mode.value)}
                  className={`w-full rounded-xl border p-2.5 text-left transition ${
                    aiMode === mode.value ? "border-[#1e3a8a] bg-[#f5f8ff]" : "border-[var(--line)] hover:border-slate-300"
                  }`}
                >
                  <p className="text-[12.5px] font-semibold text-[var(--navy)]">{mode.label}</p>
                  <p className="text-[11px] text-slate-500">{mode.hint}</p>
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label className="label">Text to send (optional)</label>
              <textarea
                className="textarea text-[12px]"
                style={{ minHeight: 110 }}
                value={aiInput}
                onChange={(event) => setAiInput(event.target.value)}
                placeholder={activeSection ? `Leave empty to use “${activeSection.heading}”` : "Paste the text you want reviewed"}
              />
            </div>
            <button className="btn btn-primary mt-3 w-full" onClick={runAi} disabled={aiBusy || !aiConfigured}>
              <Icon name="sparkles" size={15} />
              {aiBusy ? "Thinking…" : "Ask the assistant"}
            </button>
            <p className="mt-2 text-[10.5px] leading-relaxed text-slate-400">
              The assistant is instructed never to invent measurements, results or citations, and never to claim a DOI was
              verified. Always check suggestions against your own lab notebook.
            </p>
          </div>

          <div className="card p-5">
            <p className="text-sm font-semibold text-[var(--navy)]">Suggested revisions</p>
            {aiError && (
              <div className="mt-3">
                <Alert tone="danger">{aiError}</Alert>
              </div>
            )}
            {!aiResult && !aiError && (
              <p className="mt-3 text-[12px] leading-relaxed text-slate-500">
                Choose a mode and run the assistant. Suggestions appear here for review — nothing is inserted automatically.
              </p>
            )}
            {aiResult && (
              <>
                <pre className="thin-scroll mt-3 max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl bg-[#fbfcfe] p-3 text-[12px] leading-relaxed text-slate-700">
                  {aiResult}
                </pre>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-primary btn-sm" onClick={appendAiResult} disabled={!activeSection}>
                    <Icon name="plus" size={13} />
                    Append to “{activeSection?.heading ?? "section"}”
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigator.clipboard.writeText(aiResult).catch(() => undefined)}
                  >
                    Copy text
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setAiResult(null)}>Discard</button>
                </div>
                <p className="mt-2 text-[10.5px] text-slate-400">
                  AI output is a suggestion, not a result. Never submit generated text as experimental evidence.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {tab === "export" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Sections", value: model.sections.length },
              { label: "Tables / figures", value: `${model.counts.tables} / ${model.counts.figures}` },
              { label: "Equations / listings", value: `${model.counts.equations} / ${model.counts.codes}` },
              { label: "References", value: model.references.length },
            ].map((stat) => (
              <div key={stat.label} className="card p-4">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">{stat.label}</p>
                <p className="mt-1 text-xl font-semibold text-[var(--navy)]">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="card p-5">
              <p className="text-sm font-semibold text-[var(--navy)]">Download the formatted document</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                Exports are generated on the server from the same engine that powers the preview, with {STYLES[report.style as StyleKey].name} rules applied.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`/api/reports/${report.id}/export?format=docx`} className="btn btn-primary">
                  <Icon name="download" size={15} />
                  Microsoft Word (.docx)
                </a>
                <a href={`/api/reports/${report.id}/export?format=pdf`} className="btn btn-secondary">
                  <Icon name="download" size={15} />
                  PDF (.pdf)
                </a>
                <Link href={`/reports/${report.id}/preview`} className="btn btn-secondary">
                  <Icon name="eye" size={15} />
                  Full preview
                </Link>
              </div>
              <ul className="mt-4 space-y-1.5 text-[11.5px] text-slate-600">
                {STYLES[report.style as StyleKey].exportNotes.map((note) => (
                  <li key={note} className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                    {note}
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t border-[var(--line)] pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">Recent exports</p>
                {initialExports.length === 0 ? (
                  <p className="mt-1.5 text-[11.5px] text-slate-400">No exports yet for this report.</p>
                ) : (
                  <ul className="mt-1.5 space-y-1 text-[11.5px] text-slate-500">
                    {initialExports.slice(0, 5).map((record) => (
                      <li key={record.id} className="flex justify-between gap-2">
                        <span className="truncate">{record.filename}</span>
                        <span className="shrink-0 text-slate-400">{(record.sizeBytes / 1024).toFixed(0)} KB</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="card p-5">
              <p className="text-sm font-semibold text-[var(--navy)]">Pre-submission audit</p>
              <p className="mt-1 text-[11.5px] text-slate-500">Automated checks based on your actual content.</p>
              <ul className="mt-3 space-y-1.5">
                {audit.map((item) => (
                  <li key={item.label} className="flex items-start gap-2 text-[12px]">
                    <span
                      className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full ${
                        item.ok ? "bg-[#ecfdf5] text-[#0f766e]" : "bg-[#fff7ed] text-[#b45309]"
                      }`}
                    >
                      <Icon name={item.ok ? "check" : "help"} size={11} />
                    </span>
                    <span className={item.ok ? "text-slate-600" : "text-[#92400e]"}>{item.label}</span>
                  </li>
                ))}
              </ul>
              {citations.length > 0 && (
                <div className="mt-4 border-t border-[var(--line)] pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">Bibliography preview</p>
                  <div className="mt-1.5 space-y-1.5">
                    {citations.slice(0, 3).map((citation, index) => (
                      <p key={citation.id} className="text-[11px] leading-relaxed text-slate-500">
                        [{index + 1}] {formatReference(citation, report.style as StyleKey)}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[#eef1f6] p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">Live document preview</p>
              <span className="text-[10.5px] text-slate-400">{STYLES[report.style as StyleKey].name} layout · {STYLES[report.style as StyleKey].bodySizePt} pt</span>
            </div>
            <div className="thin-scroll max-h-[720px] overflow-auto rounded-lg bg-[#dfe4ec] p-4">
              <ReportPreview model={model} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
