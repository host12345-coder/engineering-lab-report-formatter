import PDFDocument from "pdfkit";
import type { DocumentItem, DocumentModel } from "@/lib/doc-model";
import { parseInline } from "@/lib/markdown";
import { codeCaption, formatHeadingText, headingLabel } from "@/lib/styles";
import { decodeDataUrl, imageDimensions } from "@/lib/export/image";

/**
 * PDF pipeline built on PDFKit (a native, dependency-free analogue of the
 * WeasyPrint workflow): real page margins, running heads, page numbers,
 * embedded raster figures, shaded code listings and numbered equations.
 */

type FontSet = { regular: string; bold: string; italic: string; boldItalic: string; sans: string; sansBold: string };

const SERIF: FontSet = {
  regular: "Times-Roman",
  bold: "Times-Bold",
  italic: "Times-Italic",
  boldItalic: "Times-BoldItalic",
  sans: "Helvetica",
  sansBold: "Helvetica-Bold",
};

export async function buildPdf(model: DocumentModel): Promise<Buffer> {
  const { spec, report, sections, references } = model;
  const fonts = SERIF;
  const pageWidth = 612;
  const pageHeight = 792;
  const margin = {
    top: spec.marginsIn.top * 72,
    right: spec.marginsIn.right * 72,
    bottom: spec.marginsIn.bottom * 72,
    left: spec.marginsIn.left * 72,
  };
  const contentWidth = pageWidth - margin.left - margin.right;

  const doc = new PDFDocument({
    size: "LETTER",
    bufferPages: true,
    margins: margin,
    info: {
      Title: report.title,
      Author: report.studentName || "LabFormat AI",
      Creator: "LabFormat AI",
      Subject: `${spec.name} formatted laboratory report`,
    },
  });

  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const bodySize = spec.bodySizePt;
  const lineGap = Math.max(0, (spec.lineSpacing - 1) * bodySize);

  const setBody = (bold = false, italic = false) => {
    doc.font(bold ? (italic ? fonts.boldItalic : fonts.bold) : italic ? fonts.italic : fonts.regular).fontSize(bodySize);
  };

  const space = (points: number) => {
    doc.y += points;
  };

  const ensure = (needed: number) => {
    if (doc.y + needed > pageHeight - margin.bottom) doc.addPage();
  };

  const paragraph = (text: string, opts?: { size?: number; align?: "left" | "justify" | "center"; color?: string; gapAfter?: number; indent?: number }) => {
    const runs = parseInline(text);
    const align = opts?.align ?? (spec.alignment === "justify" ? "justify" : "left");
    const width = contentWidth - (opts?.indent ?? 0);
    setBody();
    doc.fillColor(opts?.color ?? "#111827").fontSize(opts?.size ?? bodySize);
    runs.forEach((run, index) => {
      doc.font(run.bold ? (run.italic ? fonts.boldItalic : fonts.bold) : run.italic ? fonts.italic : fonts.regular);
      doc.text(run.text, {
        width,
        align,
        lineGap,
        continued: index < runs.length - 1,
        indent: 0,
      });
    });
    space(opts?.gapAfter ?? spec.paragraphAfterPt);
  };

  const heading = (text: string, level: 1 | 2 = 1) => {
    ensure(40);
    if (level === 1) {
      doc
        .font(spec.key === "ACM" ? fonts.sansBold : fonts.bold)
        .fontSize(spec.headingSizePt.h1)
        .fillColor("#0b1220")
        .text(text, { width: contentWidth, align: spec.key === "ACM" ? "left" : "center" });
      space(8);
    } else {
      doc
        .font(spec.key === "ACM" ? fonts.sansBold : fonts.boldItalic)
        .fontSize(spec.headingSizePt.h2)
        .fillColor("#111827")
        .text(text, { width: contentWidth, align: "left" });
      space(5);
    }
  };

  // ---------------- title block ----------------
  doc
    .font(spec.key === "ACM" ? fonts.sansBold : fonts.bold)
    .fontSize(spec.titleSizePt)
    .fillColor("#0b1220")
    .text(report.title, { width: contentWidth, align: "center" });
  space(10);
  if (report.studentName) {
    setBody();
    doc.fontSize(bodySize + 1).fillColor("#1f2937").text(report.studentName, { width: contentWidth, align: "center" });
    space(4);
  }
  const affiliation = [report.studentId, report.department, report.institution].filter(Boolean).join(" • ");
  if (affiliation) {
    setBody();
    doc.fontSize(bodySize - 1).fillColor("#4b5563").text(affiliation, { width: contentWidth, align: "center" });
    space(4);
  }
  const experimentLine = [
    report.course,
    report.subject,
    report.experimentNumber ? `Experiment ${report.experimentNumber}` : "",
    report.experimentDate,
  ]
    .filter(Boolean)
    .join(" • ");
  if (experimentLine) {
    doc.fontSize(bodySize - 1).fillColor("#4b5563").text(experimentLine, { width: contentWidth, align: "center" });
  }
  space(16);

  if (report.abstract.trim()) {
    setBody(true);
    doc.fontSize(bodySize).fillColor("#111827").text(`${spec.abstractLabel} — `, { continued: true, width: contentWidth });
    setBody(false);
    doc.text(report.abstract, { width: contentWidth, align: spec.alignment === "justify" ? "justify" : "left" });
    space(8);
  }
  if (report.keywords.trim()) {
    setBody(true);
    doc.text(`${spec.keywordLabel}: `, { continued: true, width: contentWidth });
    setBody(false);
    doc.text(report.keywords, { width: contentWidth });
    space(12);
  }

  // ---------------- sections ----------------
  sections.forEach((section, index) => {
    const label = headingLabel(spec, index + 1);
    const headingText = label
      ? `${label} ${formatHeadingText(spec, section.heading)}`
      : formatHeadingText(spec, section.heading);
    ensure(60);
    heading(headingText, 1);
    for (const item of section.items) {
      renderItem(item);
    }
    space(6);
  });

  function renderItem(item: DocumentItem) {
    switch (item.type) {
      case "paragraph":
        paragraph(item.text);
        break;
      case "subheading":
        ensure(40);
        heading(item.text, 2);
        break;
      case "bullets":
        item.items.forEach((entry) => {
          ensure(bodySize * spec.lineSpacing * 2);
          setBody();
          doc.fillColor("#111827").text("•", margin.left + 6, doc.y, { width: 12 });
          doc.text("", margin.left);
          const runs = parseInline(entry);
          runs.forEach((run, i) => {
            setBody(run.bold, run.italic);
            doc.text(run.text, { width: contentWidth - 20, indent: 18, continued: i < runs.length - 1, lineGap });
          });
          space(2);
        });
        break;
      case "numbers":
        item.items.forEach((entry, i) => {
          ensure(bodySize * spec.lineSpacing * 2);
          paragraph(`${i + 1}. ${entry}`, { gapAfter: 2, indent: 18 });
        });
        break;
      case "equation": {
        ensure(48);
        const y = doc.y;
        doc
          .font(fonts.italic)
          .fontSize(bodySize + 1)
          .fillColor("#111827")
          .text(item.unicode, margin.left, y, { width: contentWidth - 44, align: "center" });
        doc
          .font(fonts.regular)
          .fontSize(bodySize)
          .fillColor("#111827")
          .text(`(${item.number})`, margin.left + contentWidth - 40, y, { width: 40, align: "right" });
        doc.y = Math.max(doc.y, y + bodySize * 1.6);
        space(8);
        break;
      }
      case "code": {
        const lines = item.code.split("\n");
        const codeSize = Math.max(bodySize - 2, 7.5);
        const lineHeight = codeSize * 1.45;
        ensure(lineHeight * 2 + 30);
        setBody(spec.key !== "IEEE", spec.key === "IEEE");
        doc
          .fontSize(spec.captionSizePt)
          .fillColor("#374151")
          .text(codeCaption(spec, item.number, item.caption), { width: contentWidth, align: spec.key === "IEEE" ? "center" : "left" });
        space(5);
        const padding = 7;
        const maxChars = Math.floor((contentWidth - padding * 2) / (codeSize * 0.6));
        for (const rawLine of lines) {
          const line = rawLine.length > maxChars ? `${rawLine.slice(0, Math.max(maxChars - 1, 1))}…` : rawLine;
          if (doc.y + lineHeight > pageHeight - margin.bottom) {
            doc.addPage();
          }
          const startY = doc.y;
          doc.save().rect(margin.left, startY - 1, contentWidth, lineHeight + 1).fill("#f3f4f6").restore();
          doc
            .font("Courier")
            .fontSize(codeSize)
            .fillColor("#1f2937")
            .text(line || " ", margin.left + padding, startY + 2, { width: contentWidth - padding * 2, lineBreak: false });
          doc.y = startY + lineHeight;
        }
        space(12);
        break;
      }
      case "figure": {
        const image = decodeDataUrl(item.dataUrl);
        if (!image) {
          paragraph("[Uploaded figure could not be embedded — re-upload as PNG or JPEG.]", { color: "#b91c1c" });
          break;
        }
        const dims = imageDimensions(image);
        const width = Math.min(contentWidth, (contentWidth * item.width) / 100);
        const height = (dims.height / Math.max(dims.width, 1)) * width;
        ensure(height + 46);
        const y = doc.y;
        try {
          doc.image(image.buffer, margin.left + (contentWidth - width) / 2, y, { width, height });
        } catch {
          paragraph("[Figure format not supported in PDF export.]", { color: "#b91c1c" });
          break;
        }
        doc.y = y + height + 6;
        setBody(false, spec.key === "APA");
        doc
          .fontSize(spec.captionSizePt)
          .fillColor("#374151")
          .text(item.caption.split("\n").join(" — "), { width: contentWidth, align: "center" });
        space(12);
        break;
      }
      case "table": {
        const columns = item.columns;
        const colWidth = contentWidth / Math.max(columns.length, 1);
        const cellPad = 4;
        const fontSize = Math.max(bodySize - 1.5, 8);
        const rowHeight = (values: string[]) => {
          let max = fontSize + cellPad * 2;
          values.forEach((value) => {
            const h = doc.fontSize(fontSize).heightOfString(value || " ", { width: colWidth - cellPad * 2 }) + cellPad * 2;
            if (h > max) max = h;
          });
          return max;
        };
        ensure(60);
        setBody(spec.key !== "IEEE", spec.key === "IEEE");
        doc
          .fontSize(spec.captionSizePt)
          .fillColor("#374151")
          .text(item.caption.split("\n").join(" "), { width: contentWidth, align: spec.key === "ACM" ? "left" : "center" });
        space(5);
        const drawRow = (values: string[], isHeader: boolean) => {
          const height = rowHeight(values);
          if (doc.y + height > pageHeight - margin.bottom) {
            doc.addPage();
          }
          const y = doc.y;
          if (isHeader) doc.save().rect(margin.left, y, contentWidth, height).fill("#f1f5f9").restore();
          values.forEach((value, index) => {
            doc
              .font(isHeader || spec.key === "APA" ? fonts.bold : fonts.regular)
              .fontSize(fontSize)
              .fillColor("#111827")
              .text(value ?? "", margin.left + index * colWidth + cellPad, y + cellPad, {
                width: colWidth - cellPad * 2,
                align: "left",
              });
          });
          doc
            .save()
            .lineWidth(0.5)
            .strokeColor("#cbd5e1")
            .moveTo(margin.left, y + height)
            .lineTo(margin.left + contentWidth, y + height)
            .stroke()
            .restore();
          doc.y = y + height;
        };
        drawRow(columns, true);
        item.rows.forEach((row) => drawRow(Array.from({ length: columns.length }, (_, i) => row[i] ?? ""), false));
        doc.save().lineWidth(0.7).strokeColor("#94a3b8").rect(margin.left, doc.y - 1, contentWidth, 1).stroke().restore();
        space(14);
        break;
      }
      default:
        break;
    }
  }

  // ---------------- references ----------------
  if (references.length) {
    ensure(80);
    space(10);
    doc
      .font(spec.key === "ACM" ? fonts.sansBold : fonts.bold)
      .fontSize(spec.headingSizePt.h1)
      .fillColor("#0b1220")
      .text(spec.referenceLabel, { width: contentWidth, align: spec.key === "ACM" ? "left" : "center" });
    space(8);
    references.forEach((reference, index) => {
      ensure(40);
      const prefix = spec.referenceNumbered ? `[${index + 1}]` : "";
      const y = doc.y;
      if (prefix) {
        doc.font(fonts.regular).fontSize(Math.max(bodySize - 1, 9)).fillColor("#111827").text(prefix, margin.left, y, { width: 26 });
      }
      doc
        .fontSize(Math.max(bodySize - 1, 9))
        .fillColor("#1f2937")
        .text(reference.text, margin.left + (prefix ? 28 : 0), y, {
          width: contentWidth - (prefix ? 28 : 0),
          align: "left",
          lineGap: Math.max(0, (spec.lineSpacing - 1) * (bodySize - 1) * 0.4),
        });
      space(6);
    });
  }

  // ---------------- running head / page numbers ----------------
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    const bottomMargin = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    const pageNumber = `${i + 1} / ${range.count}`;
    if (spec.pageNumberPosition === "footer-center") {
      doc
        .font(fonts.regular)
        .fontSize(9)
        .fillColor("#4b5563")
        .text(pageNumber, margin.left, pageHeight - margin.bottom + 16, { width: contentWidth, align: "center" });
    } else {
      doc
        .font(fonts.regular)
        .fontSize(9)
        .fillColor("#4b5563")
        .text(pageNumber, margin.left, margin.top / 2, { width: contentWidth, align: "right" });
      if (spec.runningHead) {
        doc
          .fontSize(8)
          .fillColor("#6b7280")
          .text(report.title.slice(0, 58).toUpperCase(), margin.left, margin.top / 2, {
            width: contentWidth - 44,
            align: "left",
          });
      }
    }
    doc.page.margins.bottom = bottomMargin;
  }

  doc.end();
  return done;
}
