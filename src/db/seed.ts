import { sql } from "drizzle-orm";
import { CHAMPIONS, TEAMS, type TeamSeed } from "@/data/catalog";
import { db } from "@/db";
import {
  champions,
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
  buildSeriesState,
  buildTurns,
  type DraftConfig,
  type DraftEventRow,
} from "@/lib/draftEngine";
import { champId, hashSeed, mulberry32, resolveList } from "@/lib/util";

let memo: boolean | null = null;
let seedIfNeededPromise: Promise<void> | null = null;

export async function isSeeded() {
  if (memo !== null) return memo;
  const rows = await db.select({ id: champions.id }).from(champions).limit(1);
  memo = rows.length > 0;
  return memo;
}

const byRole = (role: Role) => CHAMPIONS.filter((c) => c.roles.includes(role) || c.flex.includes(role));

async function wipe() {
  await db.delete(draftEvents);
  await db.delete(draftPlans);
  await db.delete(series);
  await db.delete(matches);
  await db.delete(playerPools);
  await db.delete(players);
  await db.delete(teams);
  await db.delete(champions);
  // Restart identity sequences so a forced reseed reproduces the documented demo
  // ids (series 1 = fearless BO3 already in game 3, series 2 = BO5 prep board).
  await db.execute(
    sql`DO $$ DECLARE r record;
        BEGIN
          FOR r IN SELECT sequencename FROM pg_sequences WHERE schemaname = 'public' LOOP
            EXECUTE format('ALTER SEQUENCE public.%I RESTART WITH 1', r.sequencename);
          END LOOP;
        END $$;`,
  );
}

