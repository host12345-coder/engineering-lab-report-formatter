import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reportSections, reports } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";

export const runtime = "nodejs";

async function ownedReport(reportId: number, userId: number) {
  const [report] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.id, reportId), eq(reports.userId, userId)))
    .limit(1);
  return report ?? null;
}

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const reportId = Number(id);
    if (!(await ownedReport(reportId, user.id))) return fail("Report not found.", 404);
    const body = await readJson<Record<string, unknown>>(request);
    const heading = str(body.heading, 200).trim();
    if (heading.length < 2) return fail("Give the section a heading.");
    const [last] = await db
      .select({ position: reportSections.position })
      .from(reportSections)
      .where(eq(reportSections.reportId, reportId))
      .orderBy(desc(reportSections.position))
      .limit(1);
    const [section] = await db
      .insert(reportSections)
      .values({
        reportId,
        heading,
        kind: str(body.kind, 60).trim() || "custom",
        content: "",
        position: (last?.position ?? -1) + 1,
      })
      .returning();
    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, reportId));
    return ok({ section }, { status: 201 });
  });
}

/** Reorder sections: body = { order: number[] } */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const reportId = Number(id);
    if (!(await ownedReport(reportId, user.id))) return fail("Report not found.", 404);
    const body = await readJson<{ order?: unknown }>(request);
    const order = Array.isArray(body.order) ? body.order.map(Number).filter(Number.isFinite) : [];
    if (!order.length) return fail("Provide the new section order.");
    await Promise.all(
      order.map((sectionId, index) =>
        db
          .update(reportSections)
          .set({ position: index })
          .where(and(eq(reportSections.id, sectionId), eq(reportSections.reportId, reportId))),
      ),
    );
    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, reportId));
    const sections = await db.select().from(reportSections).where(eq(reportSections.reportId, reportId));
    return ok({ sections: sections.sort((a, b) => a.position - b.position) });
  });
}
