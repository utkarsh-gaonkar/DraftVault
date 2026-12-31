import { NextResponse } from "next/server";
import { seedDatabase } from "@/db/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const result = await seedDatabase(!!body.force);
  return NextResponse.json(result);
}

export async function GET() {
  return NextResponse.json({ ok: true, hint: "POST { force?: boolean } to rebuild the reference dataset" });
}