export async function seedDatabase(force = false) {
  if (!force && (await isSeeded())) return { ok: true, skipped: true };
  if (force) await wipe();

  await db
    .insert(champions)
    .values(CHAMPIONS.map((c) => ({ ...c })))
    .onConflictDoNothing();

  const teamIds = new Map<string, number>();
  for (const t of TEAMS) {
    const [row] = await db
      .insert(teams)
      .values({
        name: t.name,
        tag: t.tag,
        region: t.region,
        color: t.color,
        isUs: t.isUs,
        style: t.style,
        notes: t.notes,
      })
      .returning({ id: teams.id });
    teamIds.set(t.tag, row.id);
  }

  const poolsByTeam = new Map<string, Record<Role, string[]>>();
  const comfortByTeam = new Map<string, Record<Role, string[]>>();

  for (const t of TEAMS) {
    const rng = mulberry32(hashSeed(t.tag));
    const comfort = {} as Record<Role, string[]>;
    const pool = {} as Record<Role, string[]>;
    for (const role of ROLES) {
      const comfortIds = resolveList(t.comfort[role]).filter((id) => CHAMPIONS.some((c) => c.id === id));
      const extras = byRole(role)
        .filter((c) => !comfortIds.includes(c.id))
        .sort(() => rng() - 0.5)
        .slice(0, 5)
        .map((c) => c.id);
      comfort[role] = comfortIds;
      pool[role] = [...comfortIds, ...extras];

      const [player] = await db
        .insert(players)
        .values({ teamId: teamIds.get(t.tag)!, summoner: t.roster.find((r) => r[1] === role)![0], role, formIndex: t.roster.find((r) => r[1] === role)![2] })
        .returning({ id: players.id });

      const comfortNames = t.roster.find((r) => r[1] === role)![0];
      for (const [i, id] of pool[role].entries()) {
        const grade = i < 2 ? "S" : i < 5 ? "A" : i < 8 ? "B" : "C";
        const games = grade === "S" ? 14 + Math.floor(rng() * 12) : grade === "A" ? 8 + Math.floor(rng() * 8) : grade === "B" ? 3 + Math.floor(rng() * 6) : 1 + Math.floor(rng() * 3);
        const base = grade === "S" ? 0.62 : grade === "A" ? 0.55 : grade === "B" ? 0.48 : 0.4;
        const winRate = clampN(base + (rng() - 0.5) * 0.22, 0.2, 0.78);
        await db.insert(playerPools).values({
          playerId: player.id,
          championId: id,
          grade,
          games,
          wins: Math.round(games * winRate),
          lastPlayedDays: Math.floor(rng() * 45) + 1,
          flex: CHAMPIONS.find((c) => c.id === id)?.flex ?? [],
        });
        void comfortNames;
      }
    }
    poolsByTeam.set(t.tag, pool);
    comfortByTeam.set(t.tag, comfort);
  }

  // ---- Synthetic scouting fixtures -------------------------------------
  const opponents = TEAMS.filter((t) => !t.isUs);
  const us = TEAMS.find((t) => t.isUs)!;
  for (const t of TEAMS) {
    const rng = mulberry32(hashSeed(`${t.tag}-fixtures`));
    const foes: TeamSeed[] = t.isUs ? opponents : [us, ...opponents.filter((o) => o.tag !== t.tag)];
    const events = ["Winter Showdown", "Scrim Block A", "Scrim Block B", "Regular Season", "Qualifiers"];
    const gameCount = t.isUs ? 20 : 24;
    for (let g = 0; g < gameCount; g++) {
      const foe = foes[Math.floor(rng() * foes.length)];
      const fearless = rng() > 0.35;
      const ourPicks = pickFive(t, rng, foe);
      const theirPicks = pickFive(foe, rng, t);
      const ourBans = banSix(t, foe, rng);
      const theirBans = banSix(foe, t, rng);
      const engage = avgOf(ourPicks.map((p) => p.championId), "engage");
      const tempo = avgOf(ourPicks.map((p) => p.championId), "tempo");
      const scale = avgOf(ourPicks.map((p) => p.championId), "scale");
      const aggroPull = (t.aggression / 100) * 0.6 + (tempo / 100) * 0.4;
      const firstBlood = rng() < clampN(0.28 + aggroPull * 0.5, 0.1, 0.85);
      const firstTower = rng() < clampN(0.25 + aggroPull * 0.55, 0.1, 0.85);
      const firstDragon = rng() < clampN(0.3 + (avgOf(ourPicks.map((p) => p.championId), "teamfight") / 100) * 0.5, 0.15, 0.85);
      const firstHerald = rng() < clampN(0.28 + aggroPull * 0.45, 0.1, 0.8);
      const firstBaron = rng() < clampN(0.32 + scale * 0.004, 0.12, 0.8);
      const minutes = clampN(24 + (1 - aggroPull) * 12 + (scale / 100) * 5 + (rng() - 0.5) * 6, 21, 42);
      const goldDiff15 = clampN((aggroPull - 0.5) * 1600 + (rng() - 0.5) * 900, -1900, 1900);
      const winScore =
        0.5 +
        (firstTower ? 0.16 : -0.06) +
        (firstDragon ? 0.1 : -0.04) +
        (firstBaron ? 0.15 : -0.03) +
        goldDiff15 / 5200 +
        (scale > 72 && minutes > 32 ? 0.08 : 0) +
        (rng() - 0.5) * 0.3;
      await db.insert(matches).values({
        teamId: teamIds.get(t.tag)!,
        opponentName: foe.name,
        event: events[Math.floor(rng() * events.length)],
        patch: rng() > 0.5 ? "26.03" : "26.02",
        gameNumber: (g % 3) + 1,
        fearless,
        resultWin: winScore > 0.5,
        blueSide: rng() > 0.5,
        minutes: +minutes.toFixed(1),
        firstBlood,
        firstTower,
        firstHerald,
        firstDragon,
        firstBaron,
        dragonsFor: Math.round(clampN(1 + (firstDragon ? 1.6 : 0.4) + rng() * 1.6, 0, 5)),
        dragonsAgainst: Math.round(clampN(3 - (firstDragon ? 1.4 : 0) - rng() * 1.4, 0, 5)),
        baronsFor: firstBaron ? 1 + Math.round(rng()) : Math.round(rng() * 0.8),
        grubsFor: Math.round(clampN(1 + aggroPull * 3 + rng() * 1.5, 0, 6)),
        goldDiff15: +goldDiff15.toFixed(0),
        killsFor: Math.round(clampN(20 + aggroPull * 18 + rng() * 12, 6, 52)),
        killsAgainst: Math.round(clampN(22 - aggroPull * 6 + rng() * 12, 6, 52)),
        ourPicks,
        ourBans,
        theirPicks,
        theirBans,
      });
    }
  }

  // ---- Demo series: fearless BO3, game 3 in progress -------------------
  const cfg: DraftConfig = {
    format: "bo3",
    fearless: true,
    bansGame1: 6,
    bansFearless: 4,
    firstGamePickSide: "us",
    swap: { 1: false, 2: true, 3: false },
  };
  const [s1] = await db
    .insert(series)
    .values({
      ourTeamId: teamIds.get("C9")!,
      opponentTeamId: teamIds.get("NVA")!,
      label: "Playoffs · Upper Bracket Semifinal",
      format: "bo3",
      fearless: true,
      bansGame1: 6,
      bansFearless: 4,
      g1OurSide: "us",
      swapJson: { "1": false, "2": true, "3": false },
      currentGame: 3,
      status: "active",
      notes: "Game 3 decides the series. Their bot lane is the win condition if Thresh stays open.",
    })
    .returning({ id: series.id });

  const usComfort = comfortByTeam.get("C9")!;
  const nvaComfort = comfortByTeam.get("NVA")!;
  const rng = mulberry32(hashSeed("demo-series"));
  const live: DraftEventRow[] = [];

  const playGame = async (gameNumber: number, ourResult: "WIN" | "LOSS", stopAfterTurns: number | null) => {
    const turns = buildTurns(cfg, gameNumber);
    const playedUs = new Set(live.filter((e) => e.phase === "pick" && e.side === "us").map((e) => e.championId));
    const playedThem = new Set(live.filter((e) => e.phase === "pick" && e.side === "them").map((e) => e.championId));
    const usedThisGame = new Set<string>();
    const filledRoles: Record<string, Role[]> = { us: [], them: [] };
    let i = 0;
    for (const turn of turns) {
      if (stopAfterTurns !== null && i >= stopAfterTurns) break;
      const threatSide = turn.side === "us" ? nvaComfort : usComfort;
      const ownComfort = turn.side === "us" ? usComfort : nvaComfort;
      const ownPlayed = turn.side === "us" ? playedUs : playedThem;
      let choice: string | null = null;
      if (turn.phase === "ban") {
        const list = Object.values(threatSide).flat().filter((c) => !usedThisGame.has(c));
        choice = list[Math.floor(rng() * list.length)] ?? null;
      } else {
        const openRoles = ROLES.filter((r) => !filledRoles[turn.side].includes(r));
        const role = turn.slot <= 2 ? openRoles[Math.floor(rng() * openRoles.length)] ?? "MID" : openRoles[0];
        const list = (ownComfort[role] ?? []).filter((c) => !usedThisGame.has(c) && !ownPlayed.has(c));
        const fallback = CHAMPIONS.filter((c) => c.roles.includes(role) && !usedThisGame.has(c.id) && !ownPlayed.has(c.id)).map((c) => c.id);
        const pool = list.length ? list : fallback;
        choice = pool[Math.floor(rng() * pool.length)] ?? null;
        if (choice) filledRoles[turn.side].push(role);
        if (choice) ownPlayed.add(choice);
      }
      if (!choice) {
        i++;
        continue;
      }
      usedThisGame.add(choice);
      const role: Role | null =
        turn.phase === "pick" ? (filledRoles[turn.side][filledRoles[turn.side].length - 1] ?? null) : null;
      const row = {
        seriesId: s1.id,
        gameNumber,
        phase: turn.phase,
        side: turn.side,
        slot: turn.slot,
        championId: choice,
        role,
        auto: true,
      };
      live.push({ gameNumber, phase: turn.phase, side: turn.side, slot: turn.slot, championId: choice, role });
      await db.insert(draftEvents).values(row);
      i++;
    }
    if (stopAfterTurns === null) {
      const row = {
        seriesId: s1.id,
        gameNumber,
        phase: "pick" as const,
        side: turn_side_of_result(ourResult),
        slot: -1,
        championId: ourResult,
        role: null,
        auto: true,
      };
      await db.insert(draftEvents).values(row);
      live.push({
        gameNumber,
        phase: "pick",
        side: turn_side_of_result(ourResult),
        slot: -1,
        championId: ourResult,
        role: null,
      });
    }
  };

  await playGame(1, "WIN", null);
  await playGame(2, "LOSS", null);
  await playGame(3, "WIN", 4);

  const planRows = [
    {
      gameNumber: 1,
      title: "Open with bot flex",
      winCondition: "Bot lane priority → Herald into mid collapse by 14:00",
      priorityBans: ["Thresh", "Vi"],
      protectedPicks: ["Jinx", "Ahri"],
      flexPicks: ["Sylas", "Maokai"],
      branchIfLostFirst: "If they take Rakan first, pivot to disengage (Janna) and give up first Herald.",
      risk: "Their Lee Sin tempo games can snowball before our two hyper-carries come online.",
      confidence: 72,
    },
    {
      gameNumber: 2,
      title: "Fearless pressure — deny mid",
      winCondition: "Win top/mid side, force them onto unpractised bot combos",
      priorityBans: ["Ahri", "Rakan"],
      protectedPicks: ["Ornn", "Kai'Sa"],
      flexPicks: ["Galio", "Zeri"],
      branchIfLostFirst: "If we lose Azir contest, go 2-2 dive (Vi + Pyke) and end before 28:00.",
      risk: "Our S/A mid pool is 3 deep after G1 lockouts — plan for a Galio flex.",
      confidence: 58,
    },
    {
      gameNumber: 3,
      title: "Decider — engage race",
      winCondition: "First Baron contest with Sejuani/Bard pick-off board",
      priorityBans: ["Bard", "Sylas", "Rakan"],
      protectedPicks: ["Jinx", "Sejuani"],
      flexPicks: ["Camille", "Orianna"],
      branchIfLostFirst: "If they ban our signature bot combo twice, take Azir and scale past 30:00.",
      risk: "Only 2 S-grade top champion(s) remain fearless-eligible for Ranger.",
      confidence: 64,
    },
  ];
  for (const p of planRows) {
    await db.insert(draftPlans).values({
      seriesId: s1.id,
      gameNumber: p.gameNumber,
      title: p.title,
      winCondition: p.winCondition,
      priorityBans: resolveList(p.priorityBans),
      protectedPicks: resolveList(p.protectedPicks),
      flexPicks: resolveList(p.flexPicks),
      branchIfLostFirst: p.branchIfLostFirst,
      risk: p.risk,
      confidence: p.confidence,
    });
  }

  const [s2] = await db
    .insert(series)
    .values({
      ourTeamId: teamIds.get("C9")!,
      opponentTeamId: teamIds.get("AUR")!,
      label: "Weekly · vs Aurora Vanguard (BO5 prep)",
      format: "bo5",
      fearless: true,
      bansGame1: 8,
      bansFearless: 4,
      g1OurSide: "them",
      currentGame: 1,
      status: "planning",
      notes: "They love a 32-minute board. Blank the map by 24:00 or lose the scaling race.",
    })
    .returning({ id: series.id });

  await db.insert(draftPlans).values({
    seriesId: s2.id,
    gameNumber: 1,
    title: "Tempo over trade",
    winCondition: "Grubs + two dragons before 20:00",
    priorityBans: resolveList(["Azir", "Aphelios", "Janna"]),
    protectedPicks: resolveList(["Vi", "Caitlyn"]),
    flexPicks: resolveList(["Shen"]),
    branchIfLostFirst: "If Azir is released to them, take Sylas and dive the sidelanes before Azir hits 3 items.",
    risk: "Our board must close; they are 0-7 in sampled games past 36 minutes.",
    confidence: 61,
  });

  memo = true;
  return { ok: true, skipped: false, seriesId: s1.id };
}

