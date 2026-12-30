import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reportBlocks, reports, uploadedFiles, type ReportBlockData } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { CODE_LANGUAGES } from "@/lib/highlight";

export const runtime = "nodejs";

const TYPES = ["figure", "table", "equation", "code"] as const;
type BlockType = (typeof TYPES)[number];

function sanitizeData(type: BlockType, raw: unknown): ReportBlockData | null {
  const data = (raw ?? {}) as Record<string, unknown>;
  if (type === "table") {
    const columns = Array.isArray(data.columns) ? data.columns.map((c) => str(c, 120)) : [];
    const rows = Array.isArray(data.rows)
      ? data.rows
          .filter(Array.isArray)
          .map((row) => (row as unknown[]).slice(0, 12).map((cell) => str(cell, 300)))
      : [];
    if (!columns.length) return null;
    return { columns, rows: rows.slice(0, 200) };
  }
  if (type === "equation") {
    const latex = str(data.latex, 1000).trim();
    if (!latex) return null;
    return { latex };
  }
  if (type === "code") {
    const code = str(data.code, 30000);
    if (!code.trim()) return null;
    const language = CODE_LANGUAGES.some((l) => l.value === str(data.language, 20))
      ? str(data.language, 20)
      : "plaintext";
    return { code, language };
  }
  const uploadId = Number(data.uploadId);
  if (!Number.isFinite(uploadId)) return null;
  return {
    uploadId,
    width: Math.min(100, Math.max(20, Number(data.width) || 70)),
    alt: str(data.alt, 200),
  };
}

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const reportId = Number(id);
    const [report] = await db
      .select({ id: reports.id })
      .from(reports)
      .where(and(eq(reports.id, reportId), eq(reports.userId, user.id)))
      .limit(1);
    if (!report) return fail("Report not found.", 404);

    const body = await readJson<Record<string, unknown>>(request);
    const type = str(body.type, 16) as BlockType;
    if (!TYPES.includes(type)) return fail("Unsupported block type.");
    const data = sanitizeData(type, body.data);
    if (!data) return fail(`The ${type} block is missing required content.`);

    if (type === "figure") {
      const [upload] = await db
        .select({ id: uploadedFiles.id })
        .from(uploadedFiles)
        .where(and(eq(uploadedFiles.id, Number(data.uploadId)), eq(uploadedFiles.userId, user.id)))
        .limit(1);
      if (!upload) return fail("Upload the figure image before inserting it.", 400);
    }

    const sectionIdRaw = Number(body.sectionId);
    const [last] = await db
      .select({ position: reportBlocks.position })
      .from(reportBlocks)
      .where(eq(reportBlocks.reportId, reportId))
      .orderBy(desc(reportBlocks.position))
      .limit(1);

    const [block] = await db
      .insert(reportBlocks)
      .values({
        reportId,
        sectionId: Number.isFinite(sectionIdRaw) && sectionIdRaw > 0 ? sectionIdRaw : null,
        type,
        caption: str(body.caption, 400).trim(),
        position: (last?.position ?? -1) + 1,
        data,
      })
      .returning();
    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, reportId));
    return ok({ block }, { status: 201 });
  });
}
