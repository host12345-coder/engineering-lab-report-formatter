/** Lightweight Markdown subset used by the report editor and both exports. */

export type InlineRun = { text: string; bold: boolean; italic: boolean; underline: boolean };

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "bullets"; items: string[] }
  | { type: "numbers"; items: string[] }
  | { type: "subheading"; text: string };

/** Parse **bold**, *italic* and __underline__ into runs. */
export function parseInline(input: string): InlineRun[] {
  const runs: InlineRun[] = [];
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(input))) {
    if (match.index > lastIndex) {
      runs.push({ text: input.slice(lastIndex, match.index), bold: false, italic: false, underline: false });
    }
    const token = match[0];
    if (token.startsWith("**")) {
      runs.push({ text: token.slice(2, -2), bold: true, italic: false, underline: false });
    } else if (token.startsWith("__")) {
      runs.push({ text: token.slice(2, -2), bold: false, italic: false, underline: true });
    } else {
      runs.push({ text: token.slice(1, -1), bold: false, italic: true, underline: false });
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < input.length) {
    runs.push({ text: input.slice(lastIndex), bold: false, italic: false, underline: false });
  }
  return runs.length ? runs : [{ text: input, bold: false, italic: false, underline: false }];
}

export function stripMarkdown(input: string): string {
  return parseInline(input)
    .map((r) => r.text)
    .join("");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function inlineToHtml(input: string): string {
  return parseInline(input)
    .map((run) => {
      let html = escapeHtml(run.text);
      if (run.bold) html = `<strong>${html}</strong>`;
      if (run.italic) html = `<em>${html}</em>`;
      if (run.underline) html = `<u>${html}</u>`;
      return html;
    })
    .join("");
}

export function parseContent(content: string): ContentBlock[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ContentBlock[] = [];
  let paragraph: string[] = [];
  let bullets: string[] = [];
  let numbers: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", text: paragraph.join(" ").trim() });
      paragraph = [];
    }
  };
  const flushBullets = () => {
    if (bullets.length) {
      blocks.push({ type: "bullets", items: [...bullets] });
      bullets = [];
    }
  };
  const flushNumbers = () => {
    if (numbers.length) {
      blocks.push({ type: "numbers", items: [...numbers] });
      numbers = [];
    }
  };
  const flushAll = () => {
    flushParagraph();
    flushBullets();
    flushNumbers();
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) {
      flushAll();
      continue;
    }
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const sub = /^\s*#{2,4}\s+(.*)$/.exec(line);
    if (sub) {
      flushAll();
      blocks.push({ type: "subheading", text: sub[1].trim() });
      continue;
    }
    if (bullet) {
      flushParagraph();
      flushNumbers();
      bullets.push(bullet[1].trim());
      continue;
    }
    if (numbered) {
      flushParagraph();
      flushBullets();
      numbers.push(numbered[1].trim());
      continue;
    }
    flushBullets();
    flushNumbers();
    paragraph.push(line.trim());
  }
  flushAll();
  return blocks;
}

export function wordCount(text: string): number {
  const clean = stripMarkdown(text).trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}
