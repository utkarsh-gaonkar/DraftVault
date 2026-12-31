import { NextResponse } from "next/server";
import { resolveList } from "@/lib/util";
import { upsertPlan } from "@/lib/repo";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const gameNumber = Number(body.gameNumber);
  if (!Number.isFinite(gameNumber) || gameNumber < 1)
    return NextResponse.json({ error: "gameNumber required" }, { status: 400 });
  const toIds = (v: unknown) => (Array.isArray(v) ? v.map(String) : String(v ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean));
  const plan = await upsertPlan({
    seriesId: Number(id),
    gameNumber,
    title: String(body.title ?? "Plan A"),
    winCondition: String(body.winCondition ?? ""),
    priorityBans: resolveList(toIds(body.priorityBans)),
    protectedPicks: resolveList(toIds(body.protectedPicks)),
    flexPicks: resolveList(toIds(body.flexPicks)),
    branchIfLostFirst: String(body.branchIfLostFirst ?? ""),
    risk: String(body.risk ?? ""),
    confidence: Math.max(0, Math.min(100, Number(body.confidence ?? 60))),
  });
  return NextResponse.json({ plan });
}
