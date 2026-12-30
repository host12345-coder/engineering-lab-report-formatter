"use client";

import { useState } from "react";
import katex from "katex";
import type { ReportBlock, ReportBlockData } from "@/db/schema";
import { CODE_LANGUAGES } from "@/lib/highlight";
import { Alert, Icon } from "@/components/ui";

type UploadMeta = { id: number; filename: string; sizeBytes: number; dataUrl?: string };
type BlockType = "table" | "equation" | "code" | "figure";

const TYPE_LABEL: Record<BlockType, string> = {
  table: "Table",
  equation: "Equation",
  code: "Code listing",
  figure: "Figure",
};

function equationHtml(latex: string): { html: string; error: boolean } {
  try {
    return { html: katex.renderToString(latex, { throwOnError: true, displayMode: true }), error: false };
  } catch {
    return { html: "", error: true };
  }
}

function KaTeXPreview({ latex }: { latex: string }) {
  const rendered = equationHtml(latex);
  if (!latex.trim()) return <p className="text-[11px] italic text-slate-400">Live preview appears here.</p>;
  if (rendered.error) return <p className="text-[11px] text-[#b91c1c]">LaTeX could not be parsed — check your braces.</p>;
  return <div className="overflow-x-auto py-1" dangerouslySetInnerHTML={{ __html: rendered.html }} />;
}

const EMPTY_TABLE: ReportBlockData = {
  columns: ["Trial", "Measured", "Expected"],
  rows: [
    ["1", "", ""],
    ["2", "", ""],
  ],
};