function turn_side_of_result(result: "WIN" | "LOSS"): "us" | "them" {
  // result is recorded against our team; side field is reused to store winner side
  return result === "WIN" ? "us" : "them";
}

function clampN(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function avgOf(ids: string[], key: "engage" | "tempo" | "scale" | "teamfight") {
  const cs = ids.map((i) => CHAMPIONS.find((c) => c.id === i)).filter(Boolean) as typeof CHAMPIONS;
  if (!cs.length) return 50;
  return cs.reduce((a, c) => a + (c[key] as number), 0) / cs.length;
}

function pickFive(t: TeamSeed, rng: () => number, foe: TeamSeed) {
  const out: { championId: string; role: Role; player: string }[] = [];
  const used = new Set<string>();
  for (const role of ROLES) {
    const comfort = resolveList(t.comfort[role]).filter((c) => !used.has(c));
    const fallback = byRole(role).map((c) => c.id).filter((c) => !used.has(c));
    const list = comfort.length ? comfort : fallback;
    const pick = list[Math.floor(rng() * list.length)] ?? fallback[0];
    used.add(pick);
    out.push({ championId: pick, role, player: t.roster.find((r) => r[1] === role)![0] });
  }
  void foe;
  return out;
}

function banSix(t: TeamSeed, foe: TeamSeed, rng: () => number) {
  const threatPool = resolveList(Object.values(foe.comfort).flat());
  const own = resolveList(Object.values(t.comfort).flat());
  const out: string[] = [];
  for (let i = 0; i < 6; i++) {
    const src = i % 2 === 0 ? threatPool : [...threatPool, ...own];
    const c = src[Math.floor(rng() * src.length)];
    if (c && !out.includes(c)) out.push(c);
    if (out.length >= 6) break;
  }
  return out.slice(0, 6);
}

export async function seedIfNeeded() {
  if (memo === true) return;
  if (!seedIfNeededPromise) {
    seedIfNeededPromise = (async () => {
      if (!(await isSeeded())) await seedDatabase(false);
    })().finally(() => {
      seedIfNeededPromise = null;
    });
  }
  await seedIfNeededPromise;
}

export function stateFor(cfg: DraftConfig, events: DraftEventRow[]) {
  return buildSeriesState(cfg, events);
}
