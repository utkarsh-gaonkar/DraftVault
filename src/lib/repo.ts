import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { CHAMPIONS, CHAMPION_BY_ID } from "@/data/catalog";
import { db } from "@/db";
import {
  draftEvents,
  draftPlans,
  matches,
  playerPools,
  players,
  series,
  teams,
  type Role,
} from "@/db/schema";
import { ROLES } from "@/db/schema";
import {
  availableCount,
  buildSeriesState,
  evaluateGame,
  fearlessLocksFor,
  poolReports,
  recommendations,
  scoreDraft,
  type DraftConfig,
  type DraftEventRow,
  type PlayerPoolRow,
} from "@/lib/draftEngine";
import { buildDossier, countersOf, macroContextFrom, type Callout } from "@/lib/insights";

export function configOf(row: typeof series.$inferSelect): DraftConfig {
  const swap: Record<number, boolean> = {};
  for (const [k, v] of Object.entries(row.swapJson ?? {})) swap[Number(k)] = !!v;
  return {
    format: row.format as "bo3" | "bo5",
    fearless: row.fearless,
    bansGame1: row.bansGame1,
    bansFearless: row.bansFearless,
    firstGamePickSide: row.g1OurSide as "us" | "them",
    swap,
  };
}

export async function loadEvents(seriesId: number): Promise<DraftEventRow[]> {
  const rows = await db
    .select()
    .from(draftEvents)
    .where(eq(draftEvents.seriesId, seriesId))
    .orderBy(asc(draftEvents.id));
  return rows.map((r) => ({
    gameNumber: r.gameNumber,
    phase: r.phase,
    side: r.side,
    slot: r.slot,
    championId: r.championId,
    role: r.role,
  }));
}

export async function loadPoolRows(teamId: number): Promise<PlayerPoolRow[]> {
  const rows = await db
    .select({
      playerId: players.id,
      summoner: players.summoner,
      role: players.role,
      championId: playerPools.championId,
      grade: playerPools.grade,
      games: playerPools.games,
      wins: playerPools.wins,
      lastPlayedDays: playerPools.lastPlayedDays,
    })
    .from(players)
    .innerJoin(playerPools, eq(playerPools.playerId, players.id))
    .where(eq(players.teamId, teamId));
  return rows as PlayerPoolRow[];
}

export async function loadMatches(teamId: number) {
  const rows = await db.select().from(matches).where(eq(matches.teamId, teamId)).orderBy(desc(matches.id)).limit(60);
  return rows.map((r) => ({
    opponentName: r.opponentName,
    event: r.event,
    patch: r.patch,
    gameNumber: r.gameNumber,
    fearless: r.fearless,
    resultWin: r.resultWin,
    blueSide: r.blueSide,
    minutes: r.minutes,
    firstBlood: r.firstBlood,
    firstTower: r.firstTower,
    firstHerald: r.firstHerald,
    firstDragon: r.firstDragon,
    firstBaron: r.firstBaron,
    dragonsFor: r.dragonsFor,
    dragonsAgainst: r.dragonsAgainst,
    baronsFor: r.baronsFor,
    grubsFor: r.grubsFor,
    goldDiff15: r.goldDiff15,
    killsFor: r.killsFor,
    killsAgainst: r.killsAgainst,
    ourPicks: r.ourPicks,
    ourBans: r.ourBans,
    theirPicks: r.theirPicks,
    theirBans: r.theirBans,
  }));
}

export async function dossierFor(teamId: number) {
  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  const ms = await loadMatches(teamId);
  const roster = await db.select().from(players).where(eq(players.teamId, teamId));
  const pool = await db
    .select({
      role: players.role,
      summoner: players.summoner,
      championId: playerPools.championId,
      grade: playerPools.grade,
      games: playerPools.games,
      wins: playerPools.wins,
    })
    .from(players)
    .innerJoin(playerPools, eq(playerPools.playerId, players.id))
    .where(eq(players.teamId, teamId));
  const dossier = buildDossier(ms, {
    teamName: team?.name ?? "Unknown",
    tag: team?.tag ?? "???",
    style: team?.style ?? "",
    gamesPlayed: ms.length,
  });
  const counters = dossier.comfort.slice(0, 5).map((c) => ({
    championId: c.championId,
    games: c.games,
    winRate: c.winRate,
    counters: countersOf(c.championId, 3).map((x) => ({
      ...x,
      name: CHAMPION_BY_ID.get(x.championId)?.name ?? x.championId,
      roles: CHAMPION_BY_ID.get(x.championId)?.roles ?? [],
    })),
  }));
  const poolByRole = ROLES.map((role) => ({
    role,
    rows: pool
      .filter((p) => p.role === role)
      .sort((a, b) => gradeRank(a.grade) - gradeRank(b.grade) || b.games - a.games),
  }));
  return { team, dossier, counters, roster, poolByRole, matchCount: ms.length };
}

export function gradeRank(g: string) {
  return g === "S" ? 0 : g === "A" ? 1 : g === "B" ? 2 : 3;
}

export type SeriesSnapshot = Awaited<ReturnType<typeof seriesSnapshot>>;

