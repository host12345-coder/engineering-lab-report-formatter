import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { LoginForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  await ensureSeed();
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue formatting your laboratory reports."
      aside={
        <div className="rounded-xl border border-[#e3e8ef] bg-[#f8fafc] p-3.5 text-xs leading-relaxed text-slate-500">
          <p className="font-semibold text-[var(--navy)]">Faculty evaluation account</p>
          <p className="mt-1">
            Use <span className="font-mono text-[11px] text-[#1e3a8a]">demo@labformat.ai</span> /{" "}
            <span className="font-mono text-[11px] text-[#1e3a8a]">Demo1234</span> to review a fully populated IEEE
            report with tables, equations, code and references.
          </p>
        </div>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
