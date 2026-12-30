import type { Citation } from "@/db/schema";
import type { StyleKey } from "@/lib/styles";

export type CitationLike = Pick<
  Citation,
  | "id"
  | "type"
  | "authors"
  | "title"
  | "containerTitle"
  | "publisher"
  | "year"
  | "volume"
  | "issue"
  | "pages"
  | "doi"
  | "url"
  | "accessed"
  | "verificationStatus"
>;

export type AuthorName = { given: string; family: string; raw: string };

export const CITATION_TYPES = [
  { value: "journal", label: "Journal article" },
  { value: "conference", label: "Conference paper" },
  { value: "book", label: "Book" },
  { value: "website", label: "Website / online source" },
  { value: "report", label: "Technical report / standard" },
] as const;

function splitAuthors(authors: string): AuthorName[] {
  return authors
    .split(/;|\band\b|&/g)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((raw) => {
      if (raw.includes(",")) {
        const [family, given] = raw.split(",").map((s) => s.trim());
        return { family: family ?? raw, given: given ?? "", raw };
      }
      const pieces = raw.split(/\s+/);
      if (pieces.length === 1) return { family: raw, given: "", raw };
      return { family: pieces[pieces.length - 1], given: pieces.slice(0, -1).join(" "), raw };
    });
}

function initials(given: string): string {
  return given
    .split(/[\s.]+/)
    .filter(Boolean)
    .map((token) => `${token.charAt(0).toUpperCase()}.`)
    .join(" ");
}

export function ieeeAuthorList(authors: string): string {
  const list = splitAuthors(authors);
  if (!list.length) return "";
  const formatted = list.map((a) => [initials(a.given), a.family].filter(Boolean).join(" ").trim());
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(", ")}, and ${formatted[formatted.length - 1]}`;
}

export function apaAuthorList(authors: string): string {
  const list = splitAuthors(authors);
  if (!list.length) return "";
  const formatted = list.map((a) => {
    const fam = a.family;
    const ini = initials(a.given);
    return ini ? `${fam}, ${ini}` : fam;
  });
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(", ")}, & ${formatted[formatted.length - 1]}`;
}

export function acmAuthorList(authors: string): string {
  const list = splitAuthors(authors);
  if (!list.length) return "";
  const formatted = list.map((a) => [initials(a.given), a.family].filter(Boolean).join(" ").trim());
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(", ")}, and ${formatted[formatted.length - 1]}`;
}

function doiSuffix(citation: CitationLike, style: StyleKey): string {
  if (!citation.doi) return "";
  const clean = citation.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim();
  if (!clean) return "";
  if (style === "IEEE") return `doi: ${clean}.`;
  return `https://doi.org/${clean}`;
}

function pagesText(citation: CitationLike, style: StyleKey): string {
  if (!citation.pages) return "";
  const pages = citation.pages.replace(/-/g, "–");
  return style === "ACM" ? `pp. ${pages}` : pages;
}

