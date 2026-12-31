import { CHAMPION_BY_ID, CHAMPIONS } from "@/data/catalog";
import type { Role } from "@/db/schema";
import { ROLES } from "@/db/schema";
import { avg, clamp } from "@/lib/util";

export type MatchLike = {
  opponentName: string;
  event: string;
  patch: string;
  gameNumber: number;
  fearless: boolean;
  resultWin: boolean;
  blueSide: boolean;
  minutes: number;
  firstBlood: boolean;
  firstTower: boolean;
  firstHerald: boolean;
  firstDragon: boolean;
  firstBaron: boolean;
  dragonsFor: number;
  dragonsAgainst: number;
  baronsFor: number;
  grubsFor: number;
  goldDiff15: number;
  killsFor: number;
  killsAgainst: number;
  ourPicks: { championId: string; role: Role; player: string }[];
  ourBans: string[];
  theirPicks: { championId: string; role: Role }[];
  theirBans: string[];
};

export type ChampStat = {
  championId: string;
  games: number;
  wins: number;
  winRate: number;
  roles: Role[];
  banGames: number;
};

export type Callout = {
  severity: "critical" | "high" | "medium" | "info";
  title: string;
  detail: string;
  action: string;
};

export type Dossier = ReturnType<typeof buildDossier>;

