import { requireUser } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { CrossrefError, fetchCrossrefDoi, normalizeDoi, searchCrossref } from "@/lib/crossref";

export const runtime = "nodejs";

/** GET /api/crossref?doi=10.xxxx/...  or  /api/crossref?q=search terms */
export async function GET(request: Request) {
  return handle(async () => {
    await requireUser();
    const url = new URL(request.url);
    const doi = url.searchParams.get("doi");
    const query = url.searchParams.get("q");
    try {
      if (doi) {
        const work = await fetchCrossrefDoi(doi);
        return ok({ verified: true, source: "Crossref", doi: normalizeDoi(doi), work });
      }
      if (query) {
        const results = await searchCrossref(query);
        return ok({ verified: false, source: "Crossref search", results });
      }
      return ok({ error: "Provide a doi or q query parameter." }, { status: 400 });
    } catch (error) {
      if (error instanceof CrossrefError) {
        return ok({ verified: false, error: error.message }, { status: error.status });
      }
      throw error;
    }
  });
}
