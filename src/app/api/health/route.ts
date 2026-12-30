import { sqlite } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    sqlite.prepare("select 1").get();
    return Response.json({ ok: true, database: "sqlite" });
  } catch {
    return Response.json({ ok: false, database: "sqlite" }, { status: 500 });
  }
}
