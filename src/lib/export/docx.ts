import {
  AlignmentType,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  PageNumber,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TabStopType,
  TextRun,
  WidthType,
  convertInchesToTwip,
  BorderStyle,
} from "docx";
import type { DocumentModel, DocumentItem } from "@/lib/doc-model";
import { parseInline } from "@/lib/markdown";
import { codeCaption, headingLabel, formatHeadingText } from "@/lib/styles";
import { tokenize } from "@/lib/highlight";
import { decodeDataUrl, imageDimensions, PAGE_WIDTH_IN } from "@/lib/export/image";

const TOKEN_DOCX_COLORS: Record<string, string> = {
  plain: "1F2937",
  keyword: "1D4ED8",
  string: "047857",
  comment: "6B7280",
  number: "B45309",
  function: "6D28D9",
  type: "0369A1",
  operator: "B91C1C",
  tag: "BE185D",
  attr: "C2410C",
  property: "0E7490",
};

export async function buildDocx(model: DocumentModel): Promise<Buffer> {
  const { spec, report, sections, references, meta } = model;
  const half = (pt: number) => Math.round(pt * 2);
  const contentWidthIn = PAGE_WIDTH_IN - spec.marginsIn.left - spec.marginsIn.right;
  const contentWidthTwips = Math.round(contentWidthIn * 1440);

  const runs = (text: string, sizePt = spec.bodySizePt, color = "111827") =>
    parseInline(text).map(
      (run) =>
        new TextRun({
          text: run.text,
          font: spec.bodyFontDocx,
          size: half(sizePt),
          bold: run.bold,
          italics: run.italic,
          underline: run.underline ? {} : undefined,
          color,
        }),
    );

  const bodyParagraph = (text: string, options?: { align?: (typeof AlignmentType)[keyof typeof AlignmentType] }) =>
    new Paragraph({
      children: runs(text),
      alignment: options?.align ?? (spec.alignment === "justify" ? AlignmentType.JUSTIFIED : AlignmentType.LEFT),
      spacing: { line: spec.docxLineSpacing, after: spec.paragraphAfterPt * 20 },
    });

  const children: (Paragraph | Table)[] = [];

  // ---------- Title block ----------
  if (spec.key === "APA") {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: report.title,
            font: spec.bodyFontDocx,
            size: half(spec.bodySizePt),
            bold: true,
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { line: spec.docxLineSpacing, after: 240 },
      }),
    );
  } else {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: report.title,
            font: spec.headingFontDocx,
            size: half(spec.titleSizePt),
            bold: spec.key === "IEEE",
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: spec.key === "IEEE" ? 160 : 240 },
      }),
    );
    if (report.studentName) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: report.studentName, font: spec.bodyFontDocx, size: half(spec.bodySizePt + 1) })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
        }),
      );
    }
    if (meta.length) {
      const affiliation = meta
        .filter((m) => ["Student", "Roll number", "Department", "Institution", "Course", "Subject"].includes(m.label))
        .map((m) => `${m.label}: ${m.value}`)
        .join("  •  ");
      if (affiliation) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: affiliation, font: spec.bodyFontDocx, size: half(spec.bodySizePt - 1), color: "374151" })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 240 },
          }),
        );
      }
    }
  }

  const experimentLine = [report.course, report.subject, report.experimentNumber ? `Experiment ${report.experimentNumber}` : "", report.experimentDate]
    .filter(Boolean)
    .join("  •  ");
  if (experimentLine) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: experimentLine, font: spec.bodyFontDocx, size: half(spec.bodySizePt), color: "374151" })],
        alignment: spec.key === "APA" ? AlignmentType.LEFT : AlignmentType.CENTER,
        spacing: { after: 240 },
      }),
    );
  }

  // ---------- Abstract ----------
  if (report.abstract.trim()) {
    const label = spec.key === "IEEE" ? `${spec.abstractLabel}—` : `${spec.abstractLabel}`;
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: label, font: spec.bodyFontDocx, size: half(spec.bodySizePt), bold: true, italics: spec.key === "IEEE" }),
          ...runs(report.abstract),
        ],
        alignment: spec.alignment === "justify" ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
        spacing: { line: spec.docxLineSpacing, after: 160 },
      }),
    );
  }
  if (report.keywords.trim()) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${spec.keywordLabel}: `, font: spec.bodyFontDocx, size: half(spec.bodySizePt), bold: true, italics: spec.key === "IEEE" }),
          ...runs(report.keywords),
        ],
        spacing: { after: 240 },
      }),
    );
  }

  // ---------- Sections ----------
  sections.forEach((section, sectionIndex) => {
    const label = headingLabel(spec, sectionIndex + 1);
    const text = formatHeadingText(spec, section.heading);
    const headingText = label ? `${label} ${text}` : text;
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: headingText,
            font: spec.headingFontDocx,
            size: half(spec.headingSizePt.h1),
            bold: true,
            allCaps: spec.key === "APA" ? false : spec.headingCase === "upper",
            smallCaps: spec.key === "IEEE",
          }),
        ],
        heading: HeadingLevel.HEADING_1,
        alignment:
          spec.key === "APA" ? AlignmentType.CENTER : spec.key === "IEEE" ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: 240, after: 120, line: spec.docxLineSpacing },
      }),
    );

    for (const item of section.items) {
      const rendered = renderItem(item);
      if (Array.isArray(rendered)) children.push(...rendered);
      else if (rendered) children.push(rendered);
    }
  });

  function renderItem(item: DocumentItem): (Paragraph | Table)[] | Paragraph | null {
    switch (item.type) {
      case "paragraph":
        return bodyParagraph(item.text);
      case "subheading":
        return new Paragraph({
          children: [
            new TextRun({
              text: item.text,
              font: spec.headingFontDocx,
              size: half(spec.headingSizePt.h2),
              bold: true,
              italics: spec.key === "IEEE",
            }),
          ],
          spacing: { before: 180, after: 80 },
        });
      case "bullets":
        return item.items.map(
          (entry) =>
            new Paragraph({
              children: runs(entry),
              bullet: { level: 0 },
              spacing: { line: spec.docxLineSpacing, after: 60 },
            }),
        );
      case "numbers":
        return item.items.map(
          (entry, index) =>
            new Paragraph({
              children: runs(`${index + 1}. ${entry}`),
              indent: { left: 360 },
              spacing: { line: spec.docxLineSpacing, after: 60 },
            }),
        );
      case "equation":
        return new Paragraph({
          children: [
            new TextRun({ text: item.unicode, font: spec.bodyFontDocx, size: half(spec.bodySizePt), italics: true }),
            new TextRun({ text: `\t(${item.number})`, font: spec.bodyFontDocx, size: half(spec.bodySizePt) }),
          ],
          tabStops: [{ type: TabStopType.RIGHT, position: contentWidthTwips }],
          spacing: { before: 120, after: 120, line: spec.docxLineSpacing },
        });
      case "code": {
        const caption = new Paragraph({
          children: [
            new TextRun({
              text: codeCaption(spec, item.number, item.caption),
              font: spec.bodyFontDocx,
              size: half(spec.captionSizePt),
              bold: spec.key !== "IEEE",
              italics: spec.key === "IEEE",
            }),
          ],
          spacing: { before: 120, after: 80 },
           alignment: spec.key === "IEEE" ? AlignmentType.CENTER : AlignmentType.LEFT,
        });
        const lines = item.code.split("\n").map((line) => {
          const tokens = tokenize(line || " ", item.language);
          return new Paragraph({
            children: tokens.map(
              (token) =>
                new TextRun({
                  text: token.text,
                  font: "Courier New",
                  size: half(Math.max(spec.bodySizePt - 1.5, 8)),
                  color: TOKEN_DOCX_COLORS[token.type] ?? "1F2937",
                }),
            ),
            shading: { fill: "F3F4F6" },
            spacing: { line: 240, after: 0 },
          });
        });
        return [caption, ...lines];
      }
      case "figure": {
        const image = decodeDataUrl(item.dataUrl);
        const dims = imageDimensions(image);
        const widthPx = Math.max(160, Math.round((contentWidthIn * 96 * item.width) / 100));
        const heightPx = Math.round((dims.height / Math.max(dims.width, 1)) * widthPx);
        if (!image) return null;
        const picture = new Paragraph({
          children: [
            new ImageRun({
              data: image.buffer,
              transformation: { width: widthPx, height: heightPx },
              type: image.mime.includes("png") ? "png" : "jpg",
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { before: 160, after: 80 },
        });
        const caption = new Paragraph({
          children: [
            new TextRun({
              text: item.caption.split("\n").join(" — "),
              font: spec.bodyFontDocx,
              size: half(spec.captionSizePt),
              italics: spec.key === "APA",
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
        });
        return spec.figureCaptionPosition === "below" ? [picture, caption] : [caption, picture];
      }
      case "table": {
        const columnCount = Math.max(item.columns.length, 1);
        const totalWidth = Math.round(contentWidthIn * 1440);
        const colWidth = Math.floor(totalWidth / columnCount);
        const cell = (text: string, bold: boolean) =>
          new TableCell({
            width: { size: colWidth, type: WidthType.DXA },
            shading: bold ? { fill: "F1F5F9" } : undefined,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text,
                    font: spec.bodyFontDocx,
                    size: half(Math.max(spec.bodySizePt - 1, 8.5)),
                    bold: bold || spec.key === "APA",
                  }),
                ],
                spacing: { line: 240, after: 40 },
              }),
            ],
          });
        const table = new Table({
          width: { size: totalWidth, type: WidthType.DXA },
          rows: [
            new TableRow({ children: item.columns.map((column) => cell(column, true)) }),
            ...item.rows.map(
              (row) =>
                new TableRow({
                  children: Array.from({ length: columnCount }, (_, i) => cell(row[i] ?? "", false)),
                }),
            ),
          ],
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
            left: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
            right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: "E2E8F0" },
            insideVertical: { style: BorderStyle.SINGLE, size: 2, color: "E2E8F0" },
          },
        });
        const caption = new Paragraph({
          children: [
            new TextRun({
              text: item.caption.split("\n").join(" "),
              font: spec.bodyFontDocx,
              size: half(spec.captionSizePt),
              bold: spec.key !== "IEEE",
              italics: spec.key === "APA",
              allCaps: spec.key === "IEEE",
            }),
          ],
          alignment: spec.key === "IEEE" ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { before: 160, after: 80 },
        });
        return spec.tableCaptionPosition === "above" ? [caption, table] : [table, caption];
      }
      default:
        return null;
    }
  }

  // ---------- References ----------
  if (references.length) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: spec.referenceLabel,
            font: spec.headingFontDocx,
            size: half(spec.headingSizePt.h1),
            bold: true,
            smallCaps: spec.key === "IEEE",
          }),
        ],
        alignment: spec.key === "ACM" ? AlignmentType.LEFT : AlignmentType.CENTER,
        spacing: { before: 320, after: 160 },
      }),
    );
    references.forEach((reference, index) => {
      children.push(
        new Paragraph({
          children: runs(spec.referenceNumbered ? `[${index + 1}] ${reference.text}` : reference.text, Math.max(spec.bodySizePt - 1, 9)),
          spacing: { line: spec.docxLineSpacing, after: 100 },
          indent: { left: 480, hanging: 480 },
        }),
      );
    });
  }

  const header = spec.runningHead
    ? new Header({
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: spec.key === "APA" ? report.title.toUpperCase().slice(0, 50) : report.title.slice(0, 60),
                font: spec.bodyFontDocx,
                size: half(9),
                color: "4B5563",
              }),
              new TextRun({ text: "\t", size: half(9) }),
              new TextRun({ children: [PageNumber.CURRENT], font: spec.bodyFontDocx, size: half(9), color: "4B5563" }),
            ],
            tabStops: [{ type: TabStopType.RIGHT, position: contentWidthTwips }],
            spacing: { after: 120 },
          }),
        ],
      })
    : undefined;

  const footer = !spec.runningHead
    ? new Footer({
        children: [
          new Paragraph({
            children: [new TextRun({ children: [PageNumber.CURRENT], font: spec.bodyFontDocx, size: half(9), color: "4B5563" })],
            alignment: AlignmentType.CENTER,
          }),
        ],
      })
    : undefined;

  const doc = new Document({
    creator: "LabFormat AI",
    title: report.title,
    description: "Generated by LabFormat AI — Engineering Lab Report & Citation Auto-Formatter",
    styles: {
      default: {
        document: {
          run: { font: spec.bodyFontDocx, size: half(spec.bodySizePt) },
          paragraph: { spacing: { line: spec.docxLineSpacing } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(spec.marginsIn.top),
              right: convertInchesToTwip(spec.marginsIn.right),
              bottom: convertInchesToTwip(spec.marginsIn.bottom),
              left: convertInchesToTwip(spec.marginsIn.left),
            },
          },
        },
        headers: header ? { default: header } : undefined,
        footers: footer ? { default: footer } : undefined,
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
