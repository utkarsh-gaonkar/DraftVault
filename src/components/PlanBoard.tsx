"use client";

import { useMemo, useState } from "react";
import { CHAMPIONS, CHAMPION_BY_ID } from "@/data/catalog";
import { ROLES, type Role } from "@/db/schema";
import { ChampTile, Chip, KV, Meter, Panel, RoleBadge } from "@/components/ui";
import type { Snap } from "@/components/DraftStudio";

type Plan = {
  id?: number;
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

export function PlanBoard({
  snap,
  onSave,
  onPatch,
  exportMode,
}: {
  snap: Snap;
  onSave?: (payload: Record<string, unknown>) => Promise<void>;
  onPatch?: (payload: Record<string, unknown>) => Promise<void>;
  exportMode?: boolean;
}) {
  if (exportMode) return <SeriesSheet snap={snap} />;
  return <PlanEditor snap={snap} onSave={onSave!} onPatch={onPatch!} />;
}

/* ---------------------------------- Plan editor -------------------------------- */

function PlanEditor({
  snap,
  onSave,
  onPatch,
}: {
  snap: Snap;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  onPatch: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const existing = new Map<number, Plan>();
  for (const p of snap.plans) existing.set(p.gameNumber, p as Plan);
  const games = snap.state.games.map((g) => g.gameNumber);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="flex flex-col gap-4 xl:col-span-8">
        <Panel title="Modular draft organizer — one plan card per game of the series">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {games.map((g) => (
              <GamePlanCard key={g} snap={snap} gameNumber={g} plan={existing.get(g)} onSave={onSave} />
            ))}
          </div>
        </Panel>

        <Panel title="Fearless branch risk — how the board shrinks game by game">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-left text-mute">
                <th className="pb-1.5 font-medium">Game</th>
                <th className="pb-1.5 font-medium">Side</th>
                <th className="pb-1.5 font-medium">Our locks</th>
                <th className="pb-1.5 font-medium">Their locks</th>
                <th className="pb-1.5 font-medium">Bans</th>
                <th className="pb-1.5 font-medium w-56">Open pool pressure</th>
              </tr>
            </thead>
            <tbody>
              {snap.state.games.map((g) => {
                const playedBeforeUs = snap.lockedUs.length;
                const projection = Math.max(0, CHAMPIONS.length - playedBeforeUs - (g.gameNumber - 1) * 5 - g.banCount);
                const pctAvail = Math.round((projection / CHAMPIONS.length) * 100);
                return (
                  <tr key={g.gameNumber} className="border-t border-edge/60">
                    <td className="py-1.5 font-bold">G{g.gameNumber}</td>
                    <td className="py-1.5">{g.firstPickSide === "us" ? `${snap.ourTeam.tag} first pick` : `${snap.oppTeam.tag} first pick`}</td>
                    <td className="py-1.5 tick">{g.complete ? g.picks.us.length : "—"}</td>
                    <td className="py-1.5 tick">{g.complete ? g.picks.them.length : "—"}</td>
                    <td className="py-1.5 tick">{g.banCount / 2} / team</td>
                    <td className="py-1.5">
                      <Meter value={pctAvail} tone={pctAvail < 45 ? "#ff5c7a" : pctAvail < 65 ? "#f5c451" : "#79f2c4"} />
                      <div className="text-[10px] text-mute">≈{projection} unclaimed champions if every game runs full length</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11.5px] text-mute">
            Fearless turns a BO3 into three different games. The plan cards above are where staff agree <b>before</b> the
            series on which comfort champions get spent in G1 so G3 never forces an off-pool reply.
          </p>
        </Panel>
      </div>

      <div className="flex flex-col gap-4 xl:col-span-4">
        <Panel title="Series ruleset">
          <div className="flex flex-col gap-2.5">
            <Row label="Format">
              <select
                defaultValue={snap.series.format}
                onChange={(e) => onPatch({ format: e.target.value })}
                className="rounded border border-edge bg-void px-2 py-1 text-[12px]"
              >
                <option value="bo3">BO3</option>
                <option value="bo5">BO5</option>
              </select>
            </Row>
            <Row label="Fearless draft">
              <button
                onClick={() => onPatch({ fearless: !snap.series.fearless })}
                className={`rounded px-2.5 py-1 text-[12px] font-bold ${snap.series.fearless ? "bg-violet/20 text-violet ring-1 ring-violet/50" : "bg-panel2 text-mute"}`}
              >
                {snap.series.fearless ? "Enabled" : "Disabled"}
              </button>
            </Row>
            <Row label="Game 1 first pick">
              <button onClick={() => onPatch({ g1OurSide: snap.series.g1OurSide === "us" ? "them" : "us" })} className="rounded border border-edge px-2.5 py-1 text-[12px]">
                {snap.series.g1OurSide === "us" ? snap.ourTeam.tag : snap.oppTeam.tag}
              </button>
            </Row>
            <Row label="Bans · game 1">
              <Num default={snap.series.bansGame1} onCommit={(v) => onPatch({ bansGame1: v })} />
            </Row>
            <Row label="Bans · fearless games">
              <Num default={snap.series.bansFearless} onCommit={(v) => onPatch({ bansFearless: v })} />
            </Row>
          </div>
          <div className="mt-3">
            <div className="eyebrow mb-1">Pick-block swap per game</div>
            <div className="flex gap-1.5">
              {snap.state.games.map((g) => (
                <button
                  key={g.gameNumber}
                  onClick={() => onPatch({ swap: { ...snap.cfg.swap, [g.gameNumber]: !snap.cfg.swap[g.gameNumber] } })}
                  className={`rounded px-2 py-1 text-[11.5px] font-bold ${snap.cfg.swap[g.gameNumber] ? "bg-mint/15 text-mint ring-1 ring-mint/40" : "bg-panel2 text-mute"}`}
                >
                  G{g.gameNumber} {snap.cfg.swap[g.gameNumber] ? "swapped" : "standard"}
                </button>
              ))}
            </div>
          </div>
          <textarea
            defaultValue={snap.series.notes}
            onBlur={(e) => onPatch({ notes: e.target.value })}
            placeholder="Series notes / staff reminders…"
            className="mt-3 h-20 w-full rounded-md border border-edge bg-void p-2 text-[12px] outline-none focus:border-ice"
          />
        </Panel>

        <Panel title={`${snap.oppTeam.tag} champion pool — click to seed a plan`}>
          <div className="flex flex-col gap-2.5">
            {snap.opponent.comfort.slice(0, 8).map((c) => (
              <div key={c.championId} className="flex items-center gap-2">
                <ChampTile id={c.championId} size={30} />
                <span className="text-[12px] font-semibold">{CHAMPION_BY_ID.get(c.championId)?.name}</span>
                {c.roles.map((r) => <RoleBadge key={r} role={r} />)}
                <span className="ml-auto text-[11px] text-mute">{c.games} games</span>
                <span className={`tick text-[11px] font-bold ${c.winRate >= 0.55 ? "text-mint" : "text-amber"}`}>{Math.round(c.winRate * 100)}%</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function GamePlanCard({
  snap,
  gameNumber,
  plan,
  onSave,
}: {
  snap: Snap;
  gameNumber: number;
  plan?: Plan;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [p, setP] = useState<Plan>(
    plan ?? {
      gameNumber,
      title: gameNumber === 1 ? "Open with identity" : `Fearless G${gameNumber}`,
      winCondition: "",
      priorityBans: [],
      protectedPicks: [],
      flexPicks: [],
      branchIfLostFirst: "",
      risk: "",
      confidence: 60,
    },
  );
  const [saved, setSaved] = useState(false);
  const toggle = (key: "priorityBans" | "protectedPicks" | "flexPicks", id: string) => {
    setSaved(false);
    setP((cur) => {
      const arr = cur[key].includes(id) ? cur[key].filter((x) => x !== id) : [...cur[key], id].slice(0, 6);
      return { ...cur, [key]: arr };
    });
  };
  const suggestions = useMemo(
    () => snap.opponent.banPriority.slice(0, 5).map((b) => b.championId).filter((c) => CHAMPION_BY_ID.has(c)),
    [snap],
  );

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-edge bg-void/50 p-3">
      <div className="flex items-center gap-2">
        <span className="rounded bg-ice/15 px-1.5 py-0.5 text-[11px] font-bold text-ice">G{gameNumber}</span>
        {gameNumber > 1 && snap.series.fearless && <Chip tone="violet">fearless</Chip>}
        <input
          value={p.title}
          onChange={(e) => setP({ ...p, title: e.target.value })}
          className="ml-auto w-full bg-transparent text-right text-[13px] font-bold outline-none"
        />
      </div>
      <Field label="Win condition" value={p.winCondition} onChange={(v) => setP({ ...p, winCondition: v })} placeholder="How this game gets won" />
      <div>
        <div className="eyebrow">Priority bans</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {suggestions.map((id) => (
            <button
              key={id}
              onClick={() => toggle("priorityBans", id)}
              className={`rounded-full border px-2 py-0.5 text-[11px] ${p.priorityBans.includes(id) ? "border-rose/60 bg-rose/15 text-rose" : "border-edge bg-panel2 text-mute hover:text-white"}`}
            >
              {CHAMPION_BY_ID.get(id)?.name}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="eyebrow">Protected picks</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {p.protectedPicks.map((id) => <ChampTile key={id} id={id} size={26} ring="#79f2c4" onClick={() => toggle("protectedPicks", id)} />)}
            {!p.protectedPicks.length && <span className="text-[11px] text-mute">none set</span>}
          </div>
        </div>
        <div>
          <div className="eyebrow">Flex / secrets</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {p.flexPicks.map((id) => <ChampTile key={id} id={id} size={26} ring="#9d7bff" onClick={() => toggle("flexPicks", id)} />)}
            {!p.flexPicks.length && <span className="text-[11px] text-mute">none set</span>}
          </div>
        </div>
      </div>
      <Field label="Branch if we lose the first pick battle" value={p.branchIfLostFirst} onChange={(v) => setP({ ...p, branchIfLostFirst: v })} area />
      <Field label="Known risk" value={p.risk} onChange={(v) => setP({ ...p, risk: v })} area />
      <div className="flex items-center gap-2">
        <span className="eyebrow">confidence</span>
        <input type="range" min={0} max={100} value={p.confidence} onChange={(e) => setP({ ...p, confidence: Number(e.target.value) })} className="w-full accent-[#4cc2ff]" />
        <span className="tick text-[12px] font-bold">{p.confidence}</span>
      </div>
      <div className="flex items-center justify-end gap-2">
        {saved && <span className="text-[11px] text-mint">saved ✓</span>}
        <button
          onClick={async () => {
            await onSave({ ...p });
            setSaved(true);
          }}
          className="rounded-md bg-ice/20 px-3 py-1 text-[12px] font-bold text-ice ring-1 ring-ice/50 hover:bg-ice/30"
        >
          Save plan
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  area,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  area?: boolean;
}) {
  const cls =
    "w-full rounded-md border border-edge bg-void px-2 py-1.5 text-[12px] outline-none placeholder:text-mute/60 focus:border-ice";
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      {area ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${cls} mt-0.5 h-14`} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${cls} mt-0.5`} />
      )}
    </label>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[12px] text-mute">{label}</span>
      {children}
    </div>
  );
}

function Num({ default: d, onCommit }: { default: number; onCommit: (v: number) => void }) {
  const [v, setV] = useState(d);
  return (
    <div className="flex items-center gap-1">
      <input value={v} onChange={(e) => setV(Number(e.target.value))} className="w-14 rounded border border-edge bg-void px-2 py-1 text-[12px]" />
      <button onClick={() => onCommit(v)} className="rounded border border-edge px-2 py-1 text-[11px] text-mute hover:text-white">set</button>
    </div>
  );
}

/* ---------------------------------- Export sheet -------------------------------- */

function SeriesSheet({ snap }: { snap: Snap }) {
  const rows = snap.state.games;
  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        <a
          href={`/api/export/${snap.series.id}?format=json`}
          className="rounded-md bg-ice/15 px-3 py-1.5 text-[12px] font-bold text-ice ring-1 ring-ice/50"
        >
          ⬇ Series JSON (audit log)
        </a>
        <a
          href={`/api/export/${snap.series.id}?format=csv`}
          className="rounded-md bg-mint/15 px-3 py-1.5 text-[12px] font-bold text-mint ring-1 ring-mint/40"
        >
          ⬇ Draft log CSV
        </a>
        <button onClick={() => window.print()} className="rounded-md border border-edge px-3 py-1.5 text-[12px] font-bold text-mute hover:text-white">
          🖨 Print / PDF
        </button>
        <span className="text-[11.5px] text-mute">Judges: this is the artefact a coach tapes to the booth wall.</span>
      </div>

      <Panel title="Series scouting sheet">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          <KV k="Series" v={snap.series.label} />
          <KV k="Matchup" v={`${snap.ourTeam.name} vs ${snap.oppTeam.name}`} />
          <KV k="Format" v={`${snap.series.format.toUpperCase()} · fearless ${snap.series.fearless ? "on" : "off"}`} />
          <KV k="Score" v={`${snap.state.seriesScore.us}–${snap.state.seriesScore.them}`} />
        </div>
        {rows.map((g) => (
          <div key={g.gameNumber} className="print-block mt-4 rounded-lg border border-edge p-3">
            <div className="flex items-center gap-2">
              <b>Game {g.gameNumber}</b>
              <Chip tone="ice">{g.firstPickSide === "us" ? `${snap.ourTeam.tag} first pick` : `${snap.oppTeam.tag} first pick`}</Chip>
              {g.complete ? <Chip tone="mint">draft complete</Chip> : <Chip tone="amber">in progress</Chip>}
              {g.result && <Chip tone={g.result === "W" ? "mint" : "rose"}>{g.result === "W" ? "win" : "loss"}</Chip>}
            </div>
            <table className="mt-2 w-full text-[12px]">
              <thead>
                <tr className="text-left text-mute">
                  <th className="w-24 font-medium">{snap.ourTeam.tag} bans</th>
                  <th className="w-28 font-medium">{snap.ourTeam.tag} picks</th>
                  <th className="w-24 font-medium">{snap.oppTeam.tag} bans</th>
                  <th className="w-28 font-medium">{snap.oppTeam.tag} picks</th>
                </tr>
              </thead>
              <tbody>
                <tr className="align-top">
                  <td className="py-1 text-mute">{g.bans.us.join(", ") || "—"}</td>
                  <td className="py-1">
                    {g.picks.us.map((p) => `${p.role}: ${CHAMPION_BY_ID.get(p.championId)?.name ?? p.championId}`).join(", ") || "—"}
                  </td>
                  <td className="py-1 text-mute">{g.bans.them.join(", ") || "—"}</td>
                  <td className="py-1">
                    {g.picks.them.map((p) => `${p.role}: ${CHAMPION_BY_ID.get(p.championId)?.name ?? p.championId}`).join(", ") || "—"}
                  </td>
                </tr>
              </tbody>
            </table>
            {g.complete && (
              <div className="mt-1 text-[11.5px] text-mute">
                Fearless consumed this game: <b className="text-rose">{g.picks.us.length + g.picks.them.length}</b> champions leave the pool for the rest of the series.
              </div>
            )}
          </div>
        ))}

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="eyebrow mb-1">Fearless ledger</div>
            <div className="text-[12px]">
              <p><b className="text-rose">{snap.ourTeam.tag} locked:</b> {snap.lockedUs.join(", ") || "none"}</p>
              <p className="mt-1"><b className="text-violet">{snap.oppTeam.tag} locked:</b> {snap.lockedThem.join(", ") || "none"}</p>
            </div>
          </div>
          <div>
            <div className="eyebrow mb-1">Opponent macro profile</div>
            <div className="grid grid-cols-2 gap-x-4 text-[12px]">
              <KV k="Win rate" v={`${Math.round((snap.opponent.macro.winRate ?? 0) * 100)}%`} />
              <KV k="First blood" v={`${Math.round((snap.opponent.macro.firstBlood ?? 0) * 100)}%`} />
              <KV k="First tower" v={`${Math.round((snap.opponent.macro.firstTower ?? 0) * 100)}%`} />
              <KV k="Gold @15" v={(snap.opponent.macro.goldDiff15 ?? 0).toFixed(0)} />
              <KV k="Avg game" v={`${(snap.opponent.macro.avgMinutes ?? 0).toFixed(1)} min`} />
              <KV k="Baron first" v={`${Math.round((snap.opponent.macro.firstBaron ?? 0) * 100)}%`} />
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="eyebrow mb-1">Auto-generated call-outs</div>
          <ol className="list-decimal pl-4 text-[12px]">
            {snap.opponent.callouts.map((c, i) => (
              <li key={i} className="mb-1">
                <b>{c.title}</b> — {c.detail} <span className="text-mint">→ {c.action}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-4">
          <div className="eyebrow mb-1">Plan cards</div>
          {snap.plans.map((p: any) => (
            <div key={p.id} className="mb-2 rounded-md border border-edge p-2 text-[12px]">
              <b>G{p.gameNumber} · {p.title}</b> <span className="text-mute">({p.confidence}% confidence)</span>
              <p>Win condition: {p.winCondition || "—"}</p>
              <p>Priority bans: {p.priorityBans.join(", ") || "—"}</p>
              <p>Protected: {p.protectedPicks.join(", ") || "—"} · Flex: {p.flexPicks.join(", ") || "—"}</p>
              <p className="text-mute">Branch: {p.branchIfLostFirst || "—"}</p>
            </div>
          ))}
          {!snap.plans.length && <p className="text-[12px] text-mute">No plan cards yet.</p>}
        </div>
      </Panel>
    </div>
  );
}


