import { describe, expect, it } from "vitest";
import {
  buildSeriesState,
  buildTurns,
  evaluateGame,
  fearlessLocksFor,
  firstPickSideFor,
  poolReports,
  profileOf,
  recommendations,
  scoreDraft,
  validateAction,
  type DraftConfig,
  type DraftEventRow,
  type PlayerPoolRow,
} from "@/lib/draftEngine";
import { ROLES } from "@/db/schema";

const cfg: DraftConfig = {
  format: "bo3",
  fearless: true,
  bansGame1: 6,
  bansFearless: 4,
  firstGamePickSide: "us",
  swap: {},
};

/** Deterministically play a whole game out of the turn sequence. */
function runGame(cfg: DraftConfig, game: number, banPool: string[], usPicks: string[], themPicks: string[]): DraftEventRow[] {
  const turns = buildTurns(cfg, game);
  const out: DraftEventRow[] = [];
  let b = 0;
  const counters = { us: 0, them: 0 };
  for (const t of turns) {
    if (t.phase === "ban") {
      out.push({ gameNumber: game, phase: "ban", side: t.side, slot: t.slot, championId: banPool[b++], role: null });
    } else {
      const list = t.side === "us" ? usPicks : themPicks;
      const i = counters[t.side]++;
      out.push({
        gameNumber: game,
        phase: "pick",
        side: t.side,
        slot: t.slot,
        championId: list[i],
        role: ROLES[i],
      });
    }
  }
  return out;
}

const G1_BANS = ["Ahri", "Zed", "Jinx", "Thresh", "Ornn", "Ashe", "Syndra", "Leona", "Zoe", "Jhin", "Zac", "Lulu"];
const G1_US = ["Gnar", "Vi", "Orianna", "Caitlyn", "Rakan"];
const G1_THEM = ["Aatrox", "LeeSin", "Azir", "Kaisa", "Nautilus"];
const G2_BANS = ["Malphite", "Yone", "Senna", "Pyke", "Taric", "Karma"];
const G2_US = ["Sett", "Kayn", "Akali", "Varus", "Braum"];
const G2_THEM = ["Renekton", "Viego", "Galio", "Draven", "Karma2".replace("2", "")];

describe("fearless turn generator", () => {
  it("game 1 has 6 bans in snake order then a 1-2-2 pick ladder", () => {
    const turns = buildTurns(cfg, 1);
    expect(turns).toHaveLength(16);
    expect(turns.slice(0, 6).map((t) => t.side)).toEqual(["us", "them", "them", "us", "us", "them"]);
    expect(turns.slice(6).map((t) => t.side)).toEqual([
      "us", "them", "them", "us", "us", "them", "them", "us", "us", "them",
    ]);
    expect(turns.filter((t) => t.phase === "pick" && t.side === "us")).toHaveLength(5);
  });

  it("fearless games shrink the ban phase but keep 10 picks", () => {
    const turns = buildTurns(cfg, 2);
    expect(turns).toHaveLength(14);
    expect(turns.filter((t) => t.phase === "ban")).toHaveLength(4);
    expect(turns.filter((t) => t.phase === "pick")).toHaveLength(10);
  });

  it("first pick alternates sides every game", () => {
    expect(firstPickSideFor(cfg, 1)).toBe("us");
    expect(firstPickSideFor(cfg, 2)).toBe("them");
    expect(firstPickSideFor(cfg, 3)).toBe("us");
  });

  it("swap moves the 4th/5th pick block to the other team", () => {
    const swapped: DraftConfig = { ...cfg, swap: { 1: true } };
    const std = buildTurns(cfg, 1).filter((t) => t.phase === "pick").map((t) => t.side);
    const sw = buildTurns(swapped, 1).filter((t) => t.phase === "pick").map((t) => t.side);
    expect(std.slice(0, 6)).toEqual(sw.slice(0, 6));
    expect(std.slice(6)).not.toEqual(sw.slice(6));
    expect(sw.filter((s) => s === "us")).toHaveLength(5);
  });
});

describe("fearless lock derivation", () => {
  const events = runGame(cfg, 1, G1_BANS, G1_US, G1_THEM);

  it("locks champions a team already played, for that team only", () => {
    const locksUs = fearlessLocksFor(cfg, events, "us", 2);
    expect(locksUs).toEqual(G1_US);
    expect(fearlessLocksFor(cfg, events, "them", 2)).toEqual(G1_THEM);
  });

  it("does not lock bans, only picks", () => {
    expect(fearlessLocksFor(cfg, events, "us", 2)).not.toContain("Ahri");
  });

  it("is inert when the series is not fearless", () => {
    expect(fearlessLocksFor({ ...cfg, fearless: false }, events, "us", 2)).toEqual([]);
  });

  it("accumulates across games", () => {
    const all = [...events, ...runGame(cfg, 2, G2_BANS, G2_US, G2_THEM)];
    expect(fearlessLocksFor(cfg, all, "us", 3)).toEqual([...G1_US, ...G2_US]);
    expect(new Set(fearlessLocksFor(cfg, all, "us", 3)).size).toBe(10);
  });
});

