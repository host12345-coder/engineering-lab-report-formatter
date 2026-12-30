"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SafeUser } from "@/lib/auth";
import { STYLES, type StyleKey } from "@/lib/styles";
import { Alert, Icon } from "@/components/ui";

export function SettingsForm({ user }: { user: SafeUser }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: user.name,
    institution: user.institution,
    department: user.department,
    studentId: user.studentId,
    program: user.program,
    preferredStyle: user.preferredStyle,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage({ tone: "danger", text: payload.error || "Could not save your profile." });
        return;
      }
      setMessage({ tone: "success", text: "Profile updated. New reports will use these defaults." });
      router.refresh();
    } catch {
      setMessage({ tone: "danger", text: "Network error while saving." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="card p-5">
        <p className="text-sm font-semibold text-[var(--navy)]">Profile & academic details</p>
        <p className="mt-1 text-[11.5px] text-slate-500">These values pre-fill the title block of every new report.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Full name</label>
            <input className="input" value={form.name} onChange={set("name")} required />
          </div>
          <div>
            <label className="label">Roll number</label>
            <input className="input" value={form.studentId} onChange={set("studentId")} placeholder="F21-BSCS-018" />
          </div>
          <div>
            <label className="label">Institution</label>
            <input className="input" value={form.institution} onChange={set("institution")} />
          </div>
          <div>
            <label className="label">Department</label>
            <input className="input" value={form.department} onChange={set("department")} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Program</label>
            <input className="input" value={form.program} onChange={set("program")} placeholder="BS Computer Science" />
          </div>
        </div>
        <div className="mt-4">
          <label className="label">Default formatting standard</label>
          <div className="grid gap-2 sm:grid-cols-3">
            {(["IEEE", "ACM", "APA"] as StyleKey[]).map((key) => (
              <button
                type="button"
                key={key}
                onClick={() => setForm((prev) => ({ ...prev, preferredStyle: key }))}
                className={`rounded-xl border p-2.5 text-left transition ${
                  form.preferredStyle === key ? "border-[#1e3a8a] bg-[#f5f8ff]" : "border-[var(--line)] hover:border-slate-300"
                }`}
              >
                <p className="text-[12.5px] font-semibold text-[var(--navy)]">{STYLES[key].name}</p>
                <p className="mt-0.5 text-[10.5px] text-slate-500">{STYLES[key].bodySizePt} pt · {STYLES[key].alignment}</p>
              </button>
            ))}
          </div>
        </div>
        {message && <div className="mt-3"><Alert tone={message.tone}>{message.text}</Alert></div>}
        <button className="btn btn-primary mt-4" disabled={busy}>
          <Icon name="check" size={15} />
          {busy ? "Saving…" : "Save profile"}
        </button>
      </div>

      <div className="space-y-4">
        <div className="card p-5">
          <p className="text-sm font-semibold text-[var(--navy)]">Account</p>
          <dl className="mt-2 space-y-2 text-[12px]">
            <div>
              <dt className="text-slate-400">Email</dt>
              <dd className="font-medium text-slate-700">{user.email}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Member since</dt>
              <dd className="font-medium text-slate-700">{new Date(user.createdAt).toLocaleDateString()}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Password</dt>
              <dd className="text-slate-600">Stored as a salted scrypt hash. Change it through the recovery flow.</dd>
            </div>
          </dl>
          <a href="/forgot-password" className="btn btn-secondary btn-sm mt-3">
            <Icon name="link" size={13} />
            Reset password
          </a>
        </div>
        <div className="card p-5">
          <p className="text-sm font-semibold text-[var(--navy)]">Privacy</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
            Reports, sections, figures and references are scoped to your user id and checked on every API request.
            Uploaded images never appear on public URLs — they are streamed from the database only inside your own
            documents.
          </p>
        </div>
      </div>
    </form>
  );
}
