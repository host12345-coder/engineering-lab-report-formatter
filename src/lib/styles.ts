/**
 * Academic formatting engine — style specifications.
 *
 * IEEE, ACM and APA are implemented as genuinely different rule sets:
 *  - numbering of sections (Roman / decimal / none)
 *  - heading capitalisation and fonts
 *  - body font, size, alignment and line spacing
 *  - page margins, page-number placement and running heads
 *  - figure / table / equation caption rules
 *  - reference list label, numbering and hanging indent rules
 */

export type StyleKey = "IEEE" | "ACM" | "APA";
export const STYLE_KEYS: StyleKey[] = ["IEEE", "ACM", "APA"];

export type HeadingNumbering = "roman" | "decimal" | "none";

export type StyleSpec = {
  key: StyleKey;
  name: string;
  tagline: string;
  bodyFont: string;
  bodyFontDocx: string;
  bodySizePt: number;
  headingFont: string;
  headingFontDocx: string;
  headingSizePt: { h1: number; h2: number };
  headingCase: "upper" | "title" | "sentence";
  headingNumbering: HeadingNumbering;
  lineSpacing: number;
  docxLineSpacing: number;
  paragraphAfterPt: number;
  marginsIn: { top: number; right: number; bottom: number; left: number };
  alignment: "justify" | "left";
  titleSizePt: number;
  pageNumberPosition: "header-right" | "footer-center" | "header-center";
  runningHead: boolean;
  abstractLabel: string;
  keywordLabel: string;
  referenceLabel: string;
  referenceNumbered: boolean;
  figureCaptionPosition: "below" | "above";
  tableCaptionPosition: "above" | "below";
  captionSizePt: number;
  accent: string;
  exportNotes: string[];
};

const base = {
  docxLineSpacing: 240,
  paragraphAfterPt: 6,
  captionSizePt: 9,
  accent: "#1e3a8a",
};

export const STYLES: Record<StyleKey, StyleSpec> = {
  IEEE: {
    ...base,
    key: "IEEE",
    name: "IEEE",
    tagline: "Transactions-style engineering report: Roman-numeral sections, justified Times, bracketed numeric references.",
    bodyFont: '"Times New Roman", Times, Georgia, serif',
    bodyFontDocx: "Times New Roman",
    bodySizePt: 10,
    headingFont: '"Times New Roman", Times, Georgia, serif',
    headingFontDocx: "Times New Roman",
    headingSizePt: { h1: 10, h2: 10 },
    headingCase: "upper",
    headingNumbering: "roman",
    lineSpacing: 1.25,
    docxLineSpacing: 240,
    paragraphAfterPt: 6,
    marginsIn: { top: 0.75, right: 0.75, bottom: 0.75, left: 0.75 },
    alignment: "justify",
    titleSizePt: 24,
    pageNumberPosition: "footer-center",
    runningHead: false,
    abstractLabel: "Abstract",
    keywordLabel: "Index Terms",
    referenceLabel: "References",
    referenceNumbered: true,
    figureCaptionPosition: "below",
    tableCaptionPosition: "above",
    captionSizePt: 9,
    accent: "#1e3a8a",
    exportNotes: [
      "10 pt Times New Roman, justified body text",
      "0.75 in margins, single-column laboratory layout, centred footer page number",
      "Sections numbered with Roman numerals, subsections with capital letters",
      "Figures captioned “Fig. 1.” below the artwork; tables captioned “TABLE I.” above",
      "Equations right-numbered “(1)”; references numbered “[1]”, “[2]”",
    ],
  },
  ACM: {
    ...base,
    key: "ACM",
    name: "ACM",
    tagline: "SIG-proceedings style: decimal sections, left-aligned serif text, DOI-first references.",
    bodyFont: 'Georgia, "Times New Roman", serif',
    bodyFontDocx: "Georgia",
    bodySizePt: 10,
    headingFont: 'Arial, Helvetica, "Segoe UI", sans-serif',
    headingFontDocx: "Arial",
    headingSizePt: { h1: 13, h2: 11 },
    headingCase: "title",
    headingNumbering: "decimal",
    lineSpacing: 1.4,
    docxLineSpacing: 276,
    paragraphAfterPt: 8,
    marginsIn: { top: 1, right: 1, bottom: 1, left: 1 },
    alignment: "left",
    titleSizePt: 18,
    pageNumberPosition: "header-right",
    runningHead: true,
    abstractLabel: "ABSTRACT",
    keywordLabel: "CCS Concepts / Keywords",
    referenceLabel: "REFERENCES",
    referenceNumbered: true,
    figureCaptionPosition: "below",
    tableCaptionPosition: "above",
    captionSizePt: 9,
    accent: "#0f766e",
    exportNotes: [
      "10 pt serif body, ragged-right (left aligned), 1 in margins",
      "Sections numbered 1, 1.1, 1.1.1 with sans-serif bold headings",
      "Running head with short title and right-aligned page number",
      "Figures “Figure 1: …” below; tables “Table 1: …” above",
      "References numbered “[1]” with DOI presented first when available",
    ],
  },
  APA: {
    ...base,
    key: "APA",
    name: "APA 7",
    tagline: "Publication Manual style: unnumbered headings, double-spaced 12 pt Times, author–date references.",
    bodyFont: '"Times New Roman", Times, Georgia, serif',
    bodyFontDocx: "Times New Roman",
    bodySizePt: 12,
    headingFont: '"Times New Roman", Times, Georgia, serif',
    headingFontDocx: "Times New Roman",
    headingSizePt: { h1: 12, h2: 12 },
    headingCase: "title",
    headingNumbering: "none",
    lineSpacing: 2,
    docxLineSpacing: 480,
    paragraphAfterPt: 0,
    marginsIn: { top: 1, right: 1, bottom: 1, left: 1 },
    alignment: "left",
    titleSizePt: 12,
    pageNumberPosition: "header-right",
    runningHead: true,
    abstractLabel: "Abstract",
    keywordLabel: "Keywords",
    referenceLabel: "References",
    referenceNumbered: false,
    figureCaptionPosition: "above",
    tableCaptionPosition: "above",
    captionSizePt: 12,
    accent: "#b91c1c",
    exportNotes: [
      "12 pt Times New Roman, double-spaced, 1 in margins, left-aligned",
      "No section numbers; Level 1 headings centred bold, Level 2 flush-left bold",
      "Running head with page number at top right, title page included",
      "Figures and tables labelled “Table 1” / “Figure 1” in bold above, italic title",
      "References in hanging indent, ordered alphabetically, author–date citations",
    ],
  },
};

