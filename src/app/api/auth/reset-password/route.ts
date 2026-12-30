import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { hashPassword, validatePassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson<Record<string, unknown>>(request);
    const token = str(body.token, 100).trim();
    const password = str(body.password, 200);
    const passwordError = validatePassword(password);
    if (passwordError) return fail(passwordError);
    if (!token) return fail("Reset token is missing.");

    const [reset] = await db
      .select()
      .from(passwordResets)
      .where(and(eq(passwordResets.token, token), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
      .limit(1);
    if (!reset) return fail("This reset link is invalid or has expired. Request a new one.", 400);

    const passwordHash = await hashPassword(password);
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, reset.userId));
    await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, reset.id));
    await db.delete(sessions).where(eq(sessions.userId, reset.userId));
    return ok({ success: true, message: "Password updated. You can now sign in with your new password." });
  });
}
