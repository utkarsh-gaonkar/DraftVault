import Link from "next/link";
import type { CSSProperties } from "react";
import { asc, desc } from "drizzle-orm";
import { CHAMPION_BY_ID } from "@/data/catalog";
import { db } from "@/db";
import { matches, teams } from "@/db/schema";
import { seedIfNeeded } from "@/db/seed";
import { Chip, Meter, Panel } from "@/components/ui";
import { buildDossier } from "@/lib/insights";
import { loadMatches } from "@/lib/repo";

export const dynamic = "force-dynamic";

type TeamCardStyle = CSSProperties & { "--team-color": string };

export default async function ScoutingIndex() {
  await seedIfNeeded();
  const teamRows = await db.select().from(teams).orderBy(desc(teams.isUs), asc(teams.id));
  const all = [...new Map(teamRows.map((team) => [team.tag, team])).values()];
  const cards = [];
  for (const t of all) {
    const ms = await loadMatches(t.id);
    const d = buildDossier(ms, { teamName: t.name, tag: t.tag, style: t.style, gamesPlayed: ms.length });
    cards.push({ team: t, dossier: d, count: ms.length });
  }
  const us = cards.find((c) => c.team.isUs);
  const foes = cards.filter((c) => !c.team.isUs);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Macro scouting</div>
          <h1 className="text-[24px] font-bold tracking-tight">Opponent scouting</h1>
          <p className="max-w-3xl text-[13px] text-mute">
            Review opponent tendencies, priority picks, and macro signals before the series.
          </p>
          <div className="mt-3">
            <Chip tone="amber">Synthetic scouting sample</Chip>
          </div>
        </div>
        <Chip tone="ice">{foes.length} tracked opponents</Chip>
      </header>

      {us && (
        <Panel title="Our own tendencies (what other teams are scouting)" right={<Link className="text-[11px] text-ice" href={`/scouting/${us.team.id}`}>full dossier →</Link>}>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: "Record", value: `${Math.round(us.dossier.macro.winRate * 100)}% WR` },
              { label: "Avg game", value: `${us.dossier.macro.avgMinutes.toFixed(1)} min` },
              { label: "Aggro index", value: String(us.dossier.aggressionIndex) },
              { label: "Signature", value: us.dossier.comfort[0]?.championId ?? "—" },
            ].map((kpi) => (
              <div key={kpi.label} className="flex flex-col gap-1">
                <span className="eyebrow">{kpi.label}</span>
                <span className="tick text-sm font-bold text-white">{kpi.value}</span>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {foes.map(({ team, dossier, count }) => {
          const threat = dossier.comfort[0];
          const threatName = threat
            ? CHAMPION_BY_ID.get(threat.championId)?.name ?? threat.championId
            : null;

          return (
            <Link
              key={team.id}
              href={`/scouting/${team.id}`}
              className="scouting-card panel group block p-4"
              style={{ "--team-color": team.color } as TeamCardStyle}
            >
              <div className="flex items-start gap-3">
                <span className="mt-1 h-8 w-[3px] shrink-0 rounded-full" style={{ background: team.color }} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <h2 className="team-tag text-sm font-bold text-white">{team.tag}</h2>
                    <span className="text-[11px] text-mute">{team.name} · {team.region}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-500">{team.style}</p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block text-xs font-medium text-zinc-300 transition group-hover:text-white">
                    View dossier →
                  </span>
                  <span className="tick text-[10px] text-zinc-500">{count} games</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/[0.06] pt-3">
                <Labeled
                  label="Win rate"
                  value={Math.round(dossier.macro.winRate * 100)}
                  tone="#22c55e"
                  suffix={`${Math.round(dossier.macro.winRate * 100)}%`}
                />
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[10.5px] text-mute">Avg game</span>
                  <span className="tick text-sm font-semibold text-zinc-200">
                    {dossier.macro.avgMinutes.toFixed(1)}m avg
                  </span>
                </div>
                <Labeled label="Early aggression" value={dossier.aggressionIndex} tone="#e4e4e7" />
                <Labeled label="Scaling comfort" value={dossier.scaleIndex} tone="#e4e4e7" />
              </div>

              <div className="mt-4 border-t border-white/[0.06] pt-3">
                <div className="eyebrow mb-2">Ban priority</div>
                <div className="flex flex-wrap gap-1.5">
                  {dossier.banPriority.slice(0, 4).map((ban) => (
                    <span
                      key={ban.championId}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1a1a1f] px-2.5 py-1 text-[10.5px] text-zinc-300"
                    >
                      <i className="h-1.5 w-1.5 rounded-full bg-rose" />
                      {CHAMPION_BY_ID.get(ban.championId)?.name ?? ban.championId}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 border-t border-white/[0.06] pt-3">
                <div className="eyebrow mb-2">Top threat</div>
                <span className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-full bg-[#1a1a1f] px-2.5 py-1.5 text-[10.5px] text-zinc-300">
                  {threat && threatName ? (
                    <>
                      <span className="font-medium text-zinc-100">{threatName}</span>
                      <span aria-hidden>·</span>
                      <span>{threat.roles[0] ?? "—"}</span>
                      <span aria-hidden>·</span>
                      <span className="tick">{threat.games}/{count} picks</span>
                      <span aria-hidden>·</span>
                      <span className="tick">{Math.round(threat.winRate * 100)}% WR</span>
                    </>
                  ) : (
                    <span>No sampled picks</span>
                  )}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Labeled({ label, value, tone = "#22c55e", suffix }: { label: string; value: number; tone?: string; suffix?: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10.5px] text-mute">
        <span>{label}</span>
        <span className="tick">{suffix ?? Math.round(value)}</span>
      </div>
      <Meter value={value} tone={tone} />
    </div>
  );
}