export function isStyleKey(value: string): value is StyleKey {
  return STYLE_KEYS.includes(value as StyleKey);
}

export function toRoman(value: number): string {
  const table: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let n = value;
  let out = "";
  for (const [num, sym] of table) {
    while (n >= num) {
      out += sym;
      n -= num;
    }
  }
  return out || "I";
}

export function toLetter(value: number): string {
  return String.fromCharCode(65 + ((value - 1) % 26));
}

export function titleCase(text: string): string {
  const small = new Set([
    "a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "into", "nor",
    "of", "on", "onto", "or", "over", "per", "the", "to", "up", "via", "with",
  ]);
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word, index) => {
      if (!word) return word;
      if (index !== 0 && small.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function sentenceCase(text: string): string {
  const trimmed = text.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase() : trimmed;
}

/** Numbered heading label for a top level (depth 0) or nested heading. */
export function headingLabel(spec: StyleSpec, order: number, depth = 0): string {
  if (spec.headingNumbering === "none") return "";
  if (spec.headingNumbering === "roman") {
    return depth === 0 ? `${toRoman(order)}.` : `${toLetter(order)}.`;
  }
  return depth === 0 ? `${order}.` : `${order}.${depth}`;
}

export function formatHeadingText(spec: StyleSpec, heading: string): string {
  if (spec.headingCase === "upper") return heading.toUpperCase();
  if (spec.key === "APA") return titleCase(heading);
  return heading;
}

export function figureCaption(spec: StyleSpec, number: number, caption: string): string {
  if (spec.key === "IEEE") return `Fig. ${number}. ${caption}`;
  if (spec.key === "ACM") return `Figure ${number}: ${caption}`;
  return `Figure ${number}\n${caption}`;
}

export function tableCaption(spec: StyleSpec, number: number, caption: string): string {
  if (spec.key === "IEEE") return `TABLE ${toRoman(number)}\n${caption.toUpperCase()}`;
  if (spec.key === "ACM") return `Table ${number}: ${caption}`;
  return `Table ${number}\n${caption}`;
}

export function codeCaption(spec: StyleSpec, number: number, caption: string): string {
  if (spec.key === "IEEE") return `Listing ${number}. ${caption}`;
  if (spec.key === "ACM") return `Listing ${number}: ${caption}`;
  return `Code Listing ${number}`;
}

/** Body style as React CSSProperties-friendly values (used by the live preview). */
export function bodyCss(spec: StyleSpec) {
  return {
    fontFamily: spec.bodyFont,
    fontSize: `${spec.bodySizePt}pt`,
    lineHeight: spec.lineSpacing,
    textAlign: spec.alignment,
    color: "#111827",
  } as const;
}

export function pageCss(spec: StyleSpec) {
  return {
    paddingTop: `${spec.marginsIn.top}in`,
    paddingRight: `${spec.marginsIn.right}in`,
    paddingBottom: `${spec.marginsIn.bottom}in`,
    paddingLeft: `${spec.marginsIn.left}in`,
  } as const;
}