/** One call = everything the Draft Studio needs. Recomputed after each action. */
export async function seriesSnapshot(seriesId: number) {
  const [row] = await db.select().from(series).where(eq(series.id, seriesId));
  if (!row) throw new Error("series not found");
  const [[ourTeam, oppTeam], events, plans] = await Promise.all([
    db.select().from(teams).where(inArray(teams.id, [row.ourTeamId, row.opponentTeamId])),
    loadEvents(seriesId),
    db.select().from(draftPlans).where(eq(draftPlans.seriesId, seriesId)).orderBy(asc(draftPlans.gameNumber)),
  ]);
  const cfg = configOf(row);
  const state = buildSeriesState(cfg, events);
  const activeGame = state.activeGame;
  const game = state.games.find((g) => g.gameNumber === activeGame)!;
  const evaluation = evaluateGame(cfg, events, activeGame, "us");
  const ourPool = await loadPoolRows(row.ourTeamId);
  const reports = poolReports(ourPool, evaluation);
  const championGrades: Record<string, "S" | "A" | "B" | "C"> = {};
  for (const poolRow of ourPool) {
    const current = championGrades[poolRow.championId];
    if (!current || gradeRank(poolRow.grade) < gradeRank(current)) {
      championGrades[poolRow.championId] = poolRow.grade;
    }
  }

  const opp = await dossierFor(row.opponentTeamId);
  const macro = macroContextFrom(opp.dossier);

  const usPicks = game.picks.us.map((p) => p.championId);
  const themPicks = game.picks.them.map((p) => p.championId);
  const comfortOf = (ids: string[]) =>
    ids.map((id) => {
      const rows = ourPool.filter((r) => r.championId === id);
      return rows.length ? Math.max(...rows.map((r) => (r.grade === "S" ? 100 : r.grade === "A" ? 82 : r.grade === "B" ? 60 : 34))) : 45;
    });

  const score = scoreDraft({
    usPicks,
    themPicks,
    usComfort: comfortOf(usPicks),
    themComfort: themPicks.map(() => 78),
    firstPickSide: game.firstPickSide,
    usTurnCount: usPicks.length,
    themTurnCount: themPicks.length,
    macro,
  });

  const filledRoles = game.picks.us.map((p) => p.role);
  const openRole = ROLES.find((r) => !filledRoles.includes(r)) ?? null;
  const recs =
    game.nextTurn && game.nextTurn.phase === "pick" && game.nextTurn.side === "us"
      ? recommendations({
          evaluation,
          poolRows: ourPool,
          role: openRole,
          usPicks,
          themPicks,
          firstPickSide: game.firstPickSide,
          macro,
          limit: 6,
        })
      : null;

  const bannedSoFar = new Set(
    events.filter((e) => e.gameNumber === activeGame && e.phase === "ban").map((e) => e.championId),
  );
  const banRecs: { championId: string; reason: string; weight: number }[] = opp.dossier.comfort
    .filter((c) => !bannedSoFar.has(c.championId) && evaluation.status.get(c.championId) === "eligible")
    .map((c) => ({
      championId: c.championId,
      reason: `${c.games}/${opp.dossier.meta.games} picked (${Math.round(c.winRate * 100)}% WR) at ${c.roles.join("/")}`,
      weight: c.games * (1 + c.winRate),
    }))
    .sort((a, b) => b.weight - a.weight);
  // Under fearless, most of their comfort board is already self-locked — so the real
  // ban value moves to meta strength + our own flex protection. Backfill from that.
  if (banRecs.length < 4) {
    const seen = new Set(banRecs.map((b) => b.championId));
    const metaPickRate = new Map(opp.dossier.allPicks.map((p) => [p.championId, p.games]));
    CHAMPIONS.filter((c) => !seen.has(c.id) && !bannedSoFar.has(c.id) && evaluation.status.get(c.id) === "eligible")
      .map((c) => ({
        championId: c.id,
        weight:
          (c.metaTier === "S" ? 12 : c.metaTier === "A" ? 7 : 2) + (metaPickRate.get(c.id) ?? 0) * 0.6,
        reason:
          c.metaTier === "S"
            ? `meta-S open (tier ${c.metaTier}, ${c.roles.join("/")})`
            : `seen ${metaPickRate.get(c.id) ?? 0}× in sample · tier ${c.metaTier}`,
      }))
      .filter((c) => c.weight > 2)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 5)
      .forEach((c) => banRecs.push(c));
  }
  const nameOfBan = (id: string) => ({ championId: id, reason: "", weight: 0, name });
  void nameOfBan;

  const fearLockedUs = state.lockedUs.filter((id) => CHAMPION_BY_ID.has(id));
  const fearLockedThem = state.lockedThem.filter((id) => CHAMPION_BY_ID.has(id));

  return {
    series: row,
    ourTeam,
    oppTeam,
    cfg,
    state,
    activeGame,
    evaluation: Object.fromEntries(
      [...evaluation.status.entries()].map(([k, v]) => [k, { status: v, note: evaluation.note.get(k) ?? "" }]),
    ) as Record<string, { status: string; note: string }>,
    reports,
    championGrades,
    modelCalibration: {
      status: "uncalibrated",
      sampleSize: opp.dossier.meta.games,
      brierScore: null,
      label: `heuristic model, uncalibrated on ${opp.dossier.meta.games} games`,
    },
    score,
    recs,
    banRecs,
    plans,
    openRole,
    available: availableCount(evaluation),
    lockedUs: fearLockedUs,
    lockedThem: fearLockedThem,
    opponent: {
      team: opp.team,
      aggressionIndex: opp.dossier.aggressionIndex,
      scaleIndex: opp.dossier.scaleIndex,
      macro: opp.dossier.macro,
      callouts: opp.dossier.callouts.slice(0, 5) as Callout[],
      comfort: opp.dossier.comfort.slice(0, 8),
      banPriority: opp.dossier.banPriority.slice(0, 6),
      roleDepth: opp.dossier.roleDepth,
    },
    championMeta: Object.fromEntries(
      CHAMPIONS.map((c) => [c.id, { name: c.name, roles: c.roles, tier: c.metaTier, damageType: c.damageType }]),
    ),
  };
}

