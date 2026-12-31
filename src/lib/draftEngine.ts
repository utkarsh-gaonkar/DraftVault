import { CHAMPION_BY_ID, CHAMPIONS, GRADE_WEIGHT } from "@/data/catalog";
import type { Grade, Role } from "@/db/schema";
import { ROLES } from "@/db/schema";
import { avg, clamp } from "@/lib/util";

/* =========================================================================
   Fearless Draft engine
   -------------------------------------------------------------------------
   Pure, server-safe rules model. No React, no DB: this is the piece the API
   route uses to validate every action, so an illegal fearless pick is
   impossible to persist even if the UI is bypassed.
   ========================================================================= */

export type Side = "us" | "them";
export type DraftPhase = "ban" | "pick";
export type Turn = { phase: DraftPhase; side: Side; slot: number; index: number };

export type DraftConfig = {
  format: "bo3" | "bo5";
  fearless: boolean;
  bansGame1: number;
  bansFearless: number;
  /** Which team picks first in game 1. Sides alternate every game. */
  firstGamePickSide: Side;
  /** Team that picks first in game N may swap the 4th/5th pick blocks. */
  swap: Record<number, boolean>;
};

export type DraftEventRow = {
  gameNumber: number;
  phase: DraftPhase;
  side: Side;
  slot: number;
  championId: string;
  role: Role | null;
};

export type RoleAssignment = { championId: string; role: Role };

export type GameState = {
  gameNumber: number;
  firstPickSide: Side;
  ourSideLabel: string;
  banCount: number;
  turns: Turn[];
  bans: Record<Side, string[]>;
  picks: Record<Side, RoleAssignment[]>;
  filled: Record<Side, number>;
  nextTurn: Turn | null;
  complete: boolean;
  playedUs: string[];
  playedThem: string[];
  result: "W" | "L" | null;
};

export type SeriesState = {
  cfg: DraftConfig;
  games: GameState[];
  activeGame: number;
  seriesScore: Record<Side, number>;
  lockedUs: string[];
  lockedThem: string[];
};

export const gamesIn = (format: string) => (format === "bo5" ? 5 : 3);
export const seriesWonBy = (s: SeriesState): Side | null =>
  s.seriesScore.us >= (gamesIn(s.cfg.format) + 1) / 2
    ? "us"
    : s.seriesScore.them >= (gamesIn(s.cfg.format) + 1) / 2
      ? "them"
      : null;

export function firstPickSideFor(cfg: DraftConfig, gameNumber: number): Side {
  const offset = (gameNumber - 1) % 2;
  return offset === 0 ? cfg.firstGamePickSide : other(cfg.firstGamePickSide);
}
export const other = (s: Side): Side => (s === "us" ? "them" : "us");

function snakeOrder(count: number, first: Side): Side[] {
  const out: Side[] = [];
  for (let i = 0; i < count; i++) {
    const pair = Math.floor(i / 2);
    const a = pair % 2 === 0 ? first : other(first);
    out.push(i % 2 === 0 ? a : other(a));
  }
  return out;
}

/** Pick ladder: 1-2-2 / 2-2-1 blocks. With swap the 4th/5th block changes hands. */
function pickOrder(first: Side, swap: boolean): Side[] {
  const second = other(first);
  const base: Side[] = [first, second, second, first, first, second, second, first, first, second];
  if (!swap) return base;
  return [first, second, second, first, first, second, first, second, second, first];
}

export function buildTurns(cfg: DraftConfig, gameNumber: number): Turn[] {
  const first = firstPickSideFor(cfg, gameNumber);
  const fear = cfg.fearless && gameNumber > 1;
  const banCount = fear ? cfg.bansFearless : cfg.bansGame1;
  const turns: Turn[] = [];
  let index = 0;
  snakeOrder(banCount, first).forEach((side, i) => {
    turns.push({ phase: "ban", side, slot: Math.floor(i / 2) + 1, index: index++ });
  });
  pickOrder(first, !!cfg.swap?.[gameNumber]).forEach((side, i) => {
    turns.push({ phase: "pick", side, slot: i + 1, index: index++ });
  });
  return turns;
}

export function banCountFor(cfg: DraftConfig, gameNumber: number) {
  return cfg.fearless && gameNumber > 1 ? cfg.bansFearless : cfg.bansGame1;
}

