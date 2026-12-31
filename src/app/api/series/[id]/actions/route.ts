import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { draftEvents, series } from "@/db/schema";
import { ROLES, type Role } from "@/db/schema";
import { fearlessLocksFor, validateAction, type DraftEventRow } from "@/lib/draftEngine";
import { configOf, loadEvents, seriesSnapshot } from "@/lib/repo";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Every mutation of a series goes through this single endpoint, and every
 * mutation is re-validated by the fearless engine. A fearless violation
 * cannot be written to the database even by a hand-crafted request.
 */
export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const seriesId = Number(id);
  const body = await req.json().catch(() => ({}));
  const type = String(body.type ?? "");

  const [row] = await db.select().from(series).where(eq(series.id, seriesId));
  if (!row) return NextResponse.json({ error: "series not found" }, { status: 404 });
  const cfg = configOf(row);
  let events: DraftEventRow[] = await loadEvents(seriesId);
  const stateEvents = events.filter((e) => e.slot !== -1);
  const activeGame = Math.min(
    row.format === "bo5" ? 5 : 3,
    (row.format === "bo5" ? [1, 2, 3, 4, 5] : [1, 2, 3]).find((g) => {
      const gev = stateEvents.filter((e) => e.gameNumber === g);
      const turns = (cfg.fearless && g > 1 ? cfg.bansFearless : cfg.bansGame1) + 10;
      return gev.length < turns;
    }) ?? (row.format === "bo5" ? 5 : 3),
  );

  if (type === "ban" || type === "pick") {
    const gameNumber = Number(body.gameNumber ?? activeGame);
    const championId = String(body.championId ?? "");
    const role = (body.role ? String(body.role) : null) as Role | null;
    const res = validateAction(cfg, events, {
      gameNumber,
      phase: type,
      side: "us",
      championId,
      role: type === "pick" ? role : null,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 409 });
    await db.insert(draftEvents).values({
      seriesId,
      gameNumber,
      phase: type,
      side: "us",
      slot: res.slot ?? 0,
      championId,
      role,
      auto: !!body.auto,
    });
    return NextResponse.json(await seriesSnapshot(seriesId));
  }

  if (type === "them") {
    // Let the assistant complete the opponent's turn (useful for solo prep work).
    const gameNumber = Number(body.gameNumber ?? activeGame);
    const gev = events.filter((e) => e.gameNumber === gameNumber);
    const turns = (cfg.fearless && gameNumber > 1 ? cfg.bansFearless : cfg.bansGame1) + 10;
    const turnIdx = gev.length;
    if (turnIdx >= turns) return NextResponse.json({ error: "game already complete" }, { status: 409 });
    const snap = await seriesSnapshot(seriesId);
    const allChamps = Object.keys(snap.championMeta);
    const locked = new Set([...fearlessLocksFor(cfg, events, "them", gameNumber)]);
    const used = new Set(gev.map((e) => e.championId));
    const isBan = snap.state.games.find((g) => g.gameNumber === gameNumber)?.turns[turnIdx]?.phase === "ban";
    const candidates = allChamps.filter((c) => !used.has(c) && (isBan ? true : !locked.has(c)));
    const pickFrom = isBan ? snap.banRecs.map((b) => b.championId).filter((c) => candidates.includes(c)) : candidates;
    const chosen = pickFrom[Math.floor(Math.random() * pickFrom.length)] ?? candidates[0];
    const sideNow = snap.state.games.find((g) => g.gameNumber === gameNumber)?.turns[turnIdx];
    if (!chosen || !sideNow) return NextResponse.json({ error: "no legal action" }, { status: 409 });
    const validation = validateAction(cfg, events, {
      gameNumber,
      phase: sideNow.phase,
      side: "them",
      championId: chosen,
      role: sideNow.phase === "pick" ? (ROLES.find((r) => !gev.some((e) => e.role === r)) ?? null) : null,
    });
    if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 409 });
    await db.insert(draftEvents).values({
      seriesId,
      gameNumber,
      phase: sideNow.phase,
      side: "them",
      slot: sideNow.slot,
      championId: chosen,
      role: sideNow.phase === "pick" ? (ROLES.find((r) => !gev.some((e) => e.role === r)) ?? null) : null,
      auto: true,
    });
    return NextResponse.json(await seriesSnapshot(seriesId));
  }

  if (type === "undo") {
    const tail = await db
      .select()
      .from(draftEvents)
      .where(eq(draftEvents.seriesId, seriesId))
      .orderBy(desc(draftEvents.id))
      .limit(6);
    // Skip series-result markers: undo should rewind a draft action, not a score entry.
    const last = tail.find((e) => e.slot !== -1);
    if (!last) return NextResponse.json({ error: "nothing to undo" }, { status: 400 });
    await db.delete(draftEvents).where(eq(draftEvents.id, last.id));
    return NextResponse.json(await seriesSnapshot(seriesId));
  }

  if (type === "resetGame") {
    const gameNumber = Number(body.gameNumber ?? activeGame);
    await db.delete(draftEvents).where(and(eq(draftEvents.seriesId, seriesId), eq(draftEvents.gameNumber, gameNumber)));
    return NextResponse.json(await seriesSnapshot(seriesId));
  }

  if (type === "result") {
    const gameNumber = Number(body.gameNumber ?? activeGame);
    const gev = stateEvents.filter((e) => e.gameNumber === gameNumber);
    const turns = (cfg.fearless && gameNumber > 1 ? cfg.bansFearless : cfg.bansGame1) + 10;
    if (gev.length < turns)
      return NextResponse.json({ error: "Finish the draft before recording a result." }, { status: 409 });
    const won = !!body.win;
    await db.insert(draftEvents).values({
      seriesId,
      gameNumber,
      phase: "pick",
      side: won ? "us" : "them",
      slot: -1,
      championId: won ? "WIN" : "LOSS",
      role: null,
      auto: false,
    });
    return NextResponse.json(await seriesSnapshot(seriesId));
  }

  if (type === "clearResult") {
    const gameNumber = Number(body.gameNumber ?? activeGame);
    await db
      .delete(draftEvents)
      .where(and(eq(draftEvents.seriesId, seriesId), eq(draftEvents.gameNumber, gameNumber), eq(draftEvents.slot, -1)));
    return NextResponse.json(await seriesSnapshot(seriesId));
  }

  if (type === "autoTurn") {
    const snap = await seriesSnapshot(seriesId);
    const g = snap.state.games.find((x) => x.gameNumber === snap.activeGame);
    const nt = g?.nextTurn ?? null;
    if (!g || !nt) return NextResponse.json({ error: "draft complete" }, { status: 409 });
    if (nt.side === "them") {
      const [row2] = await db.select().from(series).where(eq(series.id, seriesId));
      const evs = await loadEvents(seriesId);
      const turns = (row2.fearless && g.gameNumber > 1 ? row2.bansFearless : row2.bansGame1) + 10;
      const gev = evs.filter((e) => e.gameNumber === g.gameNumber && e.slot !== -1);
      const locked = new Set(fearlessLocksFor(configOf(row2), evs, "them", g.gameNumber));
      const used = new Set(gev.map((e) => e.championId));
      const pool = Object.keys(snap.championMeta).filter((c) => !used.has(c) && (nt.phase === "ban" ? true : !locked.has(c)));
      const chosen = snap.banRecs.find((b) => pool.includes(b.championId))?.championId ?? pool[0];
      if (!chosen) return NextResponse.json({ error: "no legal action" }, { status: 409 });
      const validation = validateAction(configOf(row2), evs, {
        gameNumber: g.gameNumber,
        phase: nt.phase,
        side: "them",
        championId: chosen,
        role: nt.phase === "pick" ? (ROLES.find((r) => !gev.some((e) => e.role === r)) ?? null) : null,
      });
      if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 409 });
      await db.insert(draftEvents).values({
        seriesId,
        gameNumber: g.gameNumber,
        phase: nt.phase,
        side: "them",
        slot: nt.slot,
        championId: chosen,
        role: nt.phase === "pick" ? (ROLES.find((r) => !gev.some((e) => e.role === r)) ?? null) : null,
        auto: true,
      });
      return NextResponse.json(await seriesSnapshot(seriesId));
    }
    const chosen = nt.phase === "ban" ? snap.banRecs[0]?.championId : snap.recs?.list[0]?.championId;
    if (!chosen) return NextResponse.json({ error: "no recommendation available" }, { status: 409 });
    const res = validateAction(configOf(row), await loadEvents(seriesId), {
      gameNumber: g.gameNumber,
      phase: nt.phase,
      side: "us",
      championId: chosen,
      role: nt.phase === "pick" ? snap.openRole : null,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 409 });
    await db.insert(draftEvents).values({
      seriesId,
      gameNumber: g.gameNumber,
      phase: nt.phase,
      side: "us",
      slot: nt.slot,
      championId: chosen,
      role: nt.phase === "pick" ? snap.openRole : null,
      auto: true,
    });
    return NextResponse.json(await seriesSnapshot(seriesId));
  }

  return NextResponse.json({ error: `unknown action ${type}` }, { status: 400 });
}