/** Full bibliography entry for the requested style. */
export function formatReference(citation: CitationLike, style: StyleKey): string {
  const title = (citation.title || "Untitled source").trim();
  const container = citation.containerTitle.trim();
  const year = citation.year.trim();
  const vol = citation.volume.trim();
  const issue = citation.issue.trim();
  const pages = pagesText(citation, style);
  const publisher = citation.publisher.trim();
  const url = citation.url.trim();
  const doi = doiSuffix(citation, style);

  if (style === "APA") {
    const authors = apaAuthorList(citation.authors) || title;
    const date = year ? `(${year}).` : "(n.d.).";
    const authorsPart = /[.!?]$/.test(authors) ? authors : `${authors}.`;
    if (citation.type === "book" || citation.type === "report") {
      return joinParts([authorsPart, date, `${title}.`, publisher ? `${publisher}.` : "", doi || url]);
    }
    if (citation.type === "website") {
      return joinParts([
        authorsPart,
        date,
        `${title}.`,
        container ? `${container}.` : "",
        citation.accessed ? `Retrieved ${citation.accessed}, from ${url || doi}` : url || doi,
      ]);
    }
    const source = joinParts([
      container ? (issue ? `${container}, ${vol || ""}(${issue})` : [container, vol].filter(Boolean).join(", ")) : "",
      pages,
    ]);
    return joinParts([authorsPart, date, `${title}.`, source ? `${source}.` : "", doi || url]);
  }

  if (style === "ACM") {
    const authors = acmAuthorList(citation.authors);
    const authorsPart = authors ? `${authors}.` : "";
    if (citation.type === "website") {
      return joinParts([
        authorsPart,
        year ? `${year}.` : "",
        `${title}.`,
        container ? `${container}.` : "",
        url ? `Retrieved from ${url}` : "",
        doi,
      ]);
    }
    const venue =
      citation.type === "conference" && container
        ? `In ${container}`
        : container;
    const detail = joinParts([
      venue ? `${venue}` : "",
      vol ? `vol. ${vol}` : "",
      issue ? `no. ${issue}` : "",
      pages,
      year && citation.type !== "book" ? "" : "",
    ]);
    return joinParts([
      authorsPart,
      year ? `${year}.` : "",
      `${title}.`,
      detail ? `${detail}.` : "",
      publisher ? `${publisher}.` : "",
      doi || (url ? `Available: ${url}` : ""),
    ]);
  }

  // IEEE
  const authors = ieeeAuthorList(citation.authors);
  const authorsPart = authors ? `${authors},` : "";
  if (citation.type === "website") {
    return joinParts([
      authorsPart,
      `“${title},”`,
      container ? `${container},` : "",
      year ? `${year}.` : "",
      `Accessed: ${citation.accessed || "n.d."}.`,
      "[Online].",
      url ? `Available: ${url}` : "",
      doi,
    ]);
  }
  if (citation.type === "book" || citation.type === "report") {
    return joinParts([
      authorsPart,
      `${title},`,
      publisher ? `${publisher},` : "",
      year ? `${year}.` : "",
      doi,
    ]);
  }
  const volPart = vol ? `vol. ${vol},` : "";
  const issuePart = issue ? `no. ${issue},` : "";
  const pagesPart = pages ? `${pages},` : "";
  const venue = citation.type === "conference" ? `in ${container || "Proc. Conf."},` : `${container},`;
  return joinParts([
    authorsPart,
    `“${title},”`,
    container ? venue : "",
    volPart,
    issuePart,
    pagesPart,
    year ? `${year},` : "",
    url && !doi ? `[Online]. Available: ${url}` : "",
    doi,
  ]);
}

function joinParts(parts: string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/\.\s*\./g, ".")
    .replace(/,\s*$/, "");
}

/** In-text citation marker. `index` is the 1-based order in the report bibliography. */
export function formatInTextCitation(
  citation: CitationLike,
  style: StyleKey,
  index: number,
  options?: { narrative?: boolean },
): string {
  if (style === "APA") {
    const list = splitAuthors(citation.authors);
    const year = citation.year || "n.d.";
    let names: string;
    if (!list.length) names = (citation.title || "Anon.").split(/\s+/).slice(0, 2).join(" ");
    else if (list.length === 1) names = list[0].family;
    else if (list.length === 2) names = `${list[0].family} & ${list[1].family}`;
    else names = `${list[0].family} et al.`;
    return options?.narrative ? `${names} (${year})` : `(${names}, ${year})`;
  }
  return `[${index}]`;
}

export function formatAllReferences(list: CitationLike[], style: StyleKey): string[] {
  const sorted = style === "APA"
    ? [...list].sort((a, b) => (apaAuthorList(a.authors) || a.title).localeCompare(apaAuthorList(b.authors) || b.title))
    : list;
  return sorted.map((c) => formatReference(c, style));
}

/** Report missing / weak bibliographic fields before export. */
export function citationIssues(citation: CitationLike): string[] {
  const issues: string[] = [];
  if (!citation.authors.trim()) issues.push("No author listed");
  if (!citation.year.trim()) issues.push("Missing publication year");
  if (!citation.containerTitle.trim() && ["journal", "conference"].includes(citation.type)) {
    issues.push("Missing journal / conference name");
  }
  if (!citation.doi.trim() && !citation.url.trim()) issues.push("No DOI or URL");
  if (citation.doi && citation.verificationStatus !== "verified") {
    issues.push("DOI not verified against Crossref");
  }
  if (citation.verificationStatus === "manual" && citation.doi) {
    issues.push("DOI present but never checked");
  }
  return issues;
}

export function citationSortKey(citation: CitationLike): string {
  return `${citation.authors} ${citation.year} ${citation.title}`.toLowerCase();
}
