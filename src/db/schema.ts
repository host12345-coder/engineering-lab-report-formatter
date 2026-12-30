import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/* ------------------------------------------------------------------ */
/* Users & sessions                                                    */
/* ------------------------------------------------------------------ */

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    institution: text("institution").notNull().default(""),
    department: text("department").notNull().default(""),
    studentId: text("student_id").notNull().default(""),
    program: text("program").notNull().default(""),
    preferredStyle: text("preferred_style").notNull().default("IEEE"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const passwordResets = sqliteTable(
  "password_resets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [uniqueIndex("password_resets_token_unique").on(table.token)],
);

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export const templates = sqliteTable(
  "templates",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    discipline: text("discipline").notNull(),
    defaultStyle: text("default_style").notNull(),
    sectionBlueprint: text("section_blueprint", { mode: "json" })
      .$type<{ kind: string; heading: string }[]>()
      .notNull(),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [uniqueIndex("templates_slug_unique").on(table.slug)],
);

/* ------------------------------------------------------------------ */
/* Reports, sections, blocks                                           */
/* ------------------------------------------------------------------ */

export const reports = sqliteTable(
  "reports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    templateId: integer("template_id").references(() => templates.id, { onDelete: "set null" }),
    title: text("title").notNull().default("Untitled lab report"),
    style: text("style").notNull().default("IEEE"),
    status: text("status").notNull().default("draft"),
    course: text("course").notNull().default(""),
    subject: text("subject").notNull().default(""),
    experimentNumber: text("experiment_number").notNull().default(""),
    experimentDate: text("experiment_date").notNull().default(""),
    studentName: text("student_name").notNull().default(""),
    studentId: text("student_id").notNull().default(""),
    instructor: text("instructor").notNull().default(""),
    institution: text("institution").notNull().default(""),
    department: text("department").notNull().default(""),
    abstract: text("abstract").notNull().default(""),
    keywords: text("keywords").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [index("reports_user_idx").on(table.userId)],
);

export const reportSections = sqliteTable(
  "report_sections",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    reportId: integer("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    heading: text("heading").notNull(),
    content: text("content").notNull().default(""),
    position: integer("position").notNull().default(0),
    included: integer("included", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [index("report_sections_report_idx").on(table.reportId)],
);

export type ReportBlockData = {
  // table
  columns?: string[];
  rows?: string[][];
  // equation / code
  latex?: string;
  language?: string;
  code?: string;
  // figure
  uploadId?: number;
  width?: number;
  alt?: string;
  /** explicit numbering override is intentionally not supported: numbers are automatic */
};

export const reportBlocks = sqliteTable(
  "report_blocks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    reportId: integer("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    sectionId: integer("section_id").references(() => reportSections.id, { onDelete: "set null" }),
    type: text("type").notNull(), // figure | table | equation | code
    caption: text("caption").notNull().default(""),
    position: integer("position").notNull().default(0),
    data: text("data", { mode: "json" }).$type<ReportBlockData>().notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [index("report_blocks_report_idx").on(table.reportId)],
);

/* ------------------------------------------------------------------ */
/* Citations                                                           */
/* ------------------------------------------------------------------ */

export const citations = sqliteTable(
  "citations",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reportId: integer("report_id").references(() => reports.id, { onDelete: "cascade" }),
    type: text("type").notNull().default("journal"),
    authors: text("authors").notNull().default(""),
    title: text("title").notNull(),
    containerTitle: text("container_title").notNull().default(""),
    publisher: text("publisher").notNull().default(""),
    year: text("year").notNull().default(""),
    volume: text("volume").notNull().default(""),
    issue: text("issue").notNull().default(""),
    pages: text("pages").notNull().default(""),
    doi: text("doi").notNull().default(""),
    url: text("url").notNull().default(""),
    accessed: text("accessed").notNull().default(""),
    verificationStatus: text("verification_status").notNull().default("manual"),
    verificationMessage: text("verification_message").notNull().default(""),
    crossrefMetadata: text("crossref_metadata", { mode: "json" }).$type<Record<string, unknown>>(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("citations_user_idx").on(table.userId),
    index("citations_report_idx").on(table.reportId),
  ],
);

/* ------------------------------------------------------------------ */
/* Uploads & exports                                                   */
/* ------------------------------------------------------------------ */

export const uploadedFiles = sqliteTable(
  "uploaded_files",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reportId: integer("report_id").references(() => reports.id, { onDelete: "cascade" }),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    dataUrl: text("data_url").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [index("uploaded_files_report_idx").on(table.reportId)],
);

export const reportExports = sqliteTable(
  "report_exports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    reportId: integer("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    format: text("format").notNull(), // docx | pdf
    style: text("style").notNull(),
    filename: text("filename").notNull(),
    sizeBytes: integer("size_bytes").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("report_exports_user_idx").on(table.userId),
    index("report_exports_report_idx").on(table.reportId),
  ],
);

export type User = typeof users.$inferSelect;
export type Template = typeof templates.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type ReportSection = typeof reportSections.$inferSelect;
export type ReportBlock = typeof reportBlocks.$inferSelect;
export type Citation = typeof citations.$inferSelect;
export type UploadedFile = typeof uploadedFiles.$inferSelect;
export type ReportExport = typeof reportExports.$inferSelect;
