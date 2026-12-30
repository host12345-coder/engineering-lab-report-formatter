import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  citations,
  reportBlocks,
  reportSections,
  reports,
  uploadedFiles,
  type Citation,
  type Report,
  type ReportBlock,
  type ReportSection,
  type UploadedFile,
} from "@/db/schema";
import type { ReportBundle } from "@/lib/doc-model";

export async function getReportBundle(reportId: number, userId: number): Promise<ReportBundle | null> {
  const [report] = await db
    .select()
    .from(reports)
    .where(and(eq(reports.id, reportId), eq(reports.userId, userId)))
    .limit(1);
  if (!report) return null;
  const [sections, blocks, refs, uploads] = await Promise.all([
    db.select().from(reportSections).where(eq(reportSections.reportId, reportId)).orderBy(asc(reportSections.position)),
    db.select().from(reportBlocks).where(eq(reportBlocks.reportId, reportId)).orderBy(asc(reportBlocks.position)),
    db.select().from(citations).where(eq(citations.reportId, reportId)).orderBy(asc(citations.id)),
    db.select().from(uploadedFiles).where(eq(uploadedFiles.reportId, reportId)),
  ]);
  return { report, sections, blocks, citations: refs, uploads };
}

export async function listReports(userId: number): Promise<Report[]> {
  return db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.updatedAt));
}

export async function deleteReport(reportId: number, userId: number) {
  await db.delete(reports).where(and(eq(reports.id, reportId), eq(reports.userId, userId)));
}

export async function citationsForUser(userId: number): Promise<Citation[]> {
  return db.select().from(citations).where(eq(citations.userId, userId)).orderBy(desc(citations.updatedAt));
}

export async function citationsForReports(userId: number): Promise<Citation[]> {
  const rows = await db.select({ id: reports.id }).from(reports).where(eq(reports.userId, userId));
  if (!rows.length) return [];
  return db
    .select()
    .from(citations)
    .where(inArray(citations.reportId, rows.map((r) => r.id)))
    .orderBy(asc(citations.id));
}

export type { Report, ReportSection, ReportBlock, Citation, UploadedFile };