/** Derive the whole series from the immutable event log. */
export function buildSeriesState(cfg: DraftConfig, events: DraftEventRow[]): SeriesState {
  const total = gamesIn(cfg.format);
  const games: GameState[] = [];
  const playedByGame: Record<number, Record<Side, string[]>> = {};

  for (let g = 1; g <= total; g++) {
    const gev = events.filter((e) => e.gameNumber === g);
    const bans: Record<Side, string[]> = { us: [], them: [] };
    const picks: Record<Side, RoleAssignment[]> = { us: [], them: [] };
    for (const e of gev) {
      if (e.slot === -1) continue; // series-result marker, not a draft action
      if (e.phase === "ban") bans[e.side].push(e.championId);
      else picks[e.side].push({ championId: e.championId, role: (e.role ?? "MID") as Role });
    }
    (bans.us as string[]).sort(() => 0);
    playedByGame[g] = { us: picks.us.map((p) => p.championId), them: picks.them.map((p) => p.championId) };
    const turnCount = banCountFor(cfg, g) + 10;
    const complete = gev.length >= turnCount;
    const turns = buildTurns(cfg, g);
    const nextTurn = complete ? null : (turns[gev.length] ?? null);
    games.push({
      gameNumber: g,
      firstPickSide: firstPickSideFor(cfg, g),
      ourSideLabel: firstPickSideFor(cfg, g) === "us" ? "First pick" : "Second pick",
      banCount: banCountFor(cfg, g),
      turns,
      bans,
      picks,
      filled: { us: picks.us.length, them: picks.them.length },
      nextTurn,
      complete,
      playedUs: playedByGame[g].us,
      playedThem: playedByGame[g].them,
      result: null,
    });
  }

  // Game result = whichever side finished the draft with the recorded outcome.
  let scoreUs = 0;
  let scoreThem = 0;
  for (const g of games) {
    if (!g.complete) continue;
    const last = [...g.picks.us, ...g.picks.them];
    if (last.length < 10) continue;
  }

  const lockedUs: string[] = [];
  const lockedThem: string[] = [];
  if (cfg.fearless) {
    for (const g of games) {
      g.playedUs.forEach((c) => !lockedUs.includes(c) && lockedUs.push(c));
      g.playedThem.forEach((c) => !lockedThem.includes(c) && lockedThem.push(c));
    }
  }

  // Determine series score from completed game results recorded as events with slot -1
  for (const e of events) {
    if (e.slot === -1) {
      if (e.side === "us") scoreUs++;
      else scoreThem++;
      const g = games.find((x) => x.gameNumber === e.gameNumber);
      if (g) g.result = e.championId === "WIN" ? "W" : "L";
    }
  }

  return {
    cfg,
    games,
    activeGame: Math.min(total, games.find((g) => !g.complete)?.gameNumber ?? total),
    seriesScore: { us: scoreUs, them: scoreThem },
    lockedUs,
    lockedThem,
  };
}

/** Remove champions that are locked for the given team entering game N. */
export function fearlessLocksFor(cfg: DraftConfig, events: DraftEventRow[], side: Side, gameNumber: number) {
  if (!cfg.fearless) return [] as string[];
  const out: string[] = [];
  for (const e of events) {
    if (e.phase !== "pick" || e.gameNumber >= gameNumber) continue;
    if (e.side !== side) continue;
    if (!out.includes(e.championId)) out.push(e.championId);
  }
  return out;
}

export type Status =
  | "eligible"
  | "banned"
  | "taken_us"
  | "taken_them"
  | "fearless_us"
  | "fearless_them";

export type Evaluation = {
  status: Map<string, Status>;
  note: Map<string, string>;
};

/** Full-board evaluation for one team's view of one game. */
export function evaluateGame(
  cfg: DraftConfig,
  events: DraftEventRow[],
  gameNumber: number,
  side: Side,
): Evaluation {
  const status = new Map<string, Status>();
  const note = new Map<string, string>();
  const gev = events.filter((e) => e.gameNumber === gameNumber);
  const oursLocked = new Set(fearlessLocksFor(cfg, events, side, gameNumber));
  const theirsLocked = new Set(fearlessLocksFor(cfg, events, other(side), gameNumber));

  for (const c of CHAMPIONS) {
    status.set(c.id, "eligible");
    note.set(c.id, "Available");
  }
  for (const e of gev) {
    if (e.phase === "ban") {
      status.set(e.championId, "banned");
      note.set(e.championId, e.side === side ? "Banned by us" : "Banned by them");
    } else {
      const mine = e.side === side;
      status.set(e.championId, mine ? "taken_us" : "taken_them");
      note.set(e.championId, mine ? "Already on our board" : "Already on their board");
    }
  }
  for (const id of oursLocked) {
    if (status.get(id) === "eligible") {
      status.set(id, "fearless_us");
      note.set(id, `Fearless lock — we played ${id} earlier in series`);
    }
  }
  for (const id of theirsLocked) {
    if (status.get(id) === "eligible") {
      status.set(id, "fearless_them");
      note.set(id, `They played it — they cannot run it again`);
    }
  }
  return { status, note };
}

