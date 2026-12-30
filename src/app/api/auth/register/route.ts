import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, toSafeUser, validateEmail, validatePassword } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";
import { ensureSeed } from "@/lib/seed";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handle(async () => {
    await ensureSeed();
    const body = await readJson<Record<string, unknown>>(request);
    const name = str(body.name, 160).trim();
    const email = str(body.email, 255).trim().toLowerCase();
    const password = str(body.password, 200);
    if (name.length < 2) return fail("Please enter your full name.");
    if (!validateEmail(email)) return fail("Please enter a valid email address.");
    const passwordError = validatePassword(password);
    if (passwordError) return fail(passwordError);

    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length) return fail("An account with that email already exists.", 409);

    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        institution: str(body.institution, 200).trim(),
        department: str(body.department, 200).trim(),
        studentId: str(body.studentId, 80).trim(),
        program: str(body.program, 160).trim(),
        preferredStyle: ["IEEE", "ACM", "APA"].includes(str(body.preferredStyle, 8)) ? str(body.preferredStyle, 8) : "IEEE",
      })
      .returning();

    await createSession(user.id);
    return ok({ user: toSafeUser(user) }, { status: 201 });
  });
}
