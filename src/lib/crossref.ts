/** Server-side Crossref client. Never called from the browser. */

export type CrossrefWork = {
  doi: string;
  title: string;
  authors: string;
  containerTitle: string;
  publisher: string;
  year: string;
  volume: string;
  issue: string;
  pages: string;
  url: string;
  type: string;
  raw: Record<string, unknown>;
};

const TYPE_MAP: Record<string, string> = {
  "journal-article": "journal",
  "proceedings-article": "conference",
  book: "book",
  "book-chapter": "book",
  "edited-book": "book",
  "posted-content": "report",
  "report": "report",
  "standard": "report",
  "dataset": "website",
};

function headers() {
  return {
    Accept: "application/json",
    "User-Agent": `LabFormatAI/1.0 (mailto:${process.env.CROSSREF_MAILTO ?? "support@labformat.ai"})`,
  };
}

function normalizeWork(item: Record<string, unknown>): CrossrefWork {
  const authors = Array.isArray(item.author)
    ? (item.author as Record<string, unknown>[])
        .map((a) => {
          const family = typeof a.family === "string" ? a.family : "";
          const given = typeof a.given === "string" ? a.given : "";
          const name = typeof a.name === "string" ? a.name : "";
          if (family) return given ? `${given} ${family}` : family;
          return name;
        })
        .filter(Boolean)
        .join("; ")
    : "";
  const issued = (item.issued ?? item["published-print"] ?? item["published-online"]) as
    | { "date-parts"?: number[][] }
    | undefined;
  const year = issued?.["date-parts"]?.[0]?.[0]?.toString() ?? "";
  const container = Array.isArray(item["container-title"])
    ? (item["container-title"] as string[])[0] ?? ""
    : typeof item["container-title"] === "string"
      ? (item["container-title"] as string)
      : "";
  const title = Array.isArray(item.title) ? (item.title as string[])[0] ?? "" : String(item.title ?? "");
  return {
    doi: String(item.DOI ?? ""),
    title: title.replace(/\s+/g, " ").trim(),
    authors,
    containerTitle: container,
    publisher: typeof item.publisher === "string" ? item.publisher : "",
    year,
    volume: typeof item.volume === "string" ? item.volume : String(item.volume ?? ""),
    issue: typeof item.issue === "string" ? item.issue : String(item.issue ?? ""),
    pages: typeof item.page === "string" ? item.page : "",
    url: typeof item.URL === "string" ? item.URL : "",
    type: TYPE_MAP[String(item.type ?? "")] ?? "journal",
    raw: item,
  };
}

export function normalizeDoi(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .trim();
}

export class CrossrefError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export async function fetchCrossrefDoi(doiInput: string): Promise<CrossrefWork> {
  const doi = normalizeDoi(doiInput);
  if (!doi) throw new CrossrefError("Enter a DOI, for example 10.1109/5.771073.", 400);
  let response: Response;
  try {
    response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
      headers: headers(),
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    });
  } catch {
    throw new CrossrefError(
      "The Crossref API could not be reached from this environment. Check the DOI manually and add the reference without verification.",
    );
  }
  if (response.status === 404) {
    throw new CrossrefError("Crossref has no record for that DOI. It was not marked as verified.", 404);
  }
  if (!response.ok) {
    throw new CrossrefError(`Crossref returned HTTP ${response.status}. The DOI was not verified.`);
  }
  const payload = (await response.json()) as { message?: Record<string, unknown> };
  if (!payload.message) throw new CrossrefError("Crossref returned an unexpected response.");
  const work = normalizeWork(payload.message);
  if (!work.doi) throw new CrossrefError("Crossref returned a record without a DOI.");
  return work;
}

export async function searchCrossref(query: string, rows = 5): Promise<CrossrefWork[]> {
  if (query.trim().length < 3) throw new CrossrefError("Enter at least three characters to search.", 400);
  let response: Response;
  try {
    response = await fetch(
      `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(query.trim())}&rows=${rows}&select=DOI,title,author,container-title,publisher,issued,volume,issue,page,URL,type`,
      { headers: headers(), signal: AbortSignal.timeout(12000), cache: "no-store" },
    );
  } catch {
    throw new CrossrefError("The Crossref search could not be reached. Try the DOI lookup instead.");
  }
  if (!response.ok) throw new CrossrefError(`Crossref search failed with HTTP ${response.status}.`);
  const payload = (await response.json()) as { message?: { items?: Record<string, unknown>[] } };
  return (payload.message?.items ?? []).map(normalizeWork).filter((w) => w.doi && w.title);
}
