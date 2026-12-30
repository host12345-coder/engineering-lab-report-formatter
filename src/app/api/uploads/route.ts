import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports, uploadedFiles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";

export const runtime = "nodejs";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
const MAX_BYTES = 3 * 1024 * 1024;

export async function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(request);
    const reportId = Number(body.reportId);
    const [report] = await db
      .select({ id: reports.id })
      .from(reports)
      .where(and(eq(reports.id, reportId), eq(reports.userId, user.id)))
      .limit(1);
    if (!report) return fail("Report not found.", 404);

    const mimeType = str(body.mimeType, 80).toLowerCase();
    if (!ALLOWED.has(mimeType)) {
      return fail("Only PNG, JPEG, GIF or WebP images can be uploaded.", 415);
    }
    const dataUrl = str(body.dataUrl, 6_000_000);
    const match = /^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
    if (!match) return fail("The uploaded file is not a valid base64 image.", 400);
    const bytes = Math.round((match[2].replace(/\s/g, "").length * 3) / 4);
    if (bytes > MAX_BYTES) return fail("Images must be 3 MB or smaller after optimisation.", 413);
    if (bytes < 32) return fail("That image appears to be empty.", 400);

    const filename = str(body.filename, 260).trim().replace(/[^\w.\- ]/g, "_") || "figure.png";
    const [file] = await db
      .insert(uploadedFiles)
      .values({ userId: user.id, reportId, filename, mimeType, sizeBytes: bytes, dataUrl })
      .returning({ id: uploadedFiles.id, filename: uploadedFiles.filename, mimeType: uploadedFiles.mimeType, sizeBytes: uploadedFiles.sizeBytes });

    await db.update(reports).set({ updatedAt: new Date() }).where(eq(reports.id, reportId));
    return ok({ file }, { status: 201 });
  });
}

export async function DELETE(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(request);
    const id = Number(body.id);
    if (!Number.isFinite(id)) return fail("An upload id is required.");
    await db.delete(uploadedFiles).where(and(eq(uploadedFiles.id, id), eq(uploadedFiles.userId, user.id)));
    return ok({ success: true });
  });
}
