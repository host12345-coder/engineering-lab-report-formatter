# LabFormat AI — Engineering Lab Report & Citation Auto-Formatter

**Project #018 · Department of Software Engineering Technology, Punjab Tianjin University of Technology**
Professor: Dr. Zaigham Mushtaq · Category: EdTech, Academic & Student Productivity Tools

LabFormat AI turns raw laboratory observations, code and graph screenshots into a
properly formatted engineering lab report — IEEE, ACM or APA 7 — with automatic
heading/table/figure/equation numbering, LaTeX equations, syntax-highlighted code,
Crossref-checked references, and one-click **Word (.docx)** / **PDF** export.

---

## Quick start

### Requirements
- Node.js **20+** (tested on Node 24)
- npm

No database server is required: the app ships with a file-based **SQLite** database
(`data/labformat.db`) that is created and migrated automatically on first run.

### Run it
```bash
npm install
npm run dev
```
Open **http://localhost:3000**

### Demo account
| Email | Password |
|---|---|
| `demo@labformat.ai` | `Demo1234` |

The demo account is seeded on first use and includes a completed IEEE lab report
with tables, equations, code and references, so you can preview and export
immediately.

### Production build
```bash
npm run build
npm start
```

---

## Environment variables

Copy `.env.local` and adjust as needed:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_FILE` | no | SQLite file path (default `./data/labformat.db`) |
| `GEMINI_API_KEY` | no | Enables the optional AI writing assistant |
| `GEMINI_MODEL` | no | Gemini model id (default `gemini-2.0-flash`) |
| `CROSSREF_MAILTO` | no | Polite-pool contact address for the Crossref API |
| `COOKIE_SECURE` | no | Force `Secure` session cookies (set to `true` when serving over HTTPS without a proxy header) |

API keys are read **only on the server** — none are exposed to the browser.

---

## Features

### Reports & editor
- Student registration, login, logout, password recovery, profile management.
- Dashboard with report counts, drafts/completed, recent exports and templates.
- Fifteen structured lab sections (objective, theory, methodology, observations,
  results, discussion, conclusion, references, …), reorderable, hideable.
- Markdown-style rich text (bold, italic, underline, lists, sub-headings).
- Debounced autosave for section content and report metadata.
- Report preview that mirrors the exported document exactly.

### Formatting engines (IEEE · ACM · APA 7)
Genuinely separate rule sets — not one reskinned template:

| | IEEE | ACM | APA 7 |
|---|---|---|---|
| Body | 10 pt Times, justified | 10 pt serif, left | 12 pt Times, double-spaced |
| Headings | ROMAN numerals | 1, 1.1 decimal | unnumbered levels |
| Margins | 0.75 in | 1 in | 1 in |
| Running head | footer page number | header + page number | header + page number |
| Figures / tables | `Fig. 1.` below / `TABLE I.` above | `Figure 1:` below | bold label above |
| References | `[1]` numeric | `[1]` numeric, DOI-first | author–date, hanging indent |

Tables, figures, equations and code listings are numbered automatically in document
order, in every style.

### Citations & Crossref
- Search or resolve DOIs against the live **Crossref REST API** (server-side).
- Metadata merge (title, authors, venue, year, volume, issue, pages, publisher).
- Honest verification states: a DOI is labelled **verified** only after Crossref
  actually returns the record. Failed lookups stay unverified with the reason stored.
- Editing a DOI invalidates any previous verification claim.
- Manual entries are fully supported; missing fields are flagged before export.
- Bibliography generated in IEEE, ACM or APA 7 formatting.

### Code highlighter
- C, C++, C#, Python, Java, JavaScript, HTML, CSS, SQL (+ plain text).
- Dependency-free tokenizer shared by the editor, preview, DOCX and PDF pipelines.
- Copy-to-clipboard, monospaced output, automatic listing captions.

### Tables & equations
- Table builder with add/remove rows and columns and editable cells.
- LaTeX equations previewed with **KaTeX**, rendered with automatic `(n)` numbers.

### Figures
- Upload graphs, circuit diagrams and screenshots (PNG/JPEG/GIF/WebP, ≤ 3 MB).
- Captioning, width control and automatic figure numbering.
- Embedded in both DOCX and PDF exports.

### AI writing assistant (optional)
- Powered by the **Gemini API** when `GEMINI_API_KEY` is configured.
- Modes: improve clarity, suggest structure, summarise findings, organise raw
  observations, formatting checklist.
- Never invents results, measurements or citations; suggestions are shown for the
  student to apply — nothing is written to the report automatically.
- When no key is configured the endpoint responds with a clear “not configured”
  message instead of faking output.

### Exports
- **Word (.docx)** via `docx`: editable document, heading styles, tables, numbered
  equations, embedded images, syntax-coloured code, formatted references.
- **PDF** via PDFKit: real margins, running heads, page numbers, page-safe tables,
  shaded code listings, numbered equations, embedded figures.
- Export history is stored and shown on the dashboard.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Start the production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run db:generate` | Generate SQL migrations after schema changes |
| `npm run db:push` | Push schema directly to the SQLite file |
| `npm run db:studio` | Open Drizzle Studio |

Migrations live in `drizzle/` and are applied automatically at startup, so a fresh
clone works with `npm install && npm run dev`.

---

## Project structure

```
src/
  app/
    (auth)/            login, register, forgot-password, reset-password
    (app)/             dashboard, reports, editor, preview, templates,
                       citations, settings, help
    api/               REST endpoints (auth, reports, sections, blocks,
                       citations, crossref, uploads, ai, export, profile)
  components/          UI library, shell, forms, editor workspace
  db/                  Drizzle schema + SQLite client (auto-migrated)
  lib/
    styles.ts          IEEE / ACM / APA rule sets
    doc-model.ts       shared document model (preview + exports)
    citations.ts       IEEE / ACM / APA reference & in-text formatting
    crossref.ts        server-side Crossref client
    highlight.ts       dependency-free syntax highlighter
    latex.ts           LaTeX → Unicode for exports
    markdown.ts        lightweight Markdown parser
    export/            DOCX (docx) and PDF (PDFKit) pipelines
drizzle/               SQL migrations
data/                  runtime SQLite database (git-ignored)
```

---

## Milestone mapping

| Month | Deliverable | Where |
|---|---|---|
| 1 | IEEE template parser & Markdown editor | `lib/styles.ts`, `lib/markdown.ts`, `components/editor/*` |
| 2 | Crossref DOI citation auto-fetcher | `lib/crossref.ts`, `api/crossref`, `api/citations` |
| 3 | Code syntax highlighter & table generator | `lib/highlight.ts`, `components/editor/BlocksManager.tsx` |
| 4 | Word export integration & faculty evaluation | `lib/export/docx.ts`, `lib/export/pdf.ts`, demo account |

---

## Security notes

- Passwords hashed with salted **scrypt**; HTTP-only, SameSite session cookies.
- Every report/section/block/citation query is scoped to the signed-in user.
- Uploads validated by MIME type, base64 structure and size before storage.
- API keys remain in server environment variables.

---

## Database

SQLite is the default for development (as recommended for this project). The schema
is defined with Drizzle ORM in `src/db/schema.ts`. Because Drizzle sits between the
app and the database, a production deployment can switch to PostgreSQL by swapping
the driver and column types in one place (`src/db/`), keeping the rest of the
application unchanged.
