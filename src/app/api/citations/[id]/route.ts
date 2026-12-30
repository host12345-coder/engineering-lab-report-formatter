import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { citations } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { CITATION_TYPES } from "@/lib/citations";

export const runtime = "nodejs";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson<Record<string, unknown>>(request);
    const [existing] = await db
      .select()
      .from(citations)
      .where(and(eq(citations.id, Number(id)), eq(citations.userId, user.id)))
      .limit(1);
    if (!existing) return fail("Reference not found.", 404);

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    const fields = ["authors", "title", "containerTitle", "publisher", "year", "volume", "issue", "pages", "url", "accessed"] as const;
    for (const field of fields) {
      if (field in body) updates[field] = str(body[field], field === "authors" ? 800 : 500).trim();
    }
    if ("doi" in body) {
      const newDoi = str(body.doi, 200).trim();
      updates.doi = newDoi;
      if (newDoi !== existing.doi) {
        // Editing the DOI invalidates a previous verification claim.
        updates.verificationStatus = "manual";
        updates.verificationMessage = "DOI edited manually — re-run Crossref verification to confirm it.";
        updates.crossrefMetadata = null;
      }
    }
    if (typeof body.type === "string" && CITATION_TYPES.some((t) => t.value === body.type)) updates.type = body.type;
    if (typeof body.reportId === "number" || body.reportId === null) {
      updates.reportId = body.reportId ? Number(body.reportId) : null;
    }

    const [citation] = await db.update(citations).set(updates).where(eq(citations.id, existing.id)).returning();
    return ok({ citation });
  });
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const deleted = await db
      .delete(citations)
      .where(and(eq(citations.id, Number(id)), eq(citations.userId, user.id)))
      .returning({ id: citations.id });
    if (!deleted.length) return fail("Reference not found.", 404);
    return ok({ success: true });
  });
}