describe("server-side action validation", () => {
  const g1 = runGame(cfg, 1, G1_BANS, G1_US, G1_THEM);
  const g2 = runGame(cfg, 2, G2_BANS, G2_US, G2_THEM);

  it("rejects acting out of phase", () => {
    expect(validateAction(cfg, [], { gameNumber: 1, phase: "pick", side: "us", championId: "Ahri" }).ok).toBe(false);
  });

  it("rejects acting on the opponent's turn", () => {
    expect(validateAction(cfg, [], { gameNumber: 1, phase: "ban", side: "them", championId: "Ahri" }).ok).toBe(false);
  });

  it("rejects unknown champions", () => {
    expect(validateAction(cfg, [], { gameNumber: 1, phase: "ban", side: "us", championId: "NotAChampion" }).ok).toBe(false);
  });

  it("accepts a legal first ban", () => {
    const res = validateAction(cfg, [], { gameNumber: 1, phase: "ban", side: "us", championId: "Ahri" });
    expect(res.ok).toBe(true);
    expect(res.slot).toBe(1);
  });

  it("rejects re-banning a champion already on the board", () => {
    const ev: DraftEventRow[] = [{ gameNumber: 1, phase: "ban", side: "us", slot: 1, championId: "Ahri", role: null }];
    const res = validateAction(cfg, ev, { gameNumber: 1, phase: "ban", side: "them", championId: "Ahri" });
    expect(res.ok).toBe(false);
  });

  it("blocks a fearless-violating pick with an explicit reason", () => {
    // game 2 bans + their first pick are logged, so "us" are on the clock next
    const events = [...g1, ...g2.slice(0, 5)];
    const res = validateAction(cfg, events, { gameNumber: 2, phase: "pick", side: "us", championId: "Gnar", role: "TOP" });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/FEARLESS VIOLATION/);
  });

  it("allows the same champion for the opposing team in a later game", () => {
    const events = [...g1, ...g2.slice(0, 4)];
    const res = validateAction(cfg, events, { gameNumber: 2, phase: "pick", side: "them", championId: "Gnar", role: "TOP" });
    expect(res.ok).toBe(true);
  });

  it("rejects filling an already-assigned role", () => {
    const events = [...g1, ...g2.slice(0, 4), ...g2.slice(4, 6)];
    const res = validateAction(cfg, events, { gameNumber: 2, phase: "pick", side: "us", championId: "Sett", role: "TOP" });
    expect(res.ok).toBe(false);
  });
});

describe("series state", () => {
  it("advances the active game once a draft completes", () => {
    const events = [...runGame(cfg, 1, G1_BANS, G1_US, G1_THEM)];
    const state = buildSeriesState(cfg, events);
    expect(state.games[0].complete).toBe(true);
    expect(state.games[1].complete).toBe(false);
    expect(state.activeGame).toBe(2);
    expect(state.lockedUs).toEqual(G1_US);
  });

  it("reads series results from the event log", () => {
    const events: DraftEventRow[] = [
      ...runGame(cfg, 1, G1_BANS, G1_US, G1_THEM),
      { gameNumber: 1, phase: "pick", side: "us", slot: -1, championId: "WIN", role: null },
      ...runGame(cfg, 2, G2_BANS, G2_US, G2_THEM),
      { gameNumber: 2, phase: "pick", side: "them", slot: -1, championId: "LOSS", role: null },
    ];
    const state = buildSeriesState(cfg, events);
    expect(state.seriesScore).toEqual({ us: 1, them: 1 });
    expect(state.games[0].result).toBe("W");
    expect(state.games[1].result).toBe("L");
    // result markers must not be treated as draft actions
    expect(state.games[0].picks.us).toHaveLength(5);
  });
});

