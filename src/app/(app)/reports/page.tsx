import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listReports } from "@/lib/reports";
import { PageHeader, Icon } from "@/components/ui";
import { ReportListClient } from "@/components/ReportListClient";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await requireUser();
  const reports = await listReports(user.id);
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="My reports"
        title="All laboratory reports"
        description="Every report in your workspace, with its formatting standard and submission status. Autosaved changes are kept as drafts until you mark them complete."
        actions={
          <Link href="/reports/new" className="btn btn-primary btn-sm">
            <Icon name="plus" size={15} />
            Create new report
          </Link>
        }
      />
      <ReportListClient reports={reports} />
    </div>
  );
}
