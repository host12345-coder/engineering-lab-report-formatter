import { NextResponse } from "next/server";
import { UnauthorizedError } from "@/lib/auth";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export async function handle<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof UnauthorizedError) return fail(error.message, 401);
    if (error instanceof HttpError) return fail(error.message, error.status);
    console.error("[api error]", error);
    const message = error instanceof Error ? error.message : "Unexpected server error.";
    return fail(message, 500);
  }
}

export class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError("Request body must be valid JSON.", 400);
  }
}

export function str(value: unknown, max = 5000): string {
  if (typeof value !== "string") return "";
  return value.slice(0, max);
}

export function int(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(n) ? n : null;
}
