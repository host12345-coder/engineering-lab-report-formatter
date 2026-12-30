import { db } from "@/db";
import { reportExports } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle } from "@/lib/api";
import { getReportBundle } from "@/lib/reports";
import { buildDocumentModel } from "@/lib/doc-model";
import { buildDocx } from "@/lib/export/docx";
import { buildPdf } from "@/lib/export/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "lab-report";
}

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const reportId = Number(id);
    const format = new URL(request.url).searchParams.get("format") === "docx" ? "docx" : "pdf";

    const bundle = await getReportBundle(reportId, user.id);
    if (!bundle) return fail("Report not found.", 404);
    const model = buildDocumentModel(bundle);

    let buffer: Buffer;
    try {
      buffer = format === "docx" ? await buildDocx(model) : await buildPdf(model);
    } catch (error) {
      console.error("[export] generation failed", error);
      return fail("Document generation failed. Check that uploaded images are PNG or JPEG, then retry.", 500);
    }

    const filename = `${slugify(bundle.report.title)}-${new Date().toISOString().slice(0, 10)}.${format}`;
    await db.insert(reportExports).values({
      reportId,
      userId: user.id,
      format,
      style: model.style,
      filename,
      sizeBytes: buffer.byteLength,
    });

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          format === "docx"
            ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            : "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  });
}
