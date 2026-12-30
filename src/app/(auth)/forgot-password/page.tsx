import { AuthLayout } from "@/components/AuthLayout";
import { ForgotPasswordForm } from "@/components/AuthForms";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout title="Recover your account" subtitle="We will generate a single-use reset link for your account.">
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
