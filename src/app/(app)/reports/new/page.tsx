import { eq } from "drizzle-orm";
import { db } from "@/db";
import { templates } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { PageHeader } from "@/components/ui";
import { NewReportForm } from "@/components/NewReportForm";
import { isStyleKey, type StyleKey } from "@/lib/styles";

export const dynamic = "force-dynamic";

export default async function NewReportPage() {
  await ensureSeed();
  const user = await requireUser();
  const availableTemplates = await db.select().from(templates).where(eq(templates.isActive, true));
  const defaultStyle: StyleKey = isStyleKey(user.preferredStyle) ? user.preferredStyle : "IEEE";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Create new report"
        title="Set up a new laboratory report"
        description="Choose the template and academic standard first — LabFormat AI builds the numbered structure, captioning rules and bibliography framework around your content."
      />
      <NewReportForm
        templates={availableTemplates}
        defaultStyle={defaultStyle}
        defaults={{
          studentName: user.name,
          studentId: user.studentId,
          institution: user.institution,
          department: user.department,
        }}
      />
    </div>
  );
}
