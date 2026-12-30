import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reportSections, reports, templates } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { isStyleKey } from "@/lib/styles";
import { standardSections } from "@/lib/seed";
import { listReports } from "@/lib/reports";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const rows = await listReports(user.id);
    return ok({ reports: rows });
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(request);
    const title = str(body.title, 300).trim() || "Untitled lab report";
    const styleInput = str(body.style, 8);
    const style = isStyleKey(styleInput) ? styleInput : user.preferredStyle;
    const templateId = Number(body.templateId);
    let blueprint = standardSections();
    let resolvedTemplateId: number | null = null;

    if (Number.isFinite(templateId) && templateId > 0) {
      const [template] = await db
        .select()
        .from(templates)
        .where(and(eq(templates.id, templateId), eq(templates.isActive, true)))
        .limit(1);
      if (!template) return fail("That template could not be found.", 404);
      blueprint = template.sectionBlueprint.map((s) => ({ kind: s.kind, heading: s.heading }));
      resolvedTemplateId = template.id;
      if (!isStyleKey(styleInput)) {
        // fall back to the template default when the client did not choose
      }
    }

    const [report] = await db
      .insert(reports)
      .values({
        userId: user.id,
        templateId: resolvedTemplateId,
        title,
        style: isStyleKey(styleInput) ? styleInput : style,
        course: str(body.course, 200).trim(),
        subject: str(body.subject, 200).trim() || "Project 1 (Lab)",
        experimentNumber: str(body.experimentNumber, 40).trim(),
        experimentDate: str(body.experimentDate, 40).trim() || new Date().toISOString().slice(0, 10),
        studentName: str(body.studentName, 160).trim() || user.name,
        studentId: str(body.studentId, 80).trim() || user.studentId,
        instructor: str(body.instructor, 160).trim(),
        institution: str(body.institution, 200).trim() || user.institution,
        department: str(body.department, 200).trim() || user.department,
      })
      .returning();

    if (blueprint.length) {
      await db.insert(reportSections).values(
        blueprint.map((section, index) => ({
          reportId: report.id,
          kind: section.kind,
          heading: section.heading,
          position: index,
          content: "",
        })),
      );
    }

    return ok({ report }, { status: 201 });
  });
}

export async function DELETE(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(request);
    const id = Number(body.id);
    if (!Number.isFinite(id)) return fail("A report id is required.");
    await db.delete(reports).where(and(eq(reports.id, id), eq(reports.userId, user.id)));
    const remaining = await db.select({ id: reports.id }).from(reports).where(eq(reports.userId, user.id)).orderBy(asc(reports.id));
    return ok({ success: true, remaining: remaining.length });
  });
}
