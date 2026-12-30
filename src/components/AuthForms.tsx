"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Alert, Icon } from "@/components/ui";

type ApiState = { error?: string; message?: string; resetPath?: string };

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run<T extends ApiState>(url: string, payload: unknown, onSuccess?: (data: T) => void) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as T;
      if (!response.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return data;
      }
      onSuccess?.(data);
      return data;
    } catch {
      setError("Network error. Check your connection and try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, notice, setError, setNotice, run };
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        await run("/api/auth/login", { email, password }, () => {
          router.push("/dashboard");
          router.refresh();
        });
      }}
    >
      {error && <Alert tone="danger">{error}</Alert>}
      <Field label="University email">
        <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu.pk" />
      </Field>
      <Field label="Password">
        <input className="input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
      </Field>
      <div className="flex items-center justify-between text-xs">
        <Link href="/forgot-password" className="font-medium text-[#1d4ed8] hover:underline">
          Forgot password?
        </Link>
        <Link href="/register" className="font-medium text-slate-500 hover:text-[var(--navy)]">
          Create account
        </Link>
      </div>
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
        {!busy && <Icon name="arrow-right" size={16} />}
      </button>
      <button
        type="button"
        className="btn btn-secondary w-full"
        onClick={() => {
          setEmail("demo@labformat.ai");
          setPassword("Demo1234");
        }}
      >
        <Icon name="sparkles" size={15} />
        Fill demo account
      </button>
      <p className="text-center text-[11px] text-slate-400">
        Demo credentials: demo@labformat.ai · Demo1234 (pre-loaded with a sample IEEE report)
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [form, setForm] = useState({ name: "", email: "", password: "", institution: "", department: "", studentId: "" });
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        await run("/api/auth/register", form, () => {
          router.push("/dashboard");
          router.refresh();
        });
      }}
    >
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <input className="input" required value={form.name} onChange={set("name")} placeholder="Ayesha Khan" />
        </Field>
        <Field label="Roll number">
          <input className="input" value={form.studentId} onChange={set("studentId")} placeholder="F21-BSCS-018" />
        </Field>
      </div>
      <Field label="University email">
        <input className="input" type="email" required value={form.email} onChange={set("email")} placeholder="you@university.edu.pk" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Institution">
          <input className="input" value={form.institution} onChange={set("institution")} placeholder="Punjab Tianjin University of Technology" />
        </Field>
        <Field label="Department">
          <input className="input" value={form.department} onChange={set("department")} placeholder="Software Engineering Technology" />
        </Field>
      </div>
      <Field label="Password" hint="At least 8 characters with one letter and one number.">
        <input className="input" type="password" required autoComplete="new-password" value={form.password} onChange={set("password")} placeholder="••••••••" />
      </Field>
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Creating account…" : "Create student account"}
      </button>
      <p className="text-center text-xs text-slate-500">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-[#1d4ed8] hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const { busy, error, run } = useSubmit();
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<{ message?: string; resetPath?: string } | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = await run<ApiState>("/api/auth/forgot-password", { email }, (res) => setResult(res));
        if (!data) setResult(null);
      }}
    >
      {error && <Alert tone="danger">{error}</Alert>}
      {result?.message && (
        <Alert tone={result.resetPath ? "success" : "info"}>
          <p>{result.message}</p>
          {result.resetPath && (
            <Link href={result.resetPath} className="mt-2 inline-flex font-semibold underline">
              Open password reset link
            </Link>
          )}
        </Alert>
      )}
      <Field label="University email">
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu.pk" />
      </Field>
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Generating link…" : "Send recovery link"}
      </button>
      <p className="text-center text-xs text-slate-500">
        <Link href="/login" className="font-medium text-[#1d4ed8] hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const { busy, error, run, setNotice, notice } = useSubmit();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (password !== confirm) {
          setLocalError("Passwords do not match.");
          return;
        }
        setLocalError(null);
        await run("/api/auth/reset-password", { token, password }, (data) => {
          setNotice((data as ApiState).message || "Password updated.");
          setTimeout(() => router.push("/login"), 1200);
        });
      }}
    >
      {(error || localError) && <Alert tone="danger">{error || localError}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}
      {!token && <Alert tone="warn">This page needs a reset token. Request a new link from the forgot password page.</Alert>}
      <Field label="New password" hint="At least 8 characters with one letter and one number.">
        <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label="Confirm new password">
        <input className="input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <button className="btn btn-primary w-full" disabled={busy || !token}>
        {busy ? "Updating…" : "Set new password"}
      </button>
    </form>
  );
}
