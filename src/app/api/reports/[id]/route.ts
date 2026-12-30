import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { isStyleKey } from "@/lib/styles";

export const runtime = "nodejs";

const TEXT_FIELDS = [
  "title", "course", "subject", "experimentNumber", "experimentDate", "studentName",
  "studentId", "instructor", "institution", "department", "abstract", "keywords",
] as const;

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const [report] = await db
      .select()
      .from(reports)
      .where(and(eq(reports.id, Number(id)), eq(reports.userId, user.id)))
      .limit(1);
    if (!report) return fail("Report not found.", 404);
    return ok({ report });
  });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson<Record<string, unknown>>(request);
    const updates: Record<string, unknown> = { updatedAt: new Date() };

    for (const field of TEXT_FIELDS) {
      if (field in body) updates[field] = str(body[field], field === "abstract" ? 8000 : 400).trim();
    }
    if (typeof body.style === "string" && isStyleKey(body.style)) updates.style = body.style;
    if (body.status === "draft" || body.status === "completed") updates.status = body.status;

    const [updated] = await db
      .update(reports)
      .set(updates)
      .where(and(eq(reports.id, Number(id)), eq(reports.userId, user.id)))
      .returning();
    if (!updated) return fail("Report not found.", 404);
    return ok({ report: updated });
  });
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const deleted = await db
      .delete(reports)
      .where(and(eq(reports.id, Number(id)), eq(reports.userId, user.id)))
      .returning({ id: reports.id });
    if (!deleted.length) return fail("Report not found.", 404);
    return ok({ success: true });
  });
}