/** The pick/ban we are trying to make right now, or null if the game is done. */
export function nextTurnOf(state: SeriesState, gameNumber: number): Turn | null {
  const g = state.games.find((x) => x.gameNumber === gameNumber);
  return g?.nextTurn ?? null;
}

/** Server-side validation of a proposed action. */
export function validateAction(
  cfg: DraftConfig,
  events: DraftEventRow[],
  args: { gameNumber: number; phase: DraftPhase; side: Side; championId: string; role?: Role | null },
): { ok: boolean; error?: string; slot?: number } {
  const g = events.filter((e) => e.gameNumber === args.gameNumber);
  const turns = buildTurns(cfg, args.gameNumber);
  const turn = turns[g.length];
  if (!turn) return { ok: false, error: "This game's draft is already complete." };
  if (turn.phase !== args.phase) return { ok: false, error: `It is ${turn.phase} time, not ${args.phase} time.` };
  if (turn.side !== args.side)
    return {
      ok: false,
      error: `It is ${turn.side === "us" ? "our" : "their"} ${turn.phase} — sequence is enforced.`,
    };
  if (!CHAMPION_BY_ID.has(args.championId)) return { ok: false, error: "Unknown champion." };
  if (args.phase === "pick") {
    const locked = new Set(fearlessLocksFor(cfg, events, args.side, args.gameNumber));
    if (locked.has(args.championId))
      return { ok: false, error: `FEARLESS VIOLATION: ${args.championId} was already played this series.` };
    if (g.some((e) => e.phase === "pick" && e.championId === args.championId))
      return { ok: false, error: `${args.championId} is already picked in this game.` };
    if (g.some((e) => e.phase === "ban" && e.championId === args.championId))
      return { ok: false, error: `${args.championId} is banned this game.` };
    if (args.side === "us" && args.role) {
      const filled = g.filter((e) => e.phase === "pick" && e.side === "us" && e.role === args.role);
      if (filled.length) return { ok: false, error: `Our ${args.role} slot is already filled.` };
    }
  } else {
    if (g.some((e) => e.championId === args.championId))
      return { ok: false, error: `${args.championId} already appears on this game's board.` };
    const already = g.filter((e) => e.phase === "ban" && e.side === args.side).length;
    if (already >= banCountFor(cfg, args.gameNumber) / 2)
      return { ok: false, error: "No bans remaining for that team this game." };
  }
  return { ok: true, slot: turn.slot };
}

/* =========================================================================
   Pool depth / collapse detection — the reason this beats a spreadsheet
   ========================================================================= */

export type PlayerPoolRow = {
  playerId: number;
  summoner: string;
  role: Role;
  championId: string;
  grade: Grade;
  games: number;
  wins: number;
  lastPlayedDays: number;
};

export type PoolReport = {
  role: Role;
  summoner: string;
  playerId: number;
  counts: Record<Grade, number>;
  eligibleSA: number;
  eligibleAny: number;
  best: string[];
  depth: "strong" | "thin" | "critical";
  warning: string | null;
};

export function poolReports(
  rows: PlayerPoolRow[],
  evaluation: Evaluation,
  opts: { reserveCount?: number } = {},
): PoolReport[] {
  const byPlayer = new Map<number, PlayerPoolRow[]>();
  for (const r of rows) {
    const arr = byPlayer.get(r.playerId) ?? [];
    arr.push(r);
    byPlayer.set(r.playerId, arr);
  }
  const reports: PoolReport[] = [];
  for (const [playerId, list] of byPlayer) {
    const role = list[0].role;
    const summoner = list[0].summoner;
    const counts: Record<Grade, number> = { S: 0, A: 0, B: 0, C: 0 };
    const eligibleSA: string[] = [];
    let eligibleAny = 0;
    for (const r of list) {
      const st = evaluation.status.get(r.championId) ?? "eligible";
      // fearless_them = the opponents consumed it, which locks THEM, not us.
      const usable = st === "eligible" || st === "fearless_them";
      if (usable) {
        counts[r.grade]++;
        eligibleAny++;
        if (r.grade === "S" || r.grade === "A") eligibleSA.push(r.championId);
      }
    }
    const best = eligibleSA
      .map((id) => ({ id, w: GRADE_WEIGHT[(list.find((x) => x.championId === id)?.grade ?? "B") as Grade] }))
      .sort((a, b) => b.w - a.w)
      .slice(0, 4)
      .map((x) => x.id);
    const depth: PoolReport["depth"] = eligibleSA.length >= 3 ? "strong" : eligibleSA.length >= 1 ? "thin" : "critical";
    const warning =
      depth === "critical"
        ? `${summoner} has no S/A champion left at ${role} — this branch forces an off-pool reply.`
        : depth === "thin"
          ? `${summoner} is down to ${eligibleSA.length} comfort ${role} pick(s).`
          : null;
    reports.push({ role, summoner, playerId, counts, eligibleSA: eligibleSA.length, eligibleAny, best, depth, warning });
  }
  return reports.sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
}

