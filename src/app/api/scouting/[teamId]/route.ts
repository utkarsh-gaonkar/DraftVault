import { NextResponse } from "next/server";
import { dossierFor } from "@/lib/repo";
import { countersOf } from "@/lib/insights";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ teamId: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { teamId } = await ctx.params;
  await ensureSeeded();
  const data = await dossierFor(Number(teamId));
  return NextResponse.json({
    ...data,
    counters: data.counters.map((c) => ({ ...c, counters: countersOf(c.championId, 3) })),
  });
}

async function ensureSeeded() {
  const { seedIfNeeded } = await import("@/db/seed");
  await seedIfNeeded();
}
