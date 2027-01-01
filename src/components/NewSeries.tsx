"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Team = { id: number; name: string; tag: string; isUs: boolean; region: string; style: string; color: string };

export function NewSeriesForm({ teams, ourTag }: { teams: Team[]; ourTag: string }) {
  const router = useRouter();
  const opponents = [...new Map(teams.filter((t) => !t.isUs).map((team) => [team.tag, team])).values()];
  const [opp, setOpp] = useState(opponents[0]?.id ?? 1);
  const [format, setFormat] = useState("bo3");
  const [fearless, setFearless] = useState(true);
  const [side, setSide] = useState("us");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/series", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opponentTeamId: opp, format, fearless, g1OurSide: side, label, bansGame1: format === "bo5" ? 8 : 6, bansFearless: 4 }),
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error ?? "could not create series");
    router.push(`/draft/${j.id}`);
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="eyebrow mb-1">Opponent</div>
        <div className="grid grid-cols-2 gap-2">
          {opponents.map((t) => (
            <button
              key={t.id}
              onClick={() => setOpp(t.id)}
              className={`rounded-lg border p-2 text-left transition ${opp === t.id ? "border-ice bg-ice/10" : "border-edge bg-panel2 hover:border-edge2"}`}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
                <b className="text-[13px]">{t.name}</b>
                <span className="ml-auto text-[10.5px] text-mute">{t.region}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-mute">{t.style}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <label className="block">
          <span className="eyebrow">Format</span>
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="mt-1 w-full rounded-md border border-edge bg-void px-2 py-1.5 text-[12.5px]">
            <option value="bo3">BO3</option>
            <option value="bo5">BO5</option>
          </select>
        </label>
        <label className="block">
          <span className="eyebrow">G1 first pick</span>
          <select value={side} onChange={(e) => setSide(e.target.value)} className="mt-1 w-full rounded-md border border-edge bg-void px-2 py-1.5 text-[12.5px]">
            <option value="us">{ourTag}</option>
            <option value="them">Opponent</option>
          </select>
        </label>
        <label className="block">
          <span className="eyebrow">Ruleset</span>
          <button
            onClick={() => setFearless(!fearless)}
            className={`mt-1 w-full rounded-md border px-2 py-1.5 text-[12.5px] font-semibold ${fearless ? "border-violet/50 bg-violet/15 text-violet" : "border-edge bg-panel2 text-mute"}`}
          >
            {fearless ? "Fearless ON" : "Standard"}
          </button>
        </label>
      </div>
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Series label (e.g. Weekly · vs Aurora Vanguard)"
        className="rounded-md border border-edge bg-void px-2.5 py-1.5 text-[12.5px] outline-none placeholder:text-mute/60 focus:border-ice"
      />
      {err && <div className="text-[12px] text-rose">{err}</div>}
      <button
        onClick={create}
        disabled={busy}
        className="rounded-md bg-ice px-3 py-2 text-[13px] font-bold text-void transition hover:brightness-110 disabled:opacity-60"
      >
        {busy ? "Preparing board…" : "Open Draft Studio →"}
      </button>
    </div>
  );
}

export function QuickSeriesButton({ teamId, teamName }: { teamId: number; teamName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await fetch("/api/series", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ opponentTeamId: teamId, format: "bo3", fearless: true, label: `Prep series vs ${teamName}` }),
        });
        const j = await r.json();
        setBusy(false);
        if (r.ok) router.push(`/draft/${j.id}`);
      }}
      className="rounded-md bg-ice/15 px-3 py-1.5 text-[12px] font-bold text-ice ring-1 ring-ice/40 hover:bg-ice/25 disabled:opacity-60"
    >
      {busy ? "…" : `Prepare ${teamName} series →`}
    </button>
  );
}