/* =========================================================================
   Draft strength model (transparent heuristic, not a black box)
   ========================================================================= */

export type TeamProfile = {
  scale: number;
  engage: number;
  poke: number;
  teamfight: number;
  tempo: number;
  escape: number;
  utility: number;
  mechanic: number;
  adShare: number;
  apShare: number;
  comfort: number;
  winCon: string;
  championIds: string[];
};

export const SQUAD_SIZE = 5;

/**
 * Fills un-drafted slots with a neutral 50 so a 1-pick board is compared against
 * a 1-pick board, not against an all-zero board. Without this, early-ladder
 * "best available" deltas balloon to absurd values.
 */
export function profileOf(ids: string[], comfort?: number[]): TeamProfile {
  const cs = ids.map((id) => CHAMPION_BY_ID.get(id)).filter(Boolean) as (typeof CHAMPIONS)[number][];
  const open = Math.max(0, SQUAD_SIZE - cs.length);
  const norm = (f: (c: (typeof CHAMPIONS)[number]) => number) =>
    (cs.reduce((a, c) => a + f(c), 0) + open * 50) / SQUAD_SIZE;
  const ad = cs.filter((c) => c.damageType === "AD").length;
  const ap = cs.filter((c) => c.damageType === "AP").length;
  const mixed = cs.filter((c) => c.damageType === "Mixed").length;
  const winCons = cs.map((c) => c.winCon);
  const dominant = winCons.length
    ? [...new Set(winCons)].sort((a, b) => winCons.filter((x) => x === b).length - winCons.filter((x) => x === a).length)[0]
    : "—";
  return {
    scale: norm((c) => c.scale),
    engage: norm((c) => c.engage),
    poke: norm((c) => c.poke),
    teamfight: norm((c) => c.teamfight),
    tempo: norm((c) => c.tempo),
    escape: norm((c) => c.escape),
    utility: norm((c) => c.utility),
    mechanic: norm((c) => c.mechanicLoad) * 33,
    adShare: cs.length ? (ad + mixed * 0.5) / cs.length : 0.5,
    apShare: cs.length ? (ap + mixed * 0.5) / cs.length : 0.5,
    comfort: comfort && comfort.length ? (comfort.reduce((a, b) => a + b, 0) + open * 62) / SQUAD_SIZE : 70,
    winCon: dominant,
    championIds: ids,
  };
}

export type Driver = { label: string; delta: number; note: string };

export type DraftScore = {
  prob: number;
  us: TeamProfile;
  them: TeamProfile;
  drivers: Driver[];
  verdict: string;
};

export type MacroContext = {
  opponentAvgMinutes: number;
  opponentEarlyAggro: number; // 0-100
  opponentScalePref: number; // 0-100
  opponentWinRate: number; // 0-1
};

/**
 * Win-probability estimate for a (possibly partial) draft.
 * Every term is exposed as a driver so a coach can argue with the model.
 */
