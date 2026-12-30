import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reportExports } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getReportBundle } from "@/lib/reports";
import { EditorWorkspace } from "@/components/editor/EditorWorkspace";

export const dynamic = "force-dynamic";

export default async function ReportEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const reportId = Number(id);
  if (!Number.isFinite(reportId)) notFound();

  const bundle = await getReportBundle(reportId, user.id);
  if (!bundle) notFound();

  const exports = await db
    .select()
    .from(reportExports)
    .where(eq(reportExports.reportId, reportId))
    .orderBy(desc(reportExports.createdAt))
    .limit(6);

  const aiConfigured = Boolean(
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_API_KEY,
  );
  const aiModel = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

  return (
    <EditorWorkspace
      report={bundle.report}
      sections={bundle.sections}
      blocks={bundle.blocks}
      citations={bundle.citations}
      uploads={bundle.uploads.map((upload) => ({
        id: upload.id,
        filename: upload.filename,
        sizeBytes: upload.sizeBytes,
        dataUrl: upload.dataUrl,
      }))}
      exports={exports}
      aiConfigured={aiConfigured}
      aiModel={aiModel}
    />
  );
}
