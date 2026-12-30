import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { citations, reports } from "@/db/schema";
import { requireUser, toSafeUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { SettingsForm } from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const [reportCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(reports)
    .where(eq(reports.userId, user.id));
  const [citationCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(citations)
    .where(eq(citations.userId, user.id));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Settings"
        title="Account & preferences"
        description={`You have ${reportCount?.count ?? 0} report(s) and ${citationCount?.count ?? 0} reference(s) in this workspace.`}
      />
      <SettingsForm user={toSafeUser(user)} />
    </div>
  );
}
