import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reportSections, reports } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";

export const runtime = "nodejs";

async function ownedSection(sectionId: number, userId: number) {
  const [row] = await db
    .select({ section: reportSections, reportId: reports.id })
    .from(reportSections)
    .innerJoin(reports, eq(reports.id, reportSections.reportId))
    .where(and(eq(reportSections.id, sectionId), eq(reports.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const owned = await ownedSection(Number(id), user.id);
    if (!owned) return fail("Section not found.", 404);
    const body = await readJson<Record<string, unknown>>(request);
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if ("heading" in body) {
      const heading = str(body.heading, 200).trim();
      if (heading.length < 2) return fail("Heading is too short.");
      updates.heading = heading;
    }
    if ("content" in body) updates.content = str(body.content, 40000);
    if ("included" in body) updates.included = Boolean(body.included);
    if ("position" in body) updates.position = Number(body.position) || 0;
    const [section] = await db.update(reportSections).set(updates).where(eq(reportSections.id, owned.section.id)).returning();
    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, owned.reportId));
    return ok({ section });
  });
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const owned = await ownedSection(Number(id), user.id);
    if (!owned) return fail("Section not found.", 404);
    await db.delete(reportSections).where(eq(reportSections.id, owned.section.id));
    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, owned.reportId));
    return ok({ success: true });
  });
}
