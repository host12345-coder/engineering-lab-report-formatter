import type { Citation, Report, ReportBlock, ReportSection, UploadedFile } from "@/db/schema";
import type { CitationLike } from "@/lib/citations";
import { formatReference } from "@/lib/citations";
import {
  codeCaption,
  figureCaption,
  headingLabel,
  STYLES,
  tableCaption,
  type StyleKey,
  type StyleSpec,
} from "@/lib/styles";
import { latexToUnicode } from "@/lib/latex";
import { parseContent } from "@/lib/markdown";
import { languageLabel } from "@/lib/highlight";

/**
 * Pure, database-free document model builder. Shared by the live editor
 * preview, the paginated preview page and the DOCX/PDF exporters, so what the
 * student sees is exactly what is exported.
 */

export type DocumentItem =
  | { type: "paragraph"; text: string }
  | { type: "bullets"; items: string[] }
  | { type: "numbers"; items: string[] }
  | { type: "subheading"; text: string }
  | { type: "figure"; number: number; caption: string; dataUrl: string; width: number; alt: string }
  | { type: "table"; number: number; caption: string; columns: string[]; rows: string[][] }
  | { type: "equation"; number: number; latex: string; unicode: string }
  | { type: "code"; number: number; language: string; languageLabel: string; code: string; caption: string };

export type DocumentSection = {
  id: number;
  kind: string;
  heading: string;
  label: string;
  position: number;
  items: DocumentItem[];
};

export type ReportBundle = {
  report: Report;
  sections: ReportSection[];
  blocks: ReportBlock[];
  citations: Citation[];
  uploads: UploadedFile[];
};

export type DocumentModel = {
  report: Report;
  spec: StyleSpec;
  style: StyleKey;
  sections: DocumentSection[];
  references: { number: number; text: string; citation: CitationLike }[];
  meta: { label: string; value: string }[];
  counts: { figures: number; tables: number; equations: number; codes: number; references: number; words: number };
};

export { codeCaption };

export function buildDocumentModel(bundle: ReportBundle): DocumentModel {
  const { report, sections, blocks, citations: refs, uploads } = bundle;
  const style: StyleKey = report.style === "ACM" || report.style === "APA" ? report.style : "IEEE";
  const spec = STYLES[style];
  const uploadMap = new Map(uploads.map((u) => [u.id, u]));

  let figureCounter = 0;
  let tableCounter = 0;
  let equationCounter = 0;
  let codeCounter = 0;

  const orderedSections = [...sections].sort((a, b) => a.position - b.position).filter((s) => s.included);
  const mainSections = orderedSections.filter((s) => s.kind !== "references");

  function renderBlock(block: ReportBlock): DocumentItem | null {
    if (block.type === "figure") {
      const upload = block.data.uploadId ? uploadMap.get(block.data.uploadId) : undefined;
      if (!upload) return null;
      figureCounter += 1;
      return {
        type: "figure",
        number: figureCounter,
        caption: figureCaption(spec, figureCounter, block.caption || "Experimental result"),
        dataUrl: upload.dataUrl,
        width: Math.min(100, Math.max(20, block.data.width ?? 70)),
        alt: block.data.alt || block.caption || upload.filename,
      };
    }
    if (block.type === "table") {
      const columns = block.data.columns ?? [];
      const rows = block.data.rows ?? [];
      if (!columns.length) return null;
      tableCounter += 1;
      return {
        type: "table",
        number: tableCounter,
        caption: tableCaption(spec, tableCounter, block.caption || "Experimental data"),
        columns,
        rows,
      };
    }
    if (block.type === "equation") {
      const latex = block.data.latex ?? "";
      if (!latex.trim()) return null;
      equationCounter += 1;
      return { type: "equation", number: equationCounter, latex, unicode: latexToUnicode(latex) };
    }
    if (block.type === "code") {
      const code = block.data.code ?? "";
      if (!code.trim()) return null;
      codeCounter += 1;
      const language = block.data.language ?? "plaintext";
      return {
        type: "code",
        number: codeCounter,
        language,
        languageLabel: languageLabel(language),
        code,
        caption: block.caption || `Implementation snippet ${codeCounter}`,
      };
    }
    return null;
  }

  const docSections: DocumentSection[] = mainSections.map((section, index) => {
    const items: DocumentItem[] = [];
    for (const block of parseContent(section.content)) {
      items.push(block as DocumentItem);
    }
    blocks
      .filter((b) => b.sectionId === section.id)
      .sort((a, b) => a.position - b.position)
      .forEach((block) => {
        const item = renderBlock(block);
        if (item) items.push(item);
      });
    return {
      id: section.id,
      kind: section.kind,
      heading: section.heading,
      position: section.position,
      label: headingLabel(spec, index + 1),
      items,
    };
  });

  const orphanBlocks = blocks.filter((b) => !b.sectionId || !mainSections.some((s) => s.id === b.sectionId));
  if (orphanBlocks.length) {
    const items: DocumentItem[] = [];
    orphanBlocks
      .sort((a, b) => a.position - b.position)
      .forEach((block) => {
        const item = renderBlock(block);
        if (item) items.push(item);
      });
    if (items.length) {
      docSections.push({
        id: -1,
        kind: "appendix",
        heading: "Supplementary Material",
        label: headingLabel(spec, docSections.length + 1),
        position: 9999,
        items,
      });
    }
  }

  const referenceEntries = refs.map((citation, index) => ({
    number: index + 1,
    text: formatReference(citation, style),
    citation: citation as CitationLike,
  }));
  if (style === "APA") {
    referenceEntries.sort((a, b) => a.text.localeCompare(b.text));
    referenceEntries.forEach((entry, index) => {
      entry.number = index + 1;
    });
  }

  const meta: { label: string; value: string }[] = [];
  if (report.studentName) meta.push({ label: "Student", value: report.studentName });
  if (report.studentId) meta.push({ label: "Roll number", value: report.studentId });
  if (report.course) meta.push({ label: "Course", value: report.course });
  if (report.subject) meta.push({ label: "Subject", value: report.subject });
  if (report.experimentNumber) meta.push({ label: "Experiment", value: report.experimentNumber });
  if (report.experimentDate) meta.push({ label: "Date", value: report.experimentDate });
  if (report.instructor) meta.push({ label: "Instructor", value: report.instructor });
  if (report.department) meta.push({ label: "Department", value: report.department });
  if (report.institution) meta.push({ label: "Institution", value: report.institution });

  const words = sections.reduce((sum, s) => sum + s.content.trim().split(/\s+/).filter(Boolean).length, 0);

  return {
    report,
    spec,
    style,
    sections: docSections,
    references: referenceEntries,
    meta,
    counts: {
      figures: figureCounter,
      tables: tableCounter,
      equations: equationCounter,
      codes: codeCounter,
      references: referenceEntries.length,
      words,
    },
  };
}
