import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { citations } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { CITATION_TYPES } from "@/lib/citations";
import { CrossrefError, fetchCrossrefDoi, normalizeDoi } from "@/lib/crossref";
import { citationsForUser } from "@/lib/reports";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const rows = await citationsForUser(user.id);
    return ok({ citations: rows });
  });
}

/** Library-level reference (no report attached yet). */
export async function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(request);
    let authors = str(body.authors, 800).trim();
    let title = str(body.title, 600).trim();
    let containerTitle = str(body.containerTitle, 400).trim();
    let publisher = str(body.publisher, 240).trim();
    let year = str(body.year, 12).trim();
    let volume = str(body.volume, 40).trim();
    let issue = str(body.issue, 40).trim();
    let pages = str(body.pages, 60).trim();
    let doi = normalizeDoi(str(body.doi, 200));
    let url = str(body.url, 500).trim();
    let type = str(body.type, 24);
    let verificationStatus = "manual";
    let verificationMessage = "Entered manually from the source. Not checked against Crossref.";
    let crossrefMetadata: Record<string, unknown> | null = null;
    if (!title) return fail("A reference needs at least a title.");
    if (!CITATION_TYPES.some((t) => t.value === type)) type = "journal";

    if (body.verify === true) {
      if (!doi) return fail("Add a DOI before requesting Crossref verification.");
      try {
        const work = await fetchCrossrefDoi(doi);
        doi = work.doi;
        title = work.title || title;
        authors = authors || work.authors;
        containerTitle = containerTitle || work.containerTitle;
        publisher = publisher || work.publisher;
        year = work.year || year;
        volume = work.volume || volume;
        issue = work.issue || issue;
        pages = work.pages || pages;
        url = url || work.url;
        type = work.type;
        verificationStatus = "verified";
        verificationMessage = "DOI resolved through the Crossref REST API.";
        crossrefMetadata = work.raw;
      } catch (error) {
        if (error instanceof CrossrefError) {
          verificationStatus = "unverified";
          verificationMessage = error.message;
        } else {
          throw error;
        }
      }
    }

    const [citation] = await db
      .insert(citations)
      .values({
        userId: user.id,
        reportId: null,
        type,
        authors,
        title,
        containerTitle,
        publisher,
        year,
        volume,
        issue,
        pages,
        doi,
        url,
        accessed: str(body.accessed, 40).trim(),
        verificationStatus,
        verificationMessage,
        crossrefMetadata,
      })
      .returning();
    return ok({ citation }, { status: 201 });
  });
}

export async function DELETE(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(request);
    const id = Number(body.id);
    if (!Number.isFinite(id)) return fail("A reference id is required.");
    await db.delete(citations).where(and(eq(citations.id, id), eq(citations.userId, user.id)));
    return ok({ success: true });
  });
}
