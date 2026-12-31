import { eq } from "drizzle-orm";
import { db } from "@/db";
import { draftEvents, series } from "@/db/schema";
import { listSeries, seriesSnapshot } from "@/lib/repo";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ seriesId: string }> };

const csvEscape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET(req: Request, ctx: Ctx) {
  const { seriesId } = await ctx.params;
  const id = Number(seriesId);
  const url = new URL(req.url);
  const format = url.searchParams.get("format") ?? "json";
  const snap = await seriesSnapshot(id);
  const [row] = await db.select().from(series).where(eq(series.id, id));
  const evs = await db.select().from(draftEvents).where(eq(draftEvents.seriesId, id));

  if (format === "csv") {
    const head = ["game", "phase", "side", "slot", "champion", "role", "auto"];
    const lines = [
      `# ${row.label}`,
      `format,${row.format},fearless,${row.fearless},bans_game1,${row.bansGame1},bans_fearless,${row.bansFearless}`,
      `series_score,${snap.state.seriesScore.us}-${snap.state.seriesScore.them}`,
      `fearless_locked_us,${snap.lockedUs.join("|")}`,
      `fearless_locked_them,${snap.lockedThem.join("|")}`,
      "",
      head.join(","),
      ...evs
        .filter((e) => e.slot !== -1)
        .sort((a, b) => a.gameNumber - b.gameNumber || a.id - b.id)
        .map((e) => [e.gameNumber, e.phase, e.side, e.slot, csvEscape(e.championId), e.role ?? "", e.auto].join(",")),
      "",
      "plan_game,title,win_condition,priority_bans,protected,flex,contingency,risk,confidence",
      ...snap.plans.map((p) =>
        [
          p.gameNumber,
          csvEscape(p.title),
          csvEscape(p.winCondition),
          csvEscape(p.priorityBans.join("|")),
          csvEscape(p.protectedPicks.join("|")),
          csvEscape(p.flexPicks.join("|")),
          csvEscape(p.branchIfLostFirst),
          csvEscape(p.risk),
          p.confidence,
        ].join(","),
      ),
    ];
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="draftvault-series-${id}.csv"`,
      },
    });
  }

  const all = await listSeries();
  void all;
  return new Response(JSON.stringify(snap, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="draftvault-series-${id}.json"`,
    },
  });
}
