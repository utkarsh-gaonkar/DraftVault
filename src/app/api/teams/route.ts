import { NextResponse } from "next/server";
import { allTeams } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  return NextResponse.json({ teams: await allTeams() });
}

async function ensureSeeded() {
  const { seedIfNeeded } = await import("@/db/seed");
  await seedIfNeeded();
}
