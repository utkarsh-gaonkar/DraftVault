import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { draftEvents, series as seriesTable } from "@/db/schema";
import { ROLES, type Role } from "@/db/schema";
import { CHAMPIONS } from "@/data/catalog";
import {
  buildTurns,
  fearlessLocksFor,
  validateAction,
  type DraftConfig,
  type DraftEventRow,
} from "@/lib/draftEngine";
import { configOf, loadEvents, seriesSnapshot } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/series/:id/simulate  { games?: number, recordResults?: boolean }
 *
 * Completes the remaining draft turns with legal, data-driven actions from both
 * sides. Used for (a) building a realistic scouting dataset behind a series in
 * seconds during the demo, and (b) exercising the rules engine over a whole
 * BO3/BO5 at once. Every generated action still passes validateAction(), so the
 * simulation can never write an illegal fearless state.
 */
export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const seriesId = Number(id);
  const body = await req.json().catch(() => ({}));
  const recordResults = body.recordResults !== false;

  const [row] = await db.select().from(seriesTable).where(eq(seriesTable.id, seriesId));
  if (!row) return NextResponse.json({ error: "series not found" }, { status: 404 });
  const cfg = configOf(row);
  const totalGames = cfg.format === "bo5" ? 5 : 3;
  let events: DraftEventRow[] = await loadEvents(seriesId);
  let written = 0;
  let guard = 0;

  for (let game = 1; game <= totalGames && guard < 400; game++) {
    const turns = buildTurns(cfg, game);
    for (const turn of turns) {
      guard++;
      const legal = await legalPick(cfg, events, game, turn.phase, turn.side);
      if (!legal) break;
      const res = validateAction(cfg, events, {
        gameNumber: game,
        phase: turn.phase,
        side: turn.side,
        championId: legal,
        role: turn.phase === "pick" ? freeRole(events, game, turn.side) : null,
      });
      if (!res.ok) break;
      await db.insert(draftEvents).values({
        seriesId,
        gameNumber: game,
        phase: turn.phase,
        side: turn.side,
        slot: turn.slot,
        championId: legal,
        role: turn.phase === "pick" ? freeRole(events, game, turn.side) : null,
        auto: true,
      });
      events.push({
        gameNumber: game,
        phase: turn.phase,
        side: turn.side,
        slot: turn.slot,
        championId: legal,
        role: turn.phase === "pick" ? freeRole(events, game, turn.side) : null,
      });
      written++;
    }
    if (recordResults && turns.length && events.filter((e) => e.gameNumber === game && e.slot !== -1).length >= turns.length) {
      const usWon = Math.random() > 0.5;
      await db.insert(draftEvents).values({
        seriesId,
        gameNumber: game,
        phase: "pick",
        side: usWon ? "us" : "them",
        slot: -1,
        championId: usWon ? "WIN" : "LOSS",
        role: null,
        auto: true,
      });
      events.push({ gameNumber: game, phase: "pick", side: usWon ? "us" : "them", slot: -1, championId: usWon ? "WIN" : "LOSS", role: null });
    }
  }

  const snap = await seriesSnapshot(seriesId);
  return NextResponse.json({ written, ...snap });
}

function freeRole(events: DraftEventRow[], game: number, side: "us" | "them"): Role {
  const taken = events.filter((e) => e.gameNumber === game && e.phase === "pick" && e.side === side && e.slot !== -1).map((e) => e.role as Role);
  return ROLES.find((r) => !taken.includes(r)) ?? "MID";
}

async function legalPick(cfg: DraftConfig, events: DraftEventRow[], game: number, phase: string, side: "us" | "them") {
  const gev = events.filter((e) => e.gameNumber === game && e.slot !== -1);
  const used = new Set(gev.map((e) => e.championId));
  const locked = new Set(fearlessLocksFor(cfg, events, side, game));
  let candidates = CHAMPIONS.map((c) => c.id).filter((c) => !used.has(c) && (phase === "ban" ? true : !locked.has(c)));
  if (!candidates.length) return null;
  // Prefer meta-relevant champions so simulated boards look like real drafts.
  const tier = new Map(CHAMPIONS.map((c) => [c.id, c.metaTier]));
  const weight = (id: string) => (tier.get(id) === "S" ? 4 : tier.get(id) === "A" ? 2.5 : 1);
  const total = candidates.reduce((a, c) => a + weight(c), 0);
  let r = Math.random() * total;
  for (const c of candidates) {
    r -= weight(c);
    if (r <= 0) return c;
  }
  return candidates[candidates.length - 1];
}