describe("board evaluation", () => {
  it("labels bans, taken picks and both fearless lock sets", () => {
    const events = [...runGame(cfg, 1, G1_BANS, G1_US, G1_THEM), ...runGame(cfg, 2, G2_BANS, G2_US, G2_THEM)];
    const midGame2 = events.slice(0, 16 + 6);
    const evaluation = evaluateGame(cfg, midGame2, 2, "us");
    expect(evaluation.status.get("Malphite")).toBe("banned");
    expect(evaluation.status.get("Sett")).toBe("taken_us");
    expect(evaluation.status.get("Renekton")).toBe("taken_them");
    expect(evaluation.status.get("Gnar")).toBe("fearless_us");
    // they played Azir in G1: locked for them, still ours to take
    expect(evaluation.status.get("Azir")).toBe("fearless_them");
    expect(evaluation.status.get("Ornn")).toBe("eligible");
  });
});

describe("strength model", () => {
  it("neutral-fills undrafted slots instead of treating them as zero", () => {
    const p = profileOf([]);
    expect(p.engage).toBeCloseTo(50, 1);
    expect(p.scale).toBeCloseTo(50, 1);
  });

  it("is symmetric for mirrored boards", () => {
    const s = scoreDraft({ usPicks: ["Ornn", "Vi", "Ahri", "Jinx", "Thresh"], themPicks: ["Ornn", "Vi", "Ahri", "Jinx", "Thresh"], firstPickSide: "us", usTurnCount: 5, themTurnCount: 5 });
    expect(s.prob).toBeGreaterThan(0.3);
    expect(s.prob).toBeLessThan(0.7);
  });

  it("rewards engage against an escape-less board", () => {
    const aggressive = scoreDraft({
      usPicks: ["Vi", "Leona", "Rakan", "Nautilus", "Alistar"],
      themPicks: ["Azir", "Jhin", "Ornn", "Vayne", "Lulu"],
      firstPickSide: "us",
      usTurnCount: 5,
      themTurnCount: 5,
      macro: { opponentAvgMinutes: 34, opponentEarlyAggro: 30, opponentScalePref: 90, opponentWinRate: 0.5 },
    });
    expect(aggressive.drivers.length).toBeGreaterThan(3);
    expect(aggressive.drivers.some((d) => d.label === "Engage vs escape")).toBe(true);
  });

  it("only recommends legal champions", () => {
    const events = [...runGame(cfg, 1, G1_BANS, G1_US, G1_THEM), ...runGame(cfg, 2, G2_BANS, [], [])];
    const evaluation = evaluateGame(cfg, events, 2, "us");
    const recs = recommendations({
      evaluation,
      poolRows: [],
      role: "MID",
      usPicks: [],
      themPicks: [],
      firstPickSide: "them",
    });
    const locked = new Set(fearlessLocksFor(cfg, events, "us", 2));
    for (const r of recs.list) {
      expect(["eligible", "fearless_them"]).toContain(evaluation.status.get(r.championId));
      expect(locked.has(r.championId)).toBe(false);
    }
  });
});

describe("pool collapse detection", () => {
  const poolRows = (champions: string[], grade: "S" | "A"): PlayerPoolRow[] =>
    champions.map((c, i) => ({
      playerId: 1,
      summoner: "Cipher",
      role: "MID",
      championId: c,
      grade,
      games: 10 + i,
      wins: 6,
      lastPlayedDays: 5,
    }));

  it("flags a starter with no comfort champion left", () => {
    const events = [...runGame(cfg, 1, G1_BANS, G1_US, G1_THEM), ...runGame(cfg, 2, G2_BANS, [], [])];
    const evaluation = evaluateGame(cfg, events, 2, "us");
    // Gnar and Vi are S-grade comfort, but we already spent them this series.
    const reports = poolReports(poolRows(["Gnar", "Vi"], "S"), evaluation);
    expect(reports[0].eligibleSA).toBe(0);
    expect(reports[0].depth).toBe("critical");
    expect(reports[0].warning).toMatch(/no S\/A champion left/);
  });

  it("still counts champions the opponent consumed as available to us", () => {
    const events = [...runGame(cfg, 1, G1_BANS, G1_US, G1_THEM), ...runGame(cfg, 2, G2_BANS, [], [])];
    const evaluation = evaluateGame(cfg, events, 2, "us");
    const reports = poolReports(poolRows(["Azir", "Kaisa", "Nautilus"], "S"), evaluation);
    expect(evaluation.status.get("Azir")).toBe("fearless_them");
    expect(reports[0].eligibleSA).toBe(3);
    expect(reports[0].depth).toBe("strong");
  });

  it("reports strong depth when the pool survives", () => {
    const events = runGame(cfg, 2, G2_BANS, G2_US, G2_THEM);
    const evaluation = evaluateGame(cfg, events, 2, "us");
    const reports = poolReports(poolRows(["Ahri", "Orianna", "Azir", "Syndra"], "A"), evaluation);
    expect(reports[0].depth).toBe("strong");
    expect(reports[0].eligibleSA).toBe(4);
  });
});