export function BlocksManager({
  reportId,
  sections,
  initialBlocks,
  initialUploads,
  onChange,
}: {
  reportId: number;
  sections: { id: number; heading: string }[];
  initialBlocks: ReportBlock[];
  initialUploads: UploadMeta[];
  onChange: (blocks: ReportBlock[], uploads: UploadMeta[]) => void;
}) {
  const [blocks, setBlocks] = useState<ReportBlock[]>(initialBlocks);
  const [uploads, setUploads] = useState<UploadMeta[]>(initialUploads);
  const [type, setType] = useState<BlockType>("table");
  const [sectionId, setSectionId] = useState<string>(sections[0] ? String(sections[0].id) : "");
  const [caption, setCaption] = useState("");
  const [latex, setLatex] = useState("P = V I \\cos\\theta");
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [width, setWidth] = useState(70);
  const [uploadId, setUploadId] = useState<number | null>(null);
  const [tableDraft, setTableDraft] = useState<ReportBlockData>({ ...EMPTY_TABLE });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "success" | "warn" | "danger"; text: string } | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [editState, setEditState] = useState<{ caption: string; sectionId: string; data: ReportBlockData }>({
    caption: "",
    sectionId: "",
    data: {},
  });

  function publish(nextBlocks: ReportBlock[], nextUploads: UploadMeta[] = uploads) {
    setBlocks(nextBlocks);
    setUploads(nextUploads);
    onChange(nextBlocks, nextUploads);
  }

  async function addBlock() {
    setBusy(true);
    setMessage(null);
    let data: ReportBlockData;
    if (type === "table") data = tableDraft;
    else if (type === "equation") data = { latex };
    else if (type === "code") data = { code, language };
    else {
      if (!uploadId) {
        setMessage({ tone: "warn", text: "Upload an image first, then insert the figure." });
        setBusy(false);
        return;
      }
      data = { uploadId, width };
    }
    try {
      const response = await fetch(`/api/reports/${reportId}/blocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, caption, sectionId: sectionId ? Number(sectionId) : null, data }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: payload.error || "The block could not be inserted." });
        return;
      }
      publish([...blocks, payload.block as ReportBlock]);
      setMessage({ tone: "success", text: `${TYPE_LABEL[type]} inserted and numbered automatically.` });
      setCaption("");
      setCode("");
      setUploadId(null);
      setTableDraft({ ...EMPTY_TABLE });
    } catch {
      setMessage({ tone: "danger", text: "Network error while inserting the block." });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(file: File | null) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(file.type)) {
      setMessage({ tone: "danger", text: "Only PNG, JPEG, GIF or WebP images are accepted." });
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setMessage({ tone: "danger", text: "That image is larger than 3 MB. Compress it and try again." });
      return;
    }
    setBusy(true);
    setMessage(null);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }).catch(() => "");
    if (!dataUrl) {
      setBusy(false);
      setMessage({ tone: "danger", text: "The image could not be read." });
      return;
    }
    try {
      const response = await fetch("/api/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, filename: file.name, mimeType: file.type, dataUrl }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: payload.error || "The upload failed." });
        return;
      }
      const meta = payload.file as UploadMeta;
      const nextUploads = [...uploads, { ...meta, dataUrl }];
      setUploads(nextUploads);
      onChange(blocks, nextUploads);
      setUploadId(meta.id);
      setMessage({ tone: "success", text: `${meta.filename} uploaded. Add a caption and insert it as a figure.` });
    } catch {
      setMessage({ tone: "danger", text: "Network error during upload." });
    } finally {
      setBusy(false);
    }
  }

  async function saveBlock(id: number) {
    setBusy(true);
    try {
      const response = await fetch(`/api/blocks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption: editState.caption,
          sectionId: editState.sectionId ? Number(editState.sectionId) : null,
          data: editState.data,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: payload.error || "Could not update the block." });
        return;
      }
      const updated = payload.block as ReportBlock;
      publish(blocks.map((b) => (b.id === id ? updated : b)));
      setEditing(null);
      setMessage({ tone: "success", text: "Block updated." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteBlock(id: number) {
    setBusy(true);
    try {
      const response = await fetch(`/api/blocks/${id}`, { method: "DELETE" });
      if (response.ok) publish(blocks.filter((b) => b.id !== id));
    } finally {
      setBusy(false);
    }
  }

  function updateTable(path: "cell" | "column", row: number, col: number, value: string, target: "draft" | "edit") {
    const apply = (data: ReportBlockData): ReportBlockData => {
      if (path === "column") {
        const columns = [...(data.columns ?? [])];
        columns[col] = value;
        return { ...data, columns };
      }
      const rows = (data.rows ?? []).map((r) => [...r]);
      while (rows.length <= row) rows.push([]);
      while (rows[row].length < (data.columns ?? []).length) rows[row].push("");
      rows[row][col] = value;
      return { ...data, rows };
    };
    if (target === "draft") setTableDraft(apply(tableDraft));
    else setEditState({ ...editState, data: apply(editState.data) });
  }

  function tableMutation(action: "row+" | "row-" | "col+" | "col-", target: "draft" | "edit") {
    const data = target === "draft" ? tableDraft : editState.data;
    let columns = [...(data.columns ?? ["Column 1"])];
    let rows = (data.rows ?? []).map((r) => [...r]);
    if (action === "row+") rows.push(new Array(columns.length).fill(""));
    if (action === "row-") rows = rows.slice(0, -1);
    if (action === "col+") {
      columns.push(`Column ${columns.length + 1}`);
      rows = rows.map((r) => [...r, ""]);
    }
    if (action === "col-") {
      columns = columns.slice(0, -1);
      rows = rows.map((r) => r.slice(0, -1));
    }
    if (!columns.length) columns = ["Column 1"];
    const next = { ...data, columns, rows };
    if (target === "draft") setTableDraft(next);
    else setEditState({ ...editState, data: next });
  }

  function renderTableEditor(target: "draft" | "edit") {
    const data = target === "draft" ? tableDraft : editState.data;
    return (
      <div className="space-y-2">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr>
                {(data.columns ?? []).map((column, colIndex) => (
                  <th key={colIndex} className="border border-[var(--line)] bg-[#f8fafc] p-1">
                    <input
                      className="w-full bg-transparent px-1 py-0.5 text-[11px] font-semibold outline-none"
                      value={column}
                      onChange={(event) => updateTable("column", 0, colIndex, event.target.value, target)}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data.rows ?? []).map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {(data.columns ?? []).map((_, colIndex) => (
                    <td key={colIndex} className="border border-[var(--line)] p-0.5">
                      <input
                        className="w-full bg-transparent px-1 py-0.5 text-[11px] outline-none"
                        value={row[colIndex] ?? ""}
                        onChange={(event) => updateTable("cell", rowIndex, colIndex, event.target.value, target)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button className="btn btn-secondary btn-sm" onClick={() => tableMutation("row+", target)} type="button">+ Row</button>
          <button className="btn btn-secondary btn-sm" onClick={() => tableMutation("row-", target)} type="button">− Row</button>
          <button className="btn btn-secondary btn-sm" onClick={() => tableMutation("col+", target)} type="button">+ Column</button>
          <button className="btn btn-secondary btn-sm" onClick={() => tableMutation("col-", target)} type="button">− Column</button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
      <div className="card p-4">
        <p className="text-sm font-semibold text-[var(--navy)]">Insert experimental content</p>
        <p className="mt-1 text-[11.5px] text-slate-500">
          Tables, figures, equations and listings are numbered automatically in the order they appear in the document.
        </p>
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-[#f1f5f9] p-1">
          {(["table", "equation", "code", "figure"] as BlockType[]).map((option) => (
            <button
              key={option}
              onClick={() => setType(option)}
              className={`rounded-md px-1 py-1.5 text-[11.5px] font-semibold capitalize transition ${
                type === option ? "bg-white text-[var(--navy)] shadow-sm" : "text-slate-500 hover:text-[var(--navy)]"
              }`}
            >
              {TYPE_LABEL[option]}
            </button>
          ))}
        </div>

        {message && (
          <div className="mt-3">
            <Alert tone={message.tone}>{message.text}</Alert>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div>
            <label className="label">Place in section</label>
            <select className="select" value={sectionId} onChange={(event) => setSectionId(event.target.value)}>
              <option value="">End of document (supplementary material)</option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.heading}
                </option>
              ))}
            </select>
          </div>

          {type !== "equation" && (
            <div>
              <label className="label">Caption</label>
              <input
                className="input"
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder={type === "table" ? "Measured values for trial runs" : type === "code" ? "Dijkstra implementation" : "Output of the shortest path search"}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                The style engine adds the label and number (for example “TABLE I.” for IEEE) — don’t type it yourself.
              </p>
            </div>
          )}

          {type === "table" && renderTableEditor("draft")}

          {type === "equation" && (
            <div className="space-y-2">
              <label className="label">LaTeX equation</label>
              <textarea
                className="textarea font-mono text-[12px]"
                style={{ minHeight: 80 }}
                value={latex}
                onChange={(event) => setLatex(event.target.value)}
                placeholder="\eta = \frac{P_{out}}{P_{in}} \times 100"
              />
              <div className="rounded-lg border border-[var(--line)] bg-[#fbfcfe] p-2">
                <KaTeXPreview latex={latex} />
              </div>
            </div>
          )}

          {type === "code" && (
            <div className="space-y-2">
              <div>
                <label className="label">Language</label>
                <select className="select" value={language} onChange={(event) => setLanguage(event.target.value)}>
                  {CODE_LANGUAGES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <label className="label">Code</label>
              <textarea
                className="textarea font-mono text-[12px]"
                style={{ minHeight: 160 }}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder={"def dijkstra(graph, source):\n    ..."}
                spellCheck={false}
              />
            </div>
          )}

          {type === "figure" && (
            <div className="space-y-2">
              <label className="label">Upload graph, diagram or screenshot</label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                className="block w-full cursor-pointer rounded-lg border border-dashed border-[#c7d2e1] bg-[#fbfcfe] p-3 text-[12px] text-slate-500 file:mr-2 file:rounded-md file:border-0 file:bg-[var(--navy)] file:px-2.5 file:py-1.5 file:text-[11px] file:font-semibold file:text-white"
                onChange={(event) => handleUpload(event.target.files?.[0] ?? null)}
              />
              <p className="text-[11px] text-slate-400">PNG, JPEG, GIF or WebP up to 3 MB. Stored per report and only visible to you.</p>
              {uploadId && (
                <div className="space-y-2 rounded-lg border border-[var(--line)] p-2">
                  <p className="text-[11.5px] font-medium text-[#0f766e]">Image ready: {uploads.find((u) => u.id === uploadId)?.filename}</p>
                  <label className="label">Display width: {width}%</label>
                  <input type="range" min={30} max={100} value={width} onChange={(event) => setWidth(Number(event.target.value))} className="w-full" />
                </div>
              )}
              {uploads.length > 0 && (
                <div>
                  <label className="label">Or choose an existing upload</label>
                  <select className="select" value={uploadId ?? ""} onChange={(event) => setUploadId(Number(event.target.value) || null)}>
                    <option value="">Select an uploaded image</option>
                    {uploads.map((upload) => (
                      <option key={upload.id} value={upload.id}>
                        {upload.filename}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <button className="btn btn-primary w-full" onClick={addBlock} disabled={busy}>
            <Icon name="plus" size={15} />
            {busy ? "Working…" : `Insert ${TYPE_LABEL[type].toLowerCase()}`}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {blocks.length === 0 && (
          <div className="card p-6 text-center">
            <p className="text-sm font-semibold text-[var(--navy)]">No tables, figures or equations yet</p>
            <p className="mt-1 text-xs text-slate-500">Insert your first observation table or equation on the left.</p>
          </div>
        )}
        {blocks.map((block) => {
          const section = sections.find((s) => s.id === block.sectionId);
          const blockType = block.type as BlockType;
          return (
            <div key={block.id} className="card p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="badge badge-neutral">{TYPE_LABEL[blockType] ?? block.type}</span>
                  <p className="mt-1.5 text-[12.5px] font-semibold text-[var(--navy)]">
                    {block.caption || (blockType === "equation" ? "Equation (no caption)" : "Untitled")}
                  </p>
                  <p className="text-[11px] text-slate-400">{section ? `In “${section.heading}”` : "End of document"}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[var(--navy)]"
                    title="Edit block"
                    onClick={() => {
                      setEditing(editing === block.id ? null : block.id);
                      setEditState({
                        caption: block.caption,
                        sectionId: block.sectionId ? String(block.sectionId) : "",
                        data: { ...block.data, columns: [...(block.data.columns ?? [])], rows: (block.data.rows ?? []).map((r) => [...r]) },
                      });
                    }}
                  >
                    <Icon name="settings" size={14} />
                  </button>
                  <button
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#b91c1c]"
                    title="Delete block"
                    onClick={() => deleteBlock(block.id)}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              </div>

              {blockType === "equation" && !editing && (
                <div className="mt-2 rounded-lg bg-[#fbfcfe] p-2">
                  <KaTeXPreview latex={block.data.latex ?? ""} />
                </div>
              )}
              {blockType === "table" && !editing && (
                <div className="mt-2 overflow-x-auto text-[11px]">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr>
                        {(block.data.columns ?? []).map((column, index) => (
                          <th key={index} className="border border-[var(--line)] bg-[#f8fafc] px-1.5 py-1 text-left font-semibold">{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(block.data.rows ?? []).slice(0, 4).map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {(block.data.columns ?? []).map((_, cellIndex) => (
                            <td key={cellIndex} className="border border-[var(--line)] px-1.5 py-1">{row[cellIndex] ?? ""}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {(block.data.rows ?? []).length > 4 && (
                    <p className="mt-1 text-[10px] text-slate-400">+{(block.data.rows ?? []).length - 4} more rows in the document</p>
                  )}
                </div>
              )}
              {blockType === "code" && !editing && (
                <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-[#0f172a] p-2 text-[10.5px] leading-relaxed text-slate-200">
                  {(block.data.code ?? "").slice(0, 600)}
                </pre>
              )}
              {blockType === "figure" && !editing && (
                <div className="mt-2">
                  {uploads.find((u) => u.id === block.data.uploadId)?.dataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={uploads.find((u) => u.id === block.data.uploadId)?.dataUrl}
                      alt={block.data.alt || block.caption || "Uploaded figure"}
                      className="max-h-40 rounded-md border border-[var(--line)] object-contain"
                    />
                  ) : (
                    <p className="text-[11px] text-slate-400">Image attached (load the report preview to view).</p>
                  )}
                </div>
              )}

              {editing === block.id && (
                <div className="mt-3 space-y-2 rounded-lg border border-[var(--line)] bg-[#fbfcfe] p-2.5">
                  {blockType !== "equation" && (
                    <input
                      className="input"
                      value={editState.caption}
                      onChange={(event) => setEditState({ ...editState, caption: event.target.value })}
                      placeholder="Caption"
                    />
                  )}
                  <select
                    className="select"
                    value={editState.sectionId}
                    onChange={(event) => setEditState({ ...editState, sectionId: event.target.value })}
                  >
                    <option value="">End of document</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>{s.heading}</option>
                    ))}
                  </select>
                  {blockType === "equation" && (
                    <textarea
                      className="textarea font-mono text-[12px]"
                      style={{ minHeight: 70 }}
                      value={editState.data.latex ?? ""}
                      onChange={(event) => setEditState({ ...editState, data: { ...editState.data, latex: event.target.value } })}
                    />
                  )}
                  {blockType === "code" && (
                    <>
                      <select
                        className="select"
                        value={editState.data.language ?? "plaintext"}
                        onChange={(event) => setEditState({ ...editState, data: { ...editState.data, language: event.target.value } })}
                      >
                        {CODE_LANGUAGES.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                      <textarea
                        className="textarea font-mono text-[12px]"
                        style={{ minHeight: 140 }}
                        value={editState.data.code ?? ""}
                        onChange={(event) => setEditState({ ...editState, data: { ...editState.data, code: event.target.value } })}
                      />
                    </>
                  )}
                  {blockType === "table" && renderTableEditor("edit")}
                  {blockType === "figure" && (
                    <div className="space-y-1">
                      <label className="label">Display width: {editState.data.width ?? 70}%</label>
                      <input
                        type="range"
                        min={30}
                        max={100}
                        value={editState.data.width ?? 70}
                        className="w-full"
                        onChange={(event) => setEditState({ ...editState, data: { ...editState.data, width: Number(event.target.value) } })}
                      />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button className="btn btn-primary btn-sm" onClick={() => saveBlock(block.id)} disabled={busy}>Save block</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