export function scoreDraft(args: {
  usPicks: string[];
  themPicks: string[];
  usComfort?: number[];
  themComfort?: number[];
  firstPickSide: Side;
  usTurnCount: number;
  themTurnCount: number;
  macro?: MacroContext;
}): DraftScore {
  const us = profileOf(args.usPicks, args.usComfort);
  const them = profileOf(args.themPicks, args.themComfort);
  const drivers: Driver[] = [];
  const add = (label: string, delta: number, note: string) => {
    if (Math.abs(delta) > 0.05) drivers.push({ label, delta: +delta.toFixed(1), note });
  };

  add("Comfort / pool quality", (us.comfort - them.comfort) * 0.09, "Grade-weighted player pool actually used");
  add("Engage vs escape", (us.engage - them.escape) * 0.06 - (them.engage - us.escape) * 0.06, "Can we land, can they leave?");
  add("Teamfight value", (us.teamfight - them.teamfight) * 0.05, "5v5 commitment");
  add("Lane tempo", (us.tempo - them.tempo) * 0.03, "Pressure in the first 8 minutes");
  add("Poke vs dive", (us.poke - them.poke) * 0.02, "Sustained pressure without committing");

  const minutes = args.macro?.opponentAvgMinutes ?? 30;
  const scaleWeight = clamp((minutes - 25) / 8, -0.4, 1.2);
  add("Scaling vs expected game length", (us.scale - them.scale) * 0.045 * scaleWeight, `Opponent games average ${minutes.toFixed(1)} min`);
  add("Utility / CC bank", (us.utility - them.utility) * 0.03, "Answers to their dive");

  const fill = clamp((args.usPicks.length + args.themPicks.length) / 10, 0.15, 1);
  const balancePenalty = (p: TeamProfile) => -Math.abs(p.adShare - p.apShare) * 9 * fill;
  add("Damage balance", balancePenalty(us) - balancePenalty(them), "One-dimensional damage is easy to itemize");

  if (args.macro) {
    const earlyMismatch = (args.macro.opponentEarlyAggro - us.engage * 0.6 - us.tempo * 0.4) * 0.05;
    add("Opponent early aggression", -earlyMismatch, `They force the game at ${args.macro.opponentEarlyAggro.toFixed(0)} aggro index`);
  }

  const firstPickQuality = args.firstPickSide === "us" ? 2.2 : -1.1;
  if (args.usTurnCount + args.themTurnCount >= 2) add("Draft sequence", firstPickQuality, "First-pick priority vs counter-pick value");

  const raw = drivers.reduce((a, d) => a + d.delta, 0);
  const prob = clamp(1 / (1 + Math.exp(-raw / 13)), 0.06, 0.94);
  const sorted = [...drivers].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const verdict = sorted.length
    ? `${sorted[0].label} is the deciding axis (${sorted[0].delta > 0 ? "+" : ""}${sorted[0].delta.toFixed(1)})`
    : "Incomplete board";
  return { prob, us, them, drivers: sorted, verdict };
}

/** Ranked "best available" list for the team currently on the clock. */
export function recommendations(args: {
  evaluation: Evaluation;
  poolRows: PlayerPoolRow[];
  role: Role | null;
  usPicks: string[];
  themPicks: string[];
  firstPickSide: Side;
  macro?: MacroContext;
  limit?: number;
}) {
  const base = scoreDraft({
    usPicks: args.usPicks,
    themPicks: args.themPicks,
    firstPickSide: args.firstPickSide,
    usTurnCount: args.usPicks.length,
    themTurnCount: args.themPicks.length,
    macro: args.macro,
  }).prob;

  const comfortFor = (id: string) => {
    const rows = args.poolRows.filter((r) => r.championId === id);
    return rows.length ? Math.max(...rows.map((r) => GRADE_WEIGHT[r.grade])) : 42;
  };

  const takeable = (id: string) => {
    const st = args.evaluation.status.get(id);
    return st === "eligible" || st === "fearless_them";
  };
  const scored = CHAMPIONS.filter((c) => takeable(c.id))
    .filter((c) => !args.usPicks.includes(c.id))
    .map((c) => {
      const fits = args.role ? (c.roles.includes(args.role) ? 1 : c.flex.includes(args.role) ? 0.7 : 0.25) : 0.8;
      const comfort = comfortFor(c.id);
      const next = scoreDraft({
        usPicks: [...args.usPicks, c.id],
        themPicks: args.themPicks,
        usComfort: [...args.usPicks.map((i) => comfortFor(i)), comfort],
        themComfort: args.themPicks.map((i) => comfortFor(i)),
        firstPickSide: args.firstPickSide,
        usTurnCount: args.usPicks.length + 1,
        themTurnCount: args.themPicks.length,
        macro: args.macro,
      });
      const tierBonus = c.metaTier === "S" ? 5 : c.metaTier === "A" ? 2 : 0;
      return {
        championId: c.id,
        delta: +((next.prob - base) * 100).toFixed(1),
        prob: next.prob,
        comfort,
        fit: fits,
        metaTier: c.metaTier,
        score: (next.prob - base) * 100 * fits + tierBonus * fits + (comfort - 60) * 0.06,
      };
    })
    .sort((a, b) => b.score - a.score);
  return { base, list: scored.slice(0, args.limit ?? 6) };
}

export function availableCount(evaluation: Evaluation) {
  let n = 0;
  for (const [, st] of evaluation.status) if (st === "eligible") n++;
  return n;
}
