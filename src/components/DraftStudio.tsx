"use client";

import { useEffect, useMemo, useState } from "react";
import { CHAMPIONS, CHAMPION_BY_ID, GRADE_WEIGHT } from "@/data/catalog";
import { ROLES, type Role } from "@/db/schema";
import type { Driver, TeamProfile } from "@/lib/draftEngine";
import { Chip, ChampTile, GradeBadge, Meter, Panel, RoleBadge, Tab } from "@/components/ui";
import { PlanBoard } from "@/components/PlanBoard";

type PlanRow = {
  id: number;
  gameNumber: number;
  title: string;
  winCondition: string;
  priorityBans: string[];
  protectedPicks: string[];
  flexPicks: string[];
  branchIfLostFirst: string;
  risk: string;
  confidence: number;
};

type Turn = { phase: "ban" | "pick"; side: "us" | "them"; slot: number; index: number };
type Game = {
  gameNumber: number;
  firstPickSide: "us" | "them";
  ourSideLabel: string;
  banCount: number;
  turns: Turn[];
  bans: { us: string[]; them: string[] };
  picks: { us: { championId: string; role: Role }[]; them: { championId: string; role: Role }[] };
  nextTurn: Turn | null;
  complete: boolean;
  result: "W" | "L" | null;
};
export type Snap = {
  series: { id: number; label: string; format: string; fearless: boolean; notes: string; bansGame1: number; bansFearless: number; g1OurSide: string };
  ourTeam: { id: number; name: string; tag: string; color: string };
  oppTeam: { id: number; name: string; tag: string; color: string; style: string };
  cfg: { swap: Record<number, boolean>; firstGamePickSide: string };
  state: { games: Game[]; seriesScore: { us: number; them: number }; activeGame: number };
  activeGame: number;
  evaluation: Record<string, { status: string; note: string }>;
  reports: { role: Role; summoner: string; eligibleSA: number; eligibleAny: number; best: string[]; depth: string; warning: string | null; counts: Record<string, number> }[];
  championGrades: Record<string, "S" | "A" | "B" | "C">;
  modelCalibration: { status: "uncalibrated"; sampleSize: number; brierScore: number | null; label: string };
  score: { prob: number; verdict: string; drivers: Driver[]; us: TeamProfile; them: TeamProfile };
  recs: { base: number; list: { championId: string; delta: number; prob: number; comfort: number; metaTier: string }[] } | null;
  banRecs: { championId: string; reason: string }[];
  plans: PlanRow[];
  openRole: Role | null;
  available: number;
  lockedUs: string[];
  lockedThem: string[];
  opponent: {
    aggressionIndex: number;
    scaleIndex: number;
    macro: Record<string, number>;
    callouts: { severity: string; title: string; detail: string; action: string }[];
    comfort: { championId: string; games: number; winRate: number; roles: Role[] }[];
    banPriority: { championId: string; games: number; rate: number }[];
    roleDepth: { role: Role; distinct: number; champs: string[] }[];
  };
  championMeta: Record<string, { name: string; roles: Role[]; tier: string; damageType: string }>;
};

const SECONDS = { ban: 30, pick: 25 };