export function buildDossier(ms: MatchLike[], meta: { teamName: string; tag: string; style: string; gamesPlayed: number }) {
  const n = ms.length || 1;
  const pickAgg = new Map<string, ChampStat>();
  const banAgg = new Map<string, number>();
  const roleBans = new Map<Role, number>();

  const bump = (m: Map<string, ChampStat>, id: string, win: boolean, role: Role) => {
    const cur =
      m.get(id) ?? { championId: id, games: 0, wins: 0, winRate: 0, roles: [], banGames: 0 };
    cur.games++;
    if (win) cur.wins++;
    if (!cur.roles.includes(role)) cur.roles.push(role);
    m.set(id, cur);
  };

  for (const m of ms) {
    m.ourPicks.forEach((p) => bump(pickAgg, p.championId, m.resultWin, p.role));
    m.ourBans.forEach((b) => banAgg.set(b, (banAgg.get(b) ?? 0) + 1));
  }
  for (const [, st] of pickAgg) st.winRate = st.games ? st.wins / st.games : 0;

  const sortedPicks = [...pickAgg.values()].sort((a, b) => b.games - a.games);
  const comfort = sortedPicks.filter((p) => p.games / n >= 0.32);
  const flexThreats = sortedPicks.filter((p) => p.roles.length > 1);
  const sortedBans = [...banAgg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);

  const firstPickAgg = new Map<string, number>();
  for (const m of ms) {
    const fp = m.ourPicks[0];
    if (fp) firstPickAgg.set(fp.championId, (firstPickAgg.get(fp.championId) ?? 0) + 1);
  }
  const firstPickTendency = [...firstPickAgg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const roleDepth = ROLES.map((role) => {
    const ids = new Set<string>();
    for (const m of ms) m.ourPicks.filter((p) => p.role === role).forEach((p) => ids.add(p.championId));
    return { role, distinct: ids.size, champs: [...ids] };
  });

  const rate = (f: (m: MatchLike) => boolean) => ms.filter(f).length / n;
  const macro = {
    winRate: rate((m) => m.resultWin),
    blueRate: rate((m) => m.blueSide),
    avgMinutes: avg(ms.map((m) => m.minutes)),
    firstBlood: rate((m) => m.firstBlood),
    firstTower: rate((m) => m.firstTower),
    firstHerald: rate((m) => m.firstHerald),
    firstDragon: rate((m) => m.firstDragon),
    firstBaron: rate((m) => m.firstBaron),
    dragonsFor: avg(ms.map((m) => m.dragonsFor)),
    dragonsAgainst: avg(ms.map((m) => m.dragonsAgainst)),
    baronsFor: avg(ms.map((m) => m.baronsFor)),
    grubsFor: avg(ms.map((m) => m.grubsFor)),
    goldDiff15: avg(ms.map((m) => m.goldDiff15)),
    kills: avg(ms.map((m) => m.killsFor + m.killsAgainst)),
    winWhenFirstBlood: (() => {
      const g = ms.filter((m) => m.firstBlood);
      return g.length ? g.filter((m) => m.resultWin).length / g.length : 0;
    })(),
    winWhenDown15: (() => {
      const g = ms.filter((m) => m.goldDiff15 < -750);
      return g.length ? g.filter((m) => m.resultWin).length / g.length : 0;
    })(),
    lateWinRate: (() => {
      const g = ms.filter((m) => m.minutes >= 32);
      return g.length ? g.filter((m) => m.resultWin).length / g.length : 0;
    })(),
    earlyWinRate: (() => {
      const g = ms.filter((m) => m.minutes < 29);
      return g.length ? g.filter((m) => m.resultWin).length / g.length : 0;
    })(),
  };

  const compProfile = profileFromIds(ms.flatMap((m) => m.ourPicks.map((p) => p.championId)));
  const aggressionIndex = clamp(
    macro.firstBlood * 45 + macro.firstTower * 30 + clamp(macro.goldDiff15 / 40, -12, 12) + compProfile.tempo * 0.25,
    0,
    100,
  );
  const scaleIndex = clamp(compProfile.scale * 0.6 + macro.lateWinRate * 40, 0, 100);

  const callouts: Callout[] = [];
  const topBan = sortedBans[0];
  if (topBan && topBan[1] / n >= 0.3) {
    const st = pickAgg.get(topBan[0]);
    const releasedDetail =
      st
        ? ` They picked it ${st.games}/${n} times and won ${Math.round(st.winRate * 100)}% of those games.`
        : ` No pick data exists for ${topBan[0]} in this sample.`;
    callouts.push({
      severity: "high",
      title: `Priority ban: ${topBan[0]}`,
      detail: `They ban ${topBan[0]} in ${Math.round((topBan[1] / n) * 100)}% of sampled games.${releasedDetail}`,
      action: st && st.winRate < 0.45 ? `Consider releasing it early — win-rate says it is a respect ban, not a threat.` : `Use ban #1 or hold it as a flex to deny their tempo.`,
    });
  }
  for (const c of comfort.slice(0, 3)) {
    const champ = CHAMPION_BY_ID.get(c.championId);
    callouts.push({
      severity: c.games / n >= 0.5 ? "critical" : "high",
      title: `Signature: ${c.championId}${champ ? ` (${champ.roles.join("/")})` : ""}`,
      detail: `Picked in ${c.games}/${n} games with ${Math.round(c.winRate * 100)}% win rate. Roles seen: ${c.roles.join(", ")}.`,
      action:
        c.winRate >= 0.6
          ? `Ban it or draft into its weakest axis (${champ ? weakestAxis(champ.id) : "n/a"}).`
          : `Beat it with a counter rather than spending a ban.`,
    });
  }
  if (flexThreats.length) {
    const f = flexThreats[0];
    callouts.push({
      severity: "medium",
      title: `Flex ambiguity: ${f.championId}`,
      detail: `They run ${f.championId} at ${f.roles.join(" and ")} — lane assignment is unknowable until pick 4.`,
      action: `Do not ban into the flex; hold your own reply flex so you counter later in the ladder.`,
    });
  }
  const thin = roleDepth.filter((r) => r.distinct <= 4);
  for (const r of thin) {
    callouts.push({
      severity: "high",
      title: `Shallow ${r.role} pool: ${r.distinct} unique champion${r.distinct === 1 ? "" : "s"}`,
      detail: `Across ${n} games their ${r.role} only appeared on ${r.champs.join(", ")}.`,
      action: `Sequence bans on their ${r.role} comfort in games 2-3 — fearless locks will empty that pool.`,
    });
  }
  callouts.push({
    severity: aggressionSeverity(aggressionIndex),
    title: `Game-flow identity`,
    detail: `First blood ${Math.round(macro.firstBlood * 100)}%, first tower ${Math.round(macro.firstTower * 100)}%, gold@15 ${macro.goldDiff15 >= 0 ? "+" : ""}${macro.goldDiff15.toFixed(0)}. Average game ${macro.avgMinutes.toFixed(1)} min.`,
    action:
      aggressionIndex > 65
        ? `They want the game decided before 26:00. Draft wave-clear + disengage; avoid two hyper-carries.`
        : aggressionIndex < 45
          ? `They are happy to lose the early for a 32+ min board. Take lane tempo and close the map by 24:00.`
          : `Flexible. Punish whichever objective they ignore first.`,
  });
  if (macro.winWhenDown15 > 0.35) {
    callouts.push({
      severity: "medium",
      title: `Comeback tolerance`,
      detail: `They still win ${Math.round(macro.winWhenDown15 * 100)}% of games when behind at 15:00.`,
      action: `An early lead is not a win condition — convert to Baron or an ace before celebrating.`,
    });
  }
  if (macro.firstBaron < 0.4) {
    callouts.push({
      severity: "info",
      title: `Baron timing is slow`,
      detail: `They take first Baron in only ${Math.round(macro.firstBaron * 100)}% of games.`,
      action: `Set vision early at 20:00; they are unlikely to contest on schedule.`,
    });
  }

  const vulnerable = sortedPicks
    .filter((p) => p.games >= 3 && p.winRate <= 0.4)
    .slice(0, 3)
    .map((p) => ({ ...p, verdict: "Over-played, under-performing — free ban value" }));

  return {
    meta: { ...meta, games: ms.length },
    macro,
    aggressionIndex: Math.round(aggressionIndex),
    scaleIndex: Math.round(scaleIndex),
    compProfile,
    comfort,
    allPicks: sortedPicks,
    banPriority: sortedBans.map(([championId, games]) => ({ championId, games, rate: games / n })),
    firstPickTendency,
    flexThreats,
    roleDepth,
    vulnerable,
    callouts,
  };
}

function aggressionSeverity(a: number): Callout["severity"] {
  return a > 65 ? "high" : a < 45 ? "medium" : "info";
}

function weakestAxis(id: string) {
  const c = CHAMPION_BY_ID.get(id);
  if (!c) return "unknown";
  const axes: [string, number][] = [
    ["scaling", c.scale],
    ["engage", c.engage],
    ["escape", c.escape],
    ["teamfight", c.teamfight],
    ["early tempo", c.tempo],
    ["utility", c.utility],
  ];
  axes.sort((a, b) => a[1] - b[1]);
  return axes[0][0];
}

export function profileFromIds(ids: string[]) {
  const cs = ids.map((i) => CHAMPION_BY_ID.get(i)).filter(Boolean) as typeof CHAMPIONS;
  return {
    scale: avg(cs.map((c) => c.scale)),
    engage: avg(cs.map((c) => c.engage)),
    poke: avg(cs.map((c) => c.poke)),
    teamfight: avg(cs.map((c) => c.teamfight)),
    tempo: avg(cs.map((c) => c.tempo)),
    escape: avg(cs.map((c) => c.escape)),
    utility: avg(cs.map((c) => c.utility)),
  };
}

/** Counter heuristics: rate candidate champions against a target threat. */
export function countersOf(targetId: string, limit = 4) {
  const t = CHAMPION_BY_ID.get(targetId);
  if (!t) return [] as { championId: string; score: number; reason: string }[];
  const out = CHAMPIONS.filter((c) => c.id !== t.id).map((c) => {
    let score = 0;
    const reasons: string[] = [];
    if (t.engage >= 70) {
      score += (c.escape - t.engage) * 0.14;
      if (c.escape > 60) reasons.push("out-disesngages their engage");
      if (c.utility >= 70) {
        score += 4;
        reasons.push("hard CC answers the dive");
      }
    }
    if (t.scale >= 75) {
      score += (c.tempo - t.scale) * 0.12 + c.tempo * 0.05;
      if (c.tempo >= 70) reasons.push("pressures before their win condition");
    }
    if (t.teamfight >= 75) {
      score += (c.poke - 40) * 0.1;
      if (c.poke >= 60) reasons.push("pokes them off the objective");
    }
    if (t.damageType === "AP" && c.damageType === "AD") score += 2;
    if (t.damageType === "AD" && c.damageType === "AP") score += 2;
    if (c.teamfight > t.teamfight) score += (c.teamfight - t.teamfight) * 0.06;
    if (!reasons.length) reasons.push("statistically neutral lane reply");
    return { championId: c.id, score, reason: reasons.slice(0, 2).join(" · ") };
  });
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function macroContextFrom(d: Dossier) {
  return {
    opponentAvgMinutes: d.macro.avgMinutes,
    opponentEarlyAggro: d.aggressionIndex,
    opponentScalePref: d.scaleIndex,
    opponentWinRate: d.macro.winRate,
  };
}
