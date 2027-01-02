import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { seedDatabase } from "@/db/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function hasValidToken(req: Request, token: string) {
  const authorization = req.headers.get("authorization");
  const match = authorization?.match(/^Bearer ([^\s]+)$/);
  if (!match) return false;

  const expected = Buffer.from(token);
  const provided = Buffer.from(match[1]);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }

  const force = "force" in body ? body.force : false;
  if (typeof force !== "boolean") {
    return NextResponse.json({ error: "force must be a boolean." }, { status: 400 });
  }

  const token = process.env.SEED_ADMIN_TOKEN;
  if (process.env.NODE_ENV === "production" && !token) {
    return NextResponse.json({ error: "Seed operation is disabled: server token is not configured." }, { status: 503 });
  }
  if (token && !hasValidToken(req, token)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await seedDatabase(force);
  return NextResponse.json(result);
}

export async function GET() {
  return NextResponse.json({ ok: true });
}