export default function DraftStudio({ initial, initialPresentMode }: { initial: Snap; initialPresentMode: boolean }) {
  const [snap, setSnap] = useState<Snap>(initial);
  const [presentMode] = useState(initialPresentMode);
  const [tab, setTab] = useState<"draft" | "plan" | "export">("draft");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | Role>("ALL");
  const [hideIneligible, setHideIneligible] = useState(true);
  const [selectedRole, setSelectedRole] = useState<{ key: string; role: Role | null }>({
    key: "",
    role: initial.openRole,
  });
  const [clockState, setClockState] = useState<{ key: string; remaining: number }>({ key: "", remaining: 0 });

  const games = snap.state.games;
  const [view, setView] = useState<number>(initial.activeGame);
  const active: Game = games.find((g) => g.gameNumber === view) ?? games.find((g) => g.gameNumber === snap.activeGame) ?? games[games.length - 1];
  const live = active.gameNumber === snap.activeGame && !active.complete;
  const nextPhase = active.nextTurn?.phase;
  const turnKey = `${active.gameNumber}-${active.turns.length}-${active.bans.us.length + active.bans.them.length + active.picks.us.length + active.picks.them.length}`;
  const roleKey = `${snap.activeGame}-${active.picks.us.length}`;
  const selRole = selectedRole.key === roleKey
    ? selectedRole.role
    : active.picks.us.find((p) => !p.role)?.role ?? snap.openRole;

  useEffect(() => {
    if (!live || !nextPhase) return;
    const total = SECONDS[nextPhase];
    const id = setInterval(() => {
      setClockState((state) => ({
        key: turnKey,
        remaining: Math.max(0, (state.key === turnKey ? state.remaining : total) - 1),
      }));
    }, 1000);
    return () => clearInterval(id);
  }, [turnKey, live, nextPhase]);

  const left = live && active.nextTurn
    ? (clockState.key === turnKey ? clockState.remaining : SECONDS[active.nextTurn.phase])
    : 0;

  async function act(body: Record<string, unknown>, url = `/api/series/${snap.series.id}/actions`) {
    if (busy) return;
    if (presentMode) {
      setErr("Present mode is read-only.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "Request rejected");
      else {
        setSnap(j);
        if (typeof j.activeGame === "number") setView(j.activeGame);
      }
    } catch {
      setErr("Request failed — check the connection and try again");
    } finally {
      setBusy(false);
    }
  }

  async function simulateSeries() {
    if (busy || presentMode) return;
    setBusy(true);
    setErr(null);
    try {
      const response = await fetch(`/api/series/${snap.series.id}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const result = await response.json();
      if (!response.ok) setErr(result.error ?? "Simulation failed.");
      else {
        setSnap(result);
        setView(result.activeGame);
      }
    } catch {
      setErr("Simulation request failed — check the connection and try again");
    } finally {
      setBusy(false);
    }
  }

  const gradeFor = (champId: string): "S" | "A" | "B" | "C" | undefined => {
    if (snap.championGrades?.[champId]) return snap.championGrades[champId];
    const m = snap.championMeta[champId];
    if (!m) return undefined;
    if (m.tier === "S") return "S";
    if (m.tier === "A") return "A";
    if (m.tier === "B") return "B";
    return "C";
  };

  const onBoard = (id: string) => snap.evaluation[id]?.status ?? "eligible";
  const isUsTurn = live && active.nextTurn?.side === "us";

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return CHAMPIONS.filter((c) => {
      const st = onBoard(c.id);
      if (hideIneligible && st !== "eligible" && st !== "fearless_them") return false;
      if (roleFilter !== "ALL" && !(c.roles.includes(roleFilter) || c.flex.includes(roleFilter))) return false;
      if (needle && !c.name.toLowerCase().includes(needle) && !c.id.toLowerCase().includes(needle)) return false;
      return true;
    }).sort((a, b) => {
      const ta = GRADE_WEIGHT[gradeFor(a.id) ?? "C"];
      const tb = GRADE_WEIGHT[gradeFor(b.id) ?? "C"];
      return tb - ta;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, roleFilter, hideIneligible, snap.evaluation]);

  const clickChamp = (id: string) => {
    if (presentMode || !isUsTurn || busy) return;
    const st = onBoard(id);
    if (st !== "eligible" && st !== "fearless_them") {
      setErr(`Illegal for us: ${snap.evaluation[id]?.note ?? st}`);
      return;
    }
    if (active.nextTurn!.phase === "ban") act({ type: "ban", championId: id, gameNumber: active.gameNumber });
    else act({ type: "pick", championId: id, gameNumber: active.gameNumber, role: selRole ?? undefined });
  };

  const mm = String(Math.floor(left / 60)).padStart(1, "0");
  const ss = String(left % 60).padStart(2, "0");
  const probPct = Math.round(snap.score.prob * 100);

  return (
    <div aria-busy={busy} className={`flex flex-col gap-4 ${presentMode ? "present-mode" : ""}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <div className="eyebrow">{snap.ourTeam.name} vs {snap.oppTeam.name} · {snap.series.format.toUpperCase()}</div>
          <h1 className="text-[22px] leading-tight font-bold tracking-tight">{snap.series.label}</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <Chip tone={snap.series.fearless ? "violet" : "neutral"}>{snap.series.fearless ? "Fearless ON" : "Standard"}</Chip>
          <Chip tone="ice">{snap.state.seriesScore.us}–{snap.state.seriesScore.them}</Chip>
          <Chip tone="neutral">{snap.series.bansGame1} bans G1 · {snap.series.bansFearless} per fearless game</Chip>
          <Chip tone="mint">{snap.available} champions eligible</Chip>
        </div>
        <div className="ml-auto flex items-center gap-1">
          {!presentMode && <button
            type="button"
            disabled={busy}
            onClick={simulateSeries}
            className="mr-1 rounded-md border border-violet/40 bg-violet/10 px-2.5 py-1 text-[11.5px] font-bold text-violet hover:bg-violet/20"
            title="Fill every remaining turn of the series with legal, meta-weighted actions"
          >
            ⚡ simulate series
          </button>}
          {games.map((g) => (
            <button
              key={g.gameNumber}
              onClick={() => setView(g.gameNumber)}
              className={`rounded-md border px-2.5 py-1 text-[12px] font-bold ${
                g.gameNumber === active.gameNumber ? "border-ice/60 bg-ice/15 text-ice" : "border-edge bg-panel2 text-mute"
              }`}
              title={g.complete ? "Review game" : "In progress"}
            >
              G{g.gameNumber}
              {g.result ? <span className={g.result === "W" ? "text-mint" : "text-rose"}> · {g.result}</span> : null}
            </button>
          ))}
          <a
            href={`/draft/${snap.series.id}/review`}
            className="rounded-md border border-violet/40 bg-violet/10 px-2.5 py-1 text-[12px] font-bold text-violet hover:bg-violet/20"
          >
            post-series review
          </a>
          <div className="ml-2">
            <Tab active={tab === "draft"} onClick={() => setTab("draft")}>Live Draft</Tab>
            <Tab active={tab === "plan"} onClick={() => setTab("plan")}>Series Plan</Tab>
            <Tab active={tab === "export"} onClick={() => setTab("export")}>Export</Tab>
          </div>
        </div>
      </div>

      {err && (
        <div
          role="alert"
          aria-live="assertive"
          className="rise rounded-lg border border-rose/40 bg-rose/10 px-3 py-2 text-[12.5px] text-rose"
        >
          <b>Action failed:</b> {err}
        </div>
      )}

      {tab === "draft" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Ladder */}
          <Panel
            className="xl:col-span-4"
            title={`Game ${active.gameNumber} ladder · ${active.ourSideLabel}`}
            right={
              <div className="flex items-center gap-2">
                {active.nextTurn ? (
                  <span className={`tick rounded px-2 py-0.5 text-[12px] font-bold ${left <= 5 ? "bg-rose/20 text-rose" : "bg-panel2 text-mute"}`}>
                    {mm}:{ss}
                  </span>
                ) : (
                  <Chip tone="mint">complete</Chip>
                )}
                {!presentMode && <button onClick={() => act({ type: "undo" })} className="rounded border border-edge px-2 py-0.5 text-[11px] text-mute hover:text-white">undo</button>}
                {!presentMode && <button onClick={() => act({ type: "resetGame", gameNumber: active.gameNumber })} className="rounded border border-edge px-2 py-0.5 text-[11px] text-mute hover:text-white">reset</button>}
              </div>
            }
          >
            <div className="mb-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-ice/30 bg-ice/5 p-2">
                <div className="eyebrow">C9 bans</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {active.bans.us.length === 0 && <span className="text-[11px] text-mute">—</span>}
                  {active.bans.us.map((id) => <ChampTile key={id} id={id} size={30} strike />)}
                </div>
              </div>
              <div className="rounded-lg border border-rose/30 bg-rose/5 p-2">
                <div className="eyebrow">{snap.oppTeam.tag} bans</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {active.bans.them.length === 0 && <span className="text-[11px] text-mute">—</span>}
                  {active.bans.them.map((id) => <ChampTile key={id} id={id} size={30} strike />)}
                </div>
              </div>
            </div>

            <ol className="flex flex-col gap-1">
              {active.turns.map((t, i) => {
                const filled =
                  t.phase === "ban"
                    ? countIdx(active.turns.slice(0, i), t)
                    : i - active.banCount;
                const champ =
                  t.phase === "ban"
                    ? active.bans[t.side][t.side === "us" ? countSide(active.turns.slice(0, i + 1), "ban", "us") - 1 : countSide(active.turns.slice(0, i + 1), "ban", "them") - 1]
                    : active.picks[t.side][countSide(active.turns.slice(0, i + 1), "pick", t.side) - 1];
                const isNow = active.nextTurn?.index === t.index;
                return (
                  <li
                    key={`${t.phase}-${t.side}-${t.index}`}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                      isNow ? "on-clock border-ice bg-ice/10" : "border-edge/70 bg-panel2/60"
                    }`}
                  >
                    <span className="tick w-5 text-[10px] text-mute">{i + 1}</span>
                    <span
                      className="h-4 w-1 rounded-full"
                      style={{ background: t.side === "us" ? "#4cc2ff" : "#ff5c7a" }}
                    />
                    <span className="w-9 text-[10px] font-bold uppercase tracking-wider" style={{ color: t.side === "us" ? "#4cc2ff" : "#ff5c7a" }}>
                      {t.side === "us" ? snap.ourTeam.tag : snap.oppTeam.tag}
                    </span>
                    <span className={`w-8 text-[10px] ${t.phase === "ban" ? "text-rose" : "text-mint"}`}>{t.phase}</span>
                    {champ ? (
                      <div className="flex items-center gap-2">
                        <ChampTile id={cid(champ)} size={28} />
                        {t.phase === "pick" && crole(champ) && <RoleBadge role={crole(champ)!} />}
                        {t.phase === "pick" && (
                          <span className="text-[11px] text-mute">{CHAMPION_BY_ID.get(cid(champ))?.name}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11.5px] text-mute">{isNow ? "awaiting selection" : "—"}</span>
                    )}
                    <span className="ml-auto text-[10px] text-mute">{filled >= 0 ? "" : ""}</span>
                  </li>
                );
              })}
            </ol>

            {active.complete && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-edge bg-panel2 p-2">
                <span className="text-[12px] text-mute">Series result for game {active.gameNumber}:</span>
                <button onClick={() => act({ type: "result", gameNumber: active.gameNumber, win: true })} className="rounded bg-mint/15 px-2.5 py-1 text-[12px] font-bold text-mint ring-1 ring-mint/40">Win</button>
                <button onClick={() => act({ type: "result", gameNumber: active.gameNumber, win: false })} className="rounded bg-rose/15 px-2.5 py-1 text-[12px] font-bold text-rose ring-1 ring-rose/40">Loss</button>
                {active.result && <button onClick={() => act({ type: "clearResult", gameNumber: active.gameNumber })} className="rounded border border-edge px-2 py-1 text-[11px] text-mute">clear</button>}
                {active.result && <Chip tone={active.result === "W" ? "mint" : "rose"}>recorded {active.result}</Chip>}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <TeamBoard label={`${snap.ourTeam.tag} comp`} picks={active.picks.us} profile={snap.score.us} tone="#e4e4e7" />
              <TeamBoard label={`${snap.oppTeam.tag} comp`} picks={active.picks.them} profile={snap.score.them} tone="#71717a" />
            </div>
          </Panel>

          {/* Champion pool */}
          <Panel
            className="xl:col-span-5"
            title={
              isUsTurn
                ? active.nextTurn?.phase === "ban"
                  ? `Pick a ${snap.ourTeam.tag} ban — ${active.bans.us.length}/${active.banCount / 2} used`
                  : `Pick a champion for ${selRole ?? "flex"} — ${active.picks.us.length}/5`
                : `Board view — ${active.nextTurn ? `${active.nextTurn.side === "us" ? snap.ourTeam.tag : snap.oppTeam.tag} on the clock` : "game complete"}`
            }
            right={
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-[11px] text-mute">
                  <input type="checkbox" checked={hideIneligible} onChange={(e) => setHideIneligible(e.target.checked)} /> hide locked
                </label>
                {!presentMode && <button
                  onClick={() => act({ type: "autoTurn" })}
                  className="rounded bg-violet/15 px-2 py-0.5 text-[11px] font-semibold text-violet ring-1 ring-violet/40 hover:bg-violet/25"
                  title="Let the engine take the highest-value legal action for whichever team is on the clock"
                >
                  ⚡ auto-turn
                </button>}
              </div>
            }
          >
            {!live && (
              <div className="mb-3 rounded-md border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-[11.5px] text-amber">
                Review mode — Game {active.gameNumber} is not the live game (Game {snap.activeGame}). Ladder data is
                read-only; the suggestion rail always reflects the current board.
              </div>
            )}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search 70+ champions…"
                className="w-52 rounded-md border border-edge bg-void px-2.5 py-1.5 text-[12.5px] outline-none placeholder:text-mute/70 focus:border-ice"
              />
              <div className="flex items-center gap-1">
                <FilterChip active={roleFilter === "ALL"} onClick={() => setRoleFilter("ALL")}>All</FilterChip>
                {ROLES.map((r) => (
                  <FilterChip key={r} active={roleFilter === r} onClick={() => setRoleFilter(r)} role={r}>{r}</FilterChip>
                ))}
              </div>
              {active.nextTurn?.phase === "pick" && isUsTurn && (
                <div className="ml-auto flex items-center gap-1">
                  <span className="eyebrow">slot</span>
                  {ROLES.map((r) => {
                    const taken = active.picks.us.some((p) => p.role === r);
                    return (
                      <button
                        key={r}
                        disabled={taken}
                        onClick={() => setSelectedRole({ key: roleKey, role: r })}
                        className={`rounded px-1.5 py-0.5 text-[10.5px] font-bold ${
                          taken ? "bg-panel2 text-mute/40 line-through" : selRole === r ? "bg-ice/20 text-ice ring-1 ring-ice/50" : "bg-panel2 text-mute hover:text-white"
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {active.nextTurn?.phase === "ban" && isUsTurn && snap.banRecs.length > 0 && (
              <Strip title="Engine ban priority (opponent pick frequency × win rate × still available)">
                {snap.banRecs.slice(0, 5).map((b, i) => (
                  <button key={b.championId} onClick={() => clickChamp(b.championId)} className="flex items-center gap-2 rounded-md border border-edge bg-panel2 px-2 py-1 text-[11px] hover:border-ice">
                    <span className="text-mute">{i + 1}</span>
                    <ChampTile id={b.championId} size={24} />
                    <span className="font-semibold">{CHAMPION_BY_ID.get(b.championId)?.name}</span>
                    <span className="text-mute">{b.reason}</span>
                  </button>
                ))}
              </Strip>
            )}

            {active.nextTurn?.phase === "pick" && isUsTurn && snap.recs && (
              <Strip title={`Best legal replies for ${selRole ?? "any open slot"} (Δ win-prob vs base ${Math.round(snap.recs.base * 100)}%)`}>
                {snap.recs.list.map((r, i) => (
                  <button key={r.championId} onClick={() => clickChamp(r.championId)} className="flex items-center gap-2 rounded-md border border-edge bg-panel2 px-2 py-1 text-[11px] hover:border-mint">
                    <span className="text-mute">{i + 1}</span>
                    <ChampTile id={r.championId} size={24} />
                    <span className="font-semibold">{CHAMPION_BY_ID.get(r.championId)?.name}</span>
                    <span className={r.delta >= 0 ? "text-mint" : "text-rose"}>{r.delta >= 0 ? "+" : ""}{r.delta.toFixed(1)}%</span>
                  </button>
                ))}
              </Strip>
            )}

            <div className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-2">
              {filtered.map((c) => {
                const st = onBoard(c.id);
                const blocked = st !== "eligible" && st !== "fearless_them";
                const tier = snap.championMeta[c.id]?.tier;
                return (
                  <ChampTile
                    key={c.id}
                    id={c.id}
                    size={52}
                    dim={blocked || !isUsTurn}
                    strike={st === "banned" || st === "fearless_us"}
                    ring={st === "fearless_them" ? "#9d7bff" : undefined}
                    onClick={() => clickChamp(c.id)}
                    title={`${c.name} — ${snap.evaluation[c.id]?.note ?? "Available"} · meta ${tier}`}
                    badge={<GradeBadge grade={gradeFor(c.id) ?? tier} />}
                    footer={
                      <span className="w-full truncate bg-black/45 px-0.5 py-0.5 text-center text-[9px] text-mute">
                        {st === "eligible" ? c.name : `${c.name} 🔒`}
                      </span>
                    }
                  />
                );
              })}
              {!filtered.length && <div className="col-span-full py-6 text-center text-[12px] text-mute">No champions match this filter.</div>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[10.5px] text-mute">
              <Legend color="#ff5c7a" label="banned this game" />
              <Legend color="#f5c451" label="already picked" />
              <Legend color="#9d7bff" label="fearless lock (we played it)" />
              <Legend color="#79f2c4" label="they played it — still ours to take" />
            </div>
          </Panel>

          {/* Right rail */}
          <div className="flex flex-col gap-4 xl:col-span-3">
            <Panel title="Draft strength (heuristic model)">
              <div className="flex items-end gap-3">
                <div className="tick text-4xl font-bold" style={{ color: probPct >= 50 ? "#79f2c4" : "#ff5c7a" }}>{probPct}%</div>
                <div className="pb-1 text-[11px] text-mute">estimated win probability<br />for {snap.ourTeam.tag} · game {active.gameNumber}</div>
              </div>
              <div className="mt-2 bar">
                <i style={{ width: `${probPct}%`, background: "linear-gradient(90deg,#4cc2ff,#79f2c4)" }} />
              </div>
              <p className="mt-2 rounded border border-amber/30 bg-amber/10 px-2 py-1 text-[10.5px] text-amber" title="The coefficient fit and out-of-sample Brier score are pending.">
                {snap.modelCalibration.label}
                {snap.modelCalibration.brierScore !== null ? ` · Brier ${snap.modelCalibration.brierScore.toFixed(3)}` : ""}
              </p>
              <p className="mt-2 text-[11.5px] text-mute">{snap.score.verdict}</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {snap.score.drivers.slice(0, 6).map((d) => (
                  <li key={d.label} className="text-[11.5px]">
                    <div className="flex items-baseline justify-between">
                      <span>{d.label}</span>
                      <span className={`tick font-bold ${d.delta >= 0 ? "text-mint" : "text-rose"}`}>{d.delta >= 0 ? "+" : ""}{d.delta.toFixed(1)}</span>
                    </div>
                    <div className="text-[10.5px] text-mute">{d.note}</div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <MiniStat a="Engage" u={snap.score.us.engage} t={snap.score.them.engage} />
                <MiniStat a="Scaling" u={snap.score.us.scale} t={snap.score.them.scale} />
                <MiniStat a="Teamfight" u={snap.score.us.teamfight} t={snap.score.them.teamfight} />
                <MiniStat a="Tempo" u={snap.score.us.tempo} t={snap.score.them.tempo} />
              </div>
            </Panel>

            <Panel title="Fearless ledger">
              <div className="flex items-center justify-between text-[11px] text-mute">
                <span>{snap.ourTeam.tag} locked: <b className="text-rose">{snap.lockedUs.length}</b></span>
                <span>{snap.oppTeam.tag} locked: <b className="text-violet">{snap.lockedThem.length}</b></span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {snap.lockedUs.length === 0 && <span className="text-[11px] text-mute">No locks yet — game 1 opens a clean pool.</span>}
                {snap.lockedUs.map((id) => <ChampTile key={id} id={id} size={28} strike title={`${id} locked for ${snap.ourTeam.tag} for the rest of the series`} />)}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {snap.lockedThem.map((id) => <ChampTile key={id} id={id} size={28} ring="#9d7bff" title={`${id} consumed by ${snap.oppTeam.tag}`} />)}
              </div>
              <p className="mt-2 text-[11px] text-mute">
                Consumed pool: <b className="text-white">{new Set([...snap.lockedUs, ...snap.lockedThem]).size}</b> champions of {Object.keys(snap.championMeta).length}. Every additional game
                permanently shrinks the board — this is what a spreadsheet loses track of.
              </p>
            </Panel>

            <Panel title="Pool depth after this game" right={<Chip tone={snap.reports.some((r) => r.depth === "critical") ? "rose" : "mint"}>{snap.reports.filter((r) => r.depth !== "strong").length} flags</Chip>}>
              <ul className="flex flex-col gap-2">
                {snap.reports.map((r) => (
                  <li key={r.summoner}>
                    <div className="flex items-center gap-2 text-[11.5px]">
                      <RoleBadge role={r.role} />
                      <b>{r.summoner}</b>
                      <span className="ml-auto text-mute">{r.eligibleSA} S/A left</span>
                    </div>
                    <Meter
                      value={Math.min(100, r.eligibleSA * 22)}
                      tone={r.depth === "critical" ? "#ff5c7a" : r.depth === "thin" ? "#f5c451" : "#79f2c4"}
                    />
                    {r.warning && <div className="mt-0.5 text-[10.5px] text-rose">{r.warning}</div>}
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title={`${snap.oppTeam.tag} dossier — live callouts`} right={<a href={`/scouting/${snap.oppTeam.id}`} className="text-[11px] text-ice hover:underline">full report →</a>}>
              <div className="mb-2 flex items-center gap-3 text-[11px] text-mute">
                <span>aggro <b className="text-amber">{snap.opponent.aggressionIndex}</b></span>
                <span>scaling <b className="text-violet">{snap.opponent.scaleIndex}</b></span>
                <span>avg game <b className="text-white">{snap.opponent.macro.avgMinutes?.toFixed(1)}</b></span>
              </div>
              <ul className="flex flex-col gap-2">
                {snap.opponent.callouts.slice(0, 4).map((c, i) => (
                  <li key={i} className="rounded-md border border-edge bg-panel2/60 p-2">
                    <div className="flex items-center gap-2">
                      <Chip tone={c.severity === "critical" ? "rose" : c.severity === "high" ? "amber" : "ice"}>{c.severity}</Chip>
                      <b className="text-[12px]">{c.title}</b>
                    </div>
                    <p className="mt-1 text-[11px] text-mute">{c.detail}</p>
                    <p className="mt-1 text-[11px] text-mint">→ {c.action}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      )}

      {tab === "plan" && (
        <PlanBoard
          snap={snap}
          onSave={async (payload) => {
            await act(payload, `/api/series/${snap.series.id}/plans`);
          }}
          onPatch={async (payload) => {
            await act(payload, `/api/series/${snap.series.id}`);
          }}
        />
      )}
      {tab === "export" && <PlanBoard snap={snap} exportMode />}
    </div>
  );
}

function cid(c: string | { championId: string }) {
  return typeof c === "string" ? c : c.championId;
}
function crole(c: string | { championId: string; role?: Role }) {
  return typeof c === "string" ? null : (c.role ?? null);
}
function countIdx(turns: Turn[], t: Turn) {
  return turns.filter((x) => x.phase === t.phase && x.side === t.side).length;
}
function countSide(turns: Turn[], phase: "ban" | "pick", side: "us" | "them") {
  return turns.filter((x) => x.phase === phase && x.side === side).length;
}

function FilterChip({ active, onClick, children, role }: { active: boolean; onClick: () => void; children: React.ReactNode; role?: Role }) {
  return (
    <button
      onClick={onClick}
      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${active ? "bg-ice/20 text-ice ring-1 ring-ice/50" : "bg-panel2 text-mute hover:text-white"}`}
      style={role && active ? { background: "rgba(76,194,255,.18)" } : undefined}
    >
      {children}
    </button>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <i className="h-2 w-2 rounded-full" style={{ background: color }} /> {label}
    </span>
  );
}

function Strip({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 rounded-lg border border-edge bg-void/60 p-2">
      <div className="eyebrow mb-1.5">{title}</div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function MiniStat({ a, u, t }: { a: string; u: number; t: number }) {
  const uu = Math.round(u ?? 0);
  const tt = Math.round(t ?? 0);
  return (
    <div>
      <div className="flex justify-between text-[10.5px] text-mute"><span>{a}</span><span className="tick">{uu} vs {tt}</span></div>
      <Meter value={uu + 40 > 100 ? 100 : Math.max(6, ((uu + 1) / (uu + tt + 2)) * 100)} tone={uu >= tt ? "#e4e4e7" : "#71717a"} />
    </div>
  );
}

function TeamBoard({ label, picks, profile, tone }: { label: string; picks: { championId: string; role: Role }[]; profile: TeamProfile; tone: string }) {
  return (
    <div className="rounded-lg border p-2" style={{ borderColor: `${tone}44`, background: `${tone}0d` }}>
      <div className="eyebrow mb-1.5">{label}</div>
      <div className="flex gap-1">
        {picks.length === 0 && <span className="text-[11px] text-mute">no picks yet</span>}
        {picks.map((p) => <ChampTile key={p.championId} id={p.championId} size={30} ring={tone} title={`${p.championId} · ${p.role}`} />)}
      </div>
      <div className="mt-1.5 text-[10.5px] text-mute">
        win-con: <b className="text-white">{profile?.winCon ?? "—"}</b> · damage AD {Math.round((profile?.adShare ?? 0) * 100)}% / AP {Math.round((profile?.apShare ?? 0) * 100)}%
      </div>
    </div>
  );
}
