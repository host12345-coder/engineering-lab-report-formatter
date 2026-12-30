import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, toSafeUser, verifyPassword } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { ensureSeed } from "@/lib/seed";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    await ensureSeed();
    const body = await readJson<Record<string, unknown>>(request);
    const email = str(body.email, 255).trim().toLowerCase();
    const password = str(body.password, 200);
    if (!email || !password) return fail("Email and password are required.");
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return fail("Incorrect email or password.", 401);
    }
    await createSession(user.id);
    return ok({ user: toSafeUser(user) });
  });
}