export async function seriesReview(seriesId: number) {
  const [row] = await db.select().from(series).where(eq(series.id, seriesId));
  if (!row) throw new Error("series not found");
  const cfg = configOf(row);
  const events = await loadEvents(seriesId);
  const state = buildSeriesState(cfg, events);
  const ourPool = await loadPoolRows(row.ourTeamId);
  const games = state.games
    .filter((game) => game.complete)
    .map((game) => {
      const nextGameNumber = game.gameNumber + 1;
      const nextGame = state.games.find((g) => g.gameNumber === nextGameNumber);
      if (!nextGame) return null;
      const before = evaluateGame(cfg, events, game.gameNumber, "us");
      const after = evaluateGame(cfg, events, nextGameNumber, "us");
      const beforeReports = poolReports(ourPool, before);
      const afterReports = poolReports(ourPool, after);
      const lostLastOptions = afterReports
        .filter((afterReport) => {
          const beforeReport = beforeReports.find((r) => r.role === afterReport.role);
          return afterReport.depth === "critical" && !!beforeReport && beforeReport.eligibleSA > 0;
        })
        .map((r) => r.summoner);
      const newlyLocked = fearlessLocksFor(cfg, events, "us", nextGameNumber).filter(
        (id) => !fearlessLocksFor(cfg, events, "us", game.gameNumber).includes(id),
      );
      const rec = recommendations({
        evaluation: after,
        poolRows: ourPool,
        role: ROLES.find((role) => !nextGame.picks.us.some((pick) => pick.role === role)) ?? null,
        usPicks: nextGame.picks.us.map((pick) => pick.championId),
        themPicks: nextGame.picks.them.map((pick) => pick.championId),
        firstPickSide: nextGame.firstPickSide,
        limit: 3,
      });
      return {
        gameNumber: game.gameNumber,
        result: game.result,
        newlyLocked,
        lostLastOptions,
        recommended: rec.list.map((item) => item.championId),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  return { series: row, cfg, state, games };
}

export async function listSeries() {
  const rows = await db.select().from(series).orderBy(desc(series.createdAt), asc(series.id));
  const ids = rows.map((r) => r.id);
  const evs = ids.length
    ? await db.select().from(draftEvents).where(inArray(draftEvents.seriesId, ids))
    : [];
  const teamRows = await db.select().from(teams);
  return rows.map((r) => {
    const cfg = configOf(r);
    const mine = evs.filter((e) => e.seriesId === r.id).map((e) => ({
      gameNumber: e.gameNumber,
      phase: e.phase,
      side: e.side,
      slot: e.slot,
      championId: e.championId,
      role: e.role,
    }));
    const st = buildSeriesState(cfg, mine);
    return {
      ...r,
      ourTeam: teamRows.find((t) => t.id === r.ourTeamId) ?? null,
      oppTeam: teamRows.find((t) => t.id === r.opponentTeamId) ?? null,
      state: st,
      turnCount: mine.filter((e) => e.slot !== -1).length,
    };
  });
}

export async function allTeams() {
  const rows = await db.select().from(teams).orderBy(asc(teams.name));
  const cnt = await db.select({ id: players.teamId, n: players.id }).from(players);
  return rows.map((t) => ({ ...t, playerCount: cnt.filter((c) => c.id === t.id).length }));
}


export async function upsertPlan(args: {
  seriesId: number;
  gameNumber: number;
  title: string;
  winCondition: string;
  priorityBans: string[];
  protectedPicks: string[];
  flexPicks: string[];
  branchIfLostFirst: string;
  risk: string;
  confidence: number;
}) {
  const [existing] = await db
    .select()
    .from(draftPlans)
    .where(and(eq(draftPlans.seriesId, args.seriesId), eq(draftPlans.gameNumber, args.gameNumber)));
  if (existing) {
    const [updated] = await db
      .update(draftPlans)
      .set({ ...args, updatedAt: new Date() })
      .where(eq(draftPlans.id, existing.id))
      .returning();
    return updated;
  }
  const [created] = await db.insert(draftPlans).values(args).returning();
  return created;
}
