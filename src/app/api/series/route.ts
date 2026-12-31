import { NextResponse } from "next/server";
import { db } from "@/db";
import { series, teams } from "@/db/schema";
import { listSeries } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const rows = await listSeries();
  return NextResponse.json({ series: rows });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const body = await req.json().catch(() => ({}));
  const opponentTeamId = Number(body.opponentTeamId);
  if (!opponentTeamId) return NextResponse.json({ error: "opponentTeamId required" }, { status: 400 });
  const all = await db.select().from(teams);
  const us = all.find((t) => t.isUs) ?? all[0];
  const opp = all.find((t) => t.id === opponentTeamId);
  if (!us || !opp) return NextResponse.json({ error: "team not found" }, { status: 404 });
  const format = body.format === "bo5" ? "bo5" : "bo3";
  const [created] = await db
    .insert(series)
    .values({
      ourTeamId: us.id,
      opponentTeamId: opp.id,
      label: body.label?.trim() || `BO${format === "bo5" ? 5 : 3} vs ${opp.name}`,
      format,
      fearless: body.fearless !== false,
      bansGame1: Number(body.bansGame1) || (format === "bo5" ? 8 : 6),
      bansFearless: Number(body.bansFearless) || 4,
      g1OurSide: body.g1OurSide === "them" ? "them" : "us",
      currentGame: 1,
      status: "active",
      notes: body.notes ?? "",
      swapJson: {},
    })
    .returning();
  return NextResponse.json({ id: created.id });
}

async function ensureSeeded() {
  const { seedIfNeeded } = await import("@/db/seed");
  await seedIfNeeded();
}
