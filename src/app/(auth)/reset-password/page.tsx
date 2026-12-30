import { AuthLayout } from "@/components/AuthLayout";
import { ResetPasswordForm } from "@/components/AuthForms";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password you have not used before.">
      <ResetPasswordForm token={params.token ?? ""} />
    </AuthLayout>
  );
}
