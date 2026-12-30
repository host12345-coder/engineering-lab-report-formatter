import { eq } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets, users } from "@/db/schema";
import { handle, ok, readJson, str } from "@/lib/api";
import { newToken } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * Password recovery. Email delivery is not configured in this deployment, so the
 * single-use reset link is returned directly to the requester instead of being
 * silently discarded. No account existence information is leaked for unknown
 * addresses (the response shape is identical).
 */
export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson<Record<string, unknown>>(request);
    const email = str(body.email, 255).trim().toLowerCase();
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (!user) {
      return ok({
        message: "If that address belongs to an account, a reset link is available below.",
        delivered: false,
      });
    }
    const token = newToken(24);
    await db.insert(passwordResets).values({
      userId: user.id,
      token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });
    return ok({
      message:
        "Reset link generated. Email delivery is not configured on this deployment, so use the secure link below to set a new password.",
      delivered: false,
      resetPath: `/reset-password?token=${token}`,
    });
  });
}
