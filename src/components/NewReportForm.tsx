"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Template } from "@/db/schema";
import { STYLES, type StyleKey } from "@/lib/styles";
import { Alert, Icon } from "@/components/ui";

export function NewReportForm({
  templates,
  defaultStyle,
  defaults,
}: {
  templates: Template[];
  defaultStyle: StyleKey;
  defaults: { studentName: string; studentId: string; institution: string; department: string };
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    style: defaultStyle,
    templateId: templates[0]?.id ?? 0,
    course: "",
    subject: "Project 1 (Lab)",
    experimentNumber: "01",
    experimentDate: new Date().toISOString().slice(0, 10),
    studentName: defaults.studentName,
    studentId: defaults.studentId,
    instructor: "",
    institution: defaults.institution,
    department: defaults.department,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const template = templates.find((item) => item.id === Number(form.templateId));
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "The report could not be created.");
        return;
      }
      router.push(`/reports/${payload.report.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating the report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="space-y-4">
        <div className="card p-5">
          <p className="text-sm font-semibold text-[var(--navy)]">1 · Choose a template</p>
          <p className="mt-1 text-[11.5px] text-slate-500">The template defines the section headings you start with.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {templates.map((item) => {
              const selected = Number(form.templateId) === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setForm((prev) => ({ ...prev, templateId: item.id, style: item.defaultStyle as StyleKey }))}
                  className={`rounded-xl border p-3 text-left transition ${
                    selected ? "border-[#1e3a8a] bg-[#f5f8ff] shadow-sm" : "border-[var(--line)] hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="badge badge-neutral">{item.discipline}</span>
                    <span className={`badge badge-${item.defaultStyle.toLowerCase()}`}>{item.defaultStyle}</span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] font-semibold leading-snug text-[var(--navy)]">{item.name}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{item.description}</p>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, templateId: 0 }))}
              className={`rounded-xl border p-3 text-left transition ${
                Number(form.templateId) === 0 ? "border-[#1e3a8a] bg-[#f5f8ff]" : "border-[var(--line)] hover:border-slate-300"
              }`}
            >
              <span className="badge badge-neutral">Blank</span>
              <p className="mt-1.5 text-[12.5px] font-semibold text-[var(--navy)]">Standard nine-section report</p>
              <p className="mt-1 text-[11px] text-slate-500">Objective through conclusion, no extra discipline framing.</p>
            </button>
          </div>
        </div>

        <div className="card p-5">
          <p className="text-sm font-semibold text-[var(--navy)]">2 · Formatting standard</p>
          <p className="mt-1 text-[11.5px] text-slate-500">You can switch this at any time; the entire document re-renders.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {(["IEEE", "ACM", "APA"] as StyleKey[]).map((key) => (
              <button
                type="button"
                key={key}
                onClick={() => setForm((prev) => ({ ...prev, style: key }))}
                className={`rounded-xl border p-3 text-left transition ${
                  form.style === key ? "border-[#1e3a8a] bg-[#f5f8ff] shadow-sm" : "border-[var(--line)] hover:border-slate-300"
                }`}
              >
                <p className="text-[13px] font-semibold text-[var(--navy)]">{STYLES[key].name}</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">{STYLES[key].exportNotes[0]}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <p className="text-sm font-semibold text-[var(--navy)]">3 · Experiment details</p>
          <div className="mt-3 space-y-3">
            <div>
              <label className="label">Report title</label>
              <input
                className="input"
                required
                value={form.title}
                onChange={set("title")}
                placeholder="Implementation and Analysis of Dijkstra's Shortest Path Algorithm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Course</label>
                <input className="input" value={form.course} onChange={set("course")} placeholder="CS-302: Design and Analysis of Algorithms" />
              </div>
              <div>
                <label className="label">Subject</label>
                <input className="input" value={form.subject} onChange={set("subject")} />
              </div>
              <div>
                <label className="label">Experiment number</label>
                <input className="input" value={form.experimentNumber} onChange={set("experimentNumber")} />
              </div>
              <div>
                <label className="label">Experiment date</label>
                <input className="input" type="date" value={form.experimentDate} onChange={set("experimentDate")} />
              </div>
              <div>
                <label className="label">Student name</label>
                <input className="input" value={form.studentName} onChange={set("studentName")} />
              </div>
              <div>
                <label className="label">Roll number</label>
                <input className="input" value={form.studentId} onChange={set("studentId")} />
              </div>
              <div>
                <label className="label">Instructor</label>
                <input className="input" value={form.instructor} onChange={set("instructor")} placeholder="Dr. Zaigham Mushtaq" />
              </div>
              <div>
                <label className="label">Department</label>
                <input className="input" value={form.department} onChange={set("department")} />
              </div>
            </div>
            <div>
              <label className="label">Institution</label>
              <input className="input" value={form.institution} onChange={set("institution")} />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="card sticky top-20 p-5">
          <p className="text-sm font-semibold text-[var(--navy)]">Summary</p>
          <dl className="mt-3 space-y-2 text-[12px]">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Standard</dt>
              <dd className="font-semibold text-[var(--navy)]">{STYLES[form.style].name}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Template</dt>
              <dd className="max-w-[60%] text-right font-medium text-slate-700">{template?.name ?? "Standard nine-section report"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Sections</dt>
              <dd className="font-medium text-slate-700">{template?.sectionBlueprint.length ?? 9}</dd>
            </div>
          </dl>
          <div className="mt-3 rounded-lg border border-[var(--line)] bg-[#fbfcfe] p-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Section blueprint</p>
            <ol className="mt-1.5 space-y-0.5 text-[11px] text-slate-600">
              {(template?.sectionBlueprint ?? [
                { heading: "Objective" }, { heading: "Introduction" }, { heading: "Required Equipment and Software" },
                { heading: "Theory" }, { heading: "Methodology" }, { heading: "Experimental Observations" },
                { heading: "Results" }, { heading: "Discussion" }, { heading: "Conclusion" },
              ]).map((section, index) => (
                <li key={section.heading} className="truncate">
                  {index + 1}. {section.heading}
                </li>
              ))}
              <li className="text-slate-400">{((template?.sectionBlueprint.length ?? 9) + 1)}. References (auto-generated)</li>
            </ol>
          </div>
          {error && <div className="mt-3"><Alert tone="danger">{error}</Alert></div>}
          <button className="btn btn-primary mt-4 w-full" disabled={busy}>
            {busy ? "Creating…" : "Create report & start writing"}
            {!busy && <Icon name="arrow-right" size={15} />}
          </button>
          <p className="mt-2 text-center text-[10.5px] text-slate-400">
            A blank draft is created immediately — nothing is sent to external services.
          </p>
        </div>
      </div>
    </form>
  );
}
