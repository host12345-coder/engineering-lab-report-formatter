"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Citation } from "@/db/schema";
import type { CrossrefWork } from "@/lib/crossref";
import {
  CITATION_TYPES,
  citationIssues,
  formatInTextCitation,
  formatReference,
} from "@/lib/citations";
import { STYLE_KEYS, type StyleKey } from "@/lib/styles";
import { Alert, Icon } from "@/components/ui";

type Mode = "doi" | "search" | "manual";

const EMPTY_FORM = {
  type: "journal",
  authors: "",
  title: "",
  containerTitle: "",
  publisher: "",
  year: "",
  volume: "",
  issue: "",
  pages: "",
  doi: "",
  url: "",
  accessed: "",
};

type FormState = typeof EMPTY_FORM;

export function ReferencesManager({
  initialCitations,
  reportId,
  defaultStyle,
  reportTitles,
  onChange,
}: {
  initialCitations: Citation[];
  reportId: number | null;
  defaultStyle: StyleKey;
  reportTitles?: Record<number, string>;
  onChange?: (citations: Citation[]) => void;
}) {
  const [refs, setRefs] = useState<Citation[]>(initialCitations);
  const [previewStyle, setPreviewStyle] = useState<StyleKey>(defaultStyle);
  const [mode, setMode] = useState<Mode>("doi");
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });
  const [doiInput, setDoiInput] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchResults, setSearchResults] = useState<CrossrefWork[]>([]);
  const [pendingWork, setPendingWork] = useState<CrossrefWork | null>(null);
  const [message, setMessage] = useState<{ tone: "info" | "success" | "warn" | "danger"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<FormState>({ ...EMPTY_FORM });

  const endpoint = reportId ? `/api/reports/${reportId}/citations` : "/api/citations";
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
    onChangeRef.current?.(refs);
  }, [refs, onChange]);

  const set = (key: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function lookupDoi() {
    if (!doiInput.trim()) {
      setMessage({ tone: "warn", text: "Enter a DOI first, for example 10.1002/j.1538-7305.1948.tb01338.x." });
      return;
    }
    setBusy("doi");
    setMessage(null);
    setPendingWork(null);
    try {
      const response = await fetch(`/api/crossref?doi=${encodeURIComponent(doiInput.trim())}`);
      const data = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: data.error || "Crossref could not verify that DOI." });
        return;
      }
      setPendingWork(data.work as CrossrefWork);
      setMessage({
        tone: "success",
        text: `Crossref returned live metadata for DOI ${data.work.doi}. Review it, then save it to your bibliography.`,
      });
    } catch {
      setMessage({ tone: "danger", text: "Network error while contacting Crossref. Nothing was marked verified." });
    } finally {
      setBusy(null);
    }
  }

  async function searchCrossref() {
    if (searchInput.trim().length < 3) {
      setMessage({ tone: "warn", text: "Type at least three characters to search Crossref." });
      return;
    }
    setBusy("search");
    setMessage(null);
    try {
      const response = await fetch(`/api/crossref?q=${encodeURIComponent(searchInput.trim())}`);
      const data = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: data.error || "Crossref search failed." });
        return;
      }
      setSearchResults((data.results ?? []) as CrossrefWork[]);
      if (!(data.results ?? []).length) setMessage({ tone: "info", text: "No Crossref records matched that query." });
    } catch {
      setMessage({ tone: "danger", text: "Network error while searching Crossref." });
    } finally {
      setBusy(null);
    }
  }

  async function saveReference(payload: Record<string, unknown>, label: string) {
    setBusy(label);
    setMessage(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: data.error || "The reference could not be saved." });
        return;
      }
      const citation = data.citation as Citation;
      setRefs((prev) => [...prev, citation]);
      setPendingWork(null);
      setForm({ ...EMPTY_FORM });
      setDoiInput("");
      setMessage({
        tone: citation.verificationStatus === "verified" ? "success" : "warn",
        text:
          citation.verificationStatus === "verified"
            ? "Reference saved and verified against Crossref."
            : `Reference saved. ${citation.verificationMessage || "DOI not verified."}`,
      });
    } catch {
      setMessage({ tone: "danger", text: "Network error while saving the reference." });
    } finally {
      setBusy(null);
    }
  }

  async function updateReference(id: number) {
    setBusy(`edit-${id}`);
    try {
      const response = await fetch(`/api/citations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: data.error || "Could not update the reference." });
        return;
      }
      setRefs((prev) => prev.map((ref) => (ref.id === id ? (data.citation as Citation) : ref)));
      setEditingId(null);
      setMessage({ tone: "success", text: "Reference updated. Any DOI edit clears its verified status until re-checked." });
    } finally {
      setBusy(null);
    }
  }

  async function removeReference(id: number) {
    setBusy(`del-${id}`);
    try {
      const response = await fetch(`/api/citations/${id}`, { method: "DELETE" });
      if (response.ok) setRefs((prev) => prev.filter((ref) => ref.id !== id));
    } finally {
      setBusy(null);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage({ tone: "success", text: "Citation copied to clipboard." });
    } catch {
      setMessage({ tone: "warn", text: "Clipboard access was blocked by the browser." });
    }
  }

  const verifiedCount = useMemo(() => refs.filter((r) => r.verificationStatus === "verified").length, [refs]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-[var(--line)] bg-white p-1">
          {(["IEEE", "ACM", "APA"] as StyleKey[]).map((style) => (
            <button
              key={style}
              onClick={() => setPreviewStyle(style)}
              className={`tab-btn ${previewStyle === style ? "tab-btn-active" : ""}`}
            >
              {style === "APA" ? "APA 7" : style}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="badge badge-neutral">{refs.length} references</span>
          <span className="badge badge-verified">{verifiedCount} Crossref-verified</span>
        </div>
      </div>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="card p-4">
          <div className="flex gap-1 rounded-lg bg-[#f1f5f9] p-1">
            {[
              { key: "doi", label: "DOI lookup" },
              { key: "search", label: "Search" },
              { key: "manual", label: "Manual entry" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setMode(tab.key as Mode);
                  setPendingWork(null);
                  setSearchResults([]);
                }}
                className={`flex-1 rounded-md px-2 py-1.5 text-[12px] font-semibold transition ${
                  mode === tab.key ? "bg-white text-[var(--navy)] shadow-sm" : "text-slate-500 hover:text-[var(--navy)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {mode === "doi" && (
            <div className="mt-4 space-y-3">
              <div>
                <label className="label">DOI identifier</label>
                <div className="flex gap-2">
                  <input
                    className="input"
                    value={doiInput}
                    onChange={(event) => setDoiInput(event.target.value)}
                    placeholder="10.1002/j.1538-7305.1948.tb01338.x"
                  />
                  <button className="btn btn-secondary btn-sm shrink-0" onClick={lookupDoi} disabled={busy === "doi"}>
                    {busy === "doi" ? "Checking…" : "Verify"}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                  The DOI is resolved through the Crossref REST API on the server. If Crossref does not return the record,
                  the reference is not marked verified.
                </p>
              </div>
              {pendingWork && (
                <div className="rounded-xl border border-[#a7f3d0] bg-[#f0fdf9] p-3">
                  <div className="flex items-center gap-2">
                    <span className="badge badge-verified">
                      <Icon name="check" size={11} /> Crossref record
                    </span>
                    <span className="font-mono text-[10.5px] text-slate-500">{pendingWork.doi}</span>
                  </div>
                  <p className="mt-2 text-[13px] font-semibold leading-snug text-[var(--navy)]">{pendingWork.title}</p>
                  <p className="mt-1 text-[11.5px] text-slate-500">
                    {[pendingWork.authors, pendingWork.containerTitle, pendingWork.year].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={busy === "save-doi"}
                      onClick={() =>
                        saveReference(
                          {
                            verify: true,
                            doi: pendingWork.doi,
                            type: pendingWork.type,
                            authors: pendingWork.authors,
                            title: pendingWork.title,
                            containerTitle: pendingWork.containerTitle,
                            publisher: pendingWork.publisher,
                            year: pendingWork.year,
                            volume: pendingWork.volume,
                            issue: pendingWork.issue,
                            pages: pendingWork.pages,
                            url: pendingWork.url,
                          },
                          "save-doi",
                        )
                      }
                    >
                      {busy === "save-doi" ? "Saving…" : "Save to bibliography"}
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setPendingWork(null)}>
                      Discard
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === "search" && (
            <div className="mt-4 space-y-3">
              <label className="label">Search Crossref by title, author or journal</label>
              <div className="flex gap-2">
                <input
                  className="input"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="shortest path algorithms graph"
                />
                <button className="btn btn-secondary btn-sm shrink-0" onClick={searchCrossref} disabled={busy === "search"}>
                  {busy === "search" ? "Searching…" : "Search"}
                </button>
              </div>
              <div className="max-h-[340px] space-y-2 overflow-y-auto thin-scroll">
                {searchResults.map((result) => (
                  <div key={result.doi} className="rounded-lg border border-[var(--line)] p-2.5">
                    <p className="text-[12.5px] font-semibold leading-snug text-[var(--navy)]">{result.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {[result.authors.split(";")[0], result.containerTitle, result.year].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-slate-400">{result.doi}</span>
                      <button
                        className="btn btn-secondary btn-sm"
                        disabled={busy === `add-${result.doi}`}
                        onClick={() =>
                          saveReference(
                            {
                              verify: true,
                              doi: result.doi,
                              type: result.type,
                              authors: result.authors,
                              title: result.title,
                              containerTitle: result.containerTitle,
                              publisher: result.publisher,
                              year: result.year,
                              volume: result.volume,
                              issue: result.issue,
                              pages: result.pages,
                              url: result.url,
                            },
                            `add-${result.doi}`,
                          )
                        }
                      >
                        {busy === `add-${result.doi}` ? "Adding…" : "Add"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === "manual" && (
            <div className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Source type</label>
                  <select className="select" value={form.type} onChange={set("type")}>
                    {CITATION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Year</label>
                  <input className="input" value={form.year} onChange={set("year")} placeholder="2024" />
                </div>
              </div>
              <div>
                <label className="label">Authors (separate with semicolons)</label>
                <input className="input" value={form.authors} onChange={set("authors")} placeholder="M. A. Khan; S. R. Ahmed" />
              </div>
              <div>
                <label className="label">Title</label>
                <input className="input" value={form.title} onChange={set("title")} placeholder="The title of the paper or book" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Journal / conference</label>
                  <input className="input" value={form.containerTitle} onChange={set("containerTitle")} />
                </div>
                <div>
                  <label className="label">Publisher</label>
                  <input className="input" value={form.publisher} onChange={set("publisher")} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">Volume</label>
                  <input className="input" value={form.volume} onChange={set("volume")} />
                </div>
                <div>
                  <label className="label">Issue</label>
                  <input className="input" value={form.issue} onChange={set("issue")} />
                </div>
                <div>
                  <label className="label">Pages</label>
                  <input className="input" value={form.pages} onChange={set("pages")} placeholder="12-25" />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">DOI (optional)</label>
                  <input className="input" value={form.doi} onChange={set("doi")} placeholder="10.xxxx/xxxxx" />
                </div>
                <div>
                  <label className="label">URL (optional)</label>
                  <input className="input" value={form.url} onChange={set("url")} placeholder="https://…" />
                </div>
              </div>
              <div>
                <label className="label">Accessed date (online sources)</label>
                <input className="input" value={form.accessed} onChange={set("accessed")} placeholder="March 4, 2026" />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn btn-primary btn-sm"
                  disabled={busy === "save-manual"}
                  onClick={() => saveReference({ ...form, verify: false }, "save-manual")}
                >
                  {busy === "save-manual" ? "Saving…" : "Save reference"}
                </button>
                {form.doi && (
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={busy === "save-manual-verify"}
                    onClick={() => saveReference({ ...form, verify: true }, "save-manual-verify")}
                  >
                    <Icon name="link" size={13} />
                    Save &amp; verify DOI
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {refs.length === 0 && (
            <div className="card p-6 text-center">
              <p className="text-sm font-semibold text-[var(--navy)]">No references yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Start with a DOI you actually used, or type the details of a textbook. Entries are never generated for you.
              </p>
            </div>
          )}
          {refs.map((ref, index) => {
            const issues = citationIssues(ref);
            const formatted = formatReference(ref, previewStyle);
            return (
              <div key={ref.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="badge badge-neutral">[{index + 1}]</span>
                    {ref.verificationStatus === "verified" ? (
                      <span className="badge badge-verified">
                        <Icon name="check" size={11} /> Crossref verified
                      </span>
                    ) : ref.verificationStatus === "unverified" ? (
                      <span className="badge badge-warn">Verification failed</span>
                    ) : (
                      <span className="badge badge-draft">Manual entry</span>
                    )}
                    {ref.reportId && reportTitles?.[ref.reportId] && (
                      <span className="badge badge-neutral">{reportTitles[ref.reportId].slice(0, 26)}…</span>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[var(--navy)]"
                      title="Copy formatted reference"
                      onClick={() => copyText(formatted)}
                    >
                      <Icon name="link" size={14} />
                    </button>
                    <button
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[var(--navy)]"
                      title="Edit reference"
                      onClick={() => {
                        setEditingId(editingId === ref.id ? null : ref.id);
                        setEditForm({
                          type: ref.type,
                          authors: ref.authors,
                          title: ref.title,
                          containerTitle: ref.containerTitle,
                          publisher: ref.publisher,
                          year: ref.year,
                          volume: ref.volume,
                          issue: ref.issue,
                          pages: ref.pages,
                          doi: ref.doi,
                          url: ref.url,
                          accessed: ref.accessed,
                        });
                      }}
                    >
                      <Icon name="settings" size={14} />
                    </button>
                    <button
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-[var(--red)]"
                      title="Delete reference"
                      onClick={() => removeReference(ref.id)}
                      disabled={busy === `del-${ref.id}`}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>

                <p className="mt-2 text-[12.5px] leading-relaxed text-slate-700">{formatted}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span className="rounded bg-[#f1f5f9] px-1.5 py-0.5 font-medium text-slate-600">
                    In-text: {formatInTextCitation(ref, previewStyle, index + 1)}
                  </span>
                  {ref.verificationMessage && <span>{ref.verificationMessage}</span>}
                </div>
                {issues.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {issues.map((issue) => (
                      <li key={issue} className="badge badge-draft">
                        {issue}
                      </li>
                    ))}
                  </ul>
                )}

                {editingId === ref.id && (
                  <div className="mt-3 space-y-2 rounded-xl border border-[var(--line)] bg-[#fbfcfe] p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        className="input"
                        value={editForm.authors}
                        onChange={(e) => setEditForm({ ...editForm, authors: e.target.value })}
                        placeholder="Authors"
                      />
                      <input
                        className="input"
                        value={editForm.year}
                        onChange={(e) => setEditForm({ ...editForm, year: e.target.value })}
                        placeholder="Year"
                      />
                    </div>
                    <input
                      className="input"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      placeholder="Title"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        className="input"
                        value={editForm.containerTitle}
                        onChange={(e) => setEditForm({ ...editForm, containerTitle: e.target.value })}
                        placeholder="Journal / conference"
                      />
                      <input
                        className="input"
                        value={editForm.publisher}
                        onChange={(e) => setEditForm({ ...editForm, publisher: e.target.value })}
                        placeholder="Publisher"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input className="input" value={editForm.volume} onChange={(e) => setEditForm({ ...editForm, volume: e.target.value })} placeholder="Vol." />
                      <input className="input" value={editForm.issue} onChange={(e) => setEditForm({ ...editForm, issue: e.target.value })} placeholder="Issue" />
                      <input className="input" value={editForm.pages} onChange={(e) => setEditForm({ ...editForm, pages: e.target.value })} placeholder="Pages" />
                      <input className="input" value={editForm.doi} onChange={(e) => setEditForm({ ...editForm, doi: e.target.value })} placeholder="DOI" />
                    </div>
                    <input
                      className="input"
                      value={editForm.url}
                      onChange={(e) => setEditForm({ ...editForm, url: e.target.value })}
                      placeholder="URL"
                    />
                    <div className="flex gap-2">
                      <button className="btn btn-primary btn-sm" onClick={() => updateReference(ref.id)} disabled={busy === `edit-${ref.id}`}>
                        {busy === `edit-${ref.id}` ? "Saving…" : "Save changes"}
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
