import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reportBlocks, reports } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";

export const runtime = "nodejs";

async function ownedBlock(blockId: number, userId: number) {
  const [row] = await db
    .select({ block: reportBlocks, reportId: reports.id })
    .from(reportBlocks)
    .innerJoin(reports, eq(reports.id, reportBlocks.reportId))
    .where(and(eq(reportBlocks.id, blockId), eq(reports.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const owned = await ownedBlock(Number(id), user.id);
    if (!owned) return fail("Block not found.", 404);
    const body = await readJson<Record<string, unknown>>(request);
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if ("caption" in body) updates.caption = str(body.caption, 400).trim();
    if ("sectionId" in body) {
      const sectionId = Number(body.sectionId);
      updates.sectionId = Number.isFinite(sectionId) && sectionId > 0 ? sectionId : null;
    }
    if ("position" in body) updates.position = Number(body.position) || 0;
    if (body.data && typeof body.data === "object") {
      const incoming = body.data as Record<string, unknown>;
      updates.data = { ...owned.block.data, ...incoming };
    }
    const [block] = await db.update(reportBlocks).set(updates).where(eq(reportBlocks.id, owned.block.id)).returning();
    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, owned.reportId));
    return ok({ block });
  });
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const owned = await ownedBlock(Number(id), user.id);
    if (!owned) return fail("Block not found.", 404);
    await db.delete(reportBlocks).where(eq(reportBlocks.id, owned.block.id));
    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, owned.reportId));
    return ok({ success: true });
  });
}
