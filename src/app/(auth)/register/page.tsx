import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { RegisterForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  await ensureSeed();
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return (
    <AuthLayout
      title="Create your student account"
      subtitle="Set up a workspace for every lab course you take this semester."
      aside={
        <p className="text-[11px] leading-relaxed text-slate-400">
          Passwords are stored as salted scrypt hashes and sessions use HTTP-only cookies. Your reports are private to
          your account and can never be opened by another student.
        </p>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
