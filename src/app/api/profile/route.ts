import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser, toSafeUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return ok({ user: toSafeUser(user) });
  });
}

export async function PATCH(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(request);
    const style = str(body.preferredStyle, 8);
    const name = str(body.name, 160).trim();
    if (name && name.length < 2) return fail("Name is too short.");
    const [updated] = await db
      .update(users)
      .set({
        name: name || user.name,
        institution: str(body.institution, 200).trim(),
        department: str(body.department, 200).trim(),
        studentId: str(body.studentId, 80).trim(),
        program: str(body.program, 160).trim(),
        preferredStyle: ["IEEE", "ACM", "APA"].includes(style) ? style : user.preferredStyle,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();
    return ok({ user: toSafeUser(updated) });
  });
}
