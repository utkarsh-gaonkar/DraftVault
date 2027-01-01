import Link from "next/link";
import { notFound } from "next/navigation";
import { CHAMPION_BY_ID } from "@/data/catalog";
import { ROLES } from "@/db/schema";
import { seedIfNeeded } from "@/db/seed";
import { Chip, ChampTile, GradeBadge, KV, Meter, Panel, RoleBadge } from "@/components/ui";
import { QuickSeriesButton } from "@/components/NewSeries";
import { dossierFor, gradeRank } from "@/lib/repo";
import { db } from "@/db";
import { matches } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function DossierPage({ params }: { params: Promise<{ teamId: string }> }) {
  await seedIfNeeded();
  const { teamId } = await params;
  const id = Number(teamId);
  const data = await dossierFor(id);
  if (!data.team) notFound();
  const { team, dossier, counters, poolByRole } = data;
  const recent = await db.select().from(matches).where(eq(matches.teamId, id)).orderBy(desc(matches.id)).limit(12);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-12 w-1.5 rounded-full" style={{ background: team.color }} />
          <div>
            <div className="eyebrow">
              {team.region} · {team.style}
            </div>
            <h1 className="text-[26px] font-bold tracking-tight">{team.name} dossier</h1>
            <div className="text-[12px] text-mute">
              {dossier.meta.games} sampled games · {team.notes}
            </div>
            <div className="mt-2"><Chip tone="amber">Synthetic scouting sample</Chip></div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <QuickSeriesButton teamId={team.id} teamName={team.name} />
          <Link href="/scouting" className="text-[12px] text-mute hover:text-white">← all teams</Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <Stat label="Win rate" value={`${Math.round(dossier.macro.winRate * 100)}%`} tone={dossier.macro.winRate > 0.5 ? "mint" : "rose"} />
        <Stat label="First blood" value={`${Math.round(dossier.macro.firstBlood * 100)}%`} />
        <Stat label="First tower" value={`${Math.round(dossier.macro.firstTower * 100)}%`} />
        <Stat label="Gold @15" value={`${dossier.macro.goldDiff15 >= 0 ? "+" : ""}${dossier.macro.goldDiff15.toFixed(0)}`} tone={dossier.macro.goldDiff15 > 0 ? "mint" : "rose"} />
        <Stat label="Avg game" value={`${dossier.macro.avgMinutes.toFixed(1)}m`} />
        <Stat label="Baron first" value={`${Math.round(dossier.macro.firstBaron * 100)}%`} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-7" title="Coaching signals">
          <ul className="flex flex-col gap-2">
            {dossier.callouts.map((c, i) => (
              <li key={i} className="rounded-lg border border-edge bg-panel2/50 p-2.5">
                <div className="flex items-center gap-2">
                  <Chip tone={c.severity === "critical" ? "rose" : c.severity === "high" ? "amber" : c.severity === "medium" ? "violet" : "ice"}>{c.severity}</Chip>
                  <b className="text-[13px]">{c.title}</b>
                </div>
                <p className="mt-1 text-[12px] text-mute">{c.detail}</p>
                <p className="mt-1 text-[12px] text-mint">→ {c.action}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="Playstyle axes">
          <div className="flex flex-col gap-2.5">
            <Axis label="Early aggression" value={dossier.aggressionIndex} tone="#71717a" hint="First blood / first tower / gold@15 / tempo of drafted comps" />
            <Axis label="Scaling comfort" value={dossier.scaleIndex} tone="#71717a" hint="Average late-game rating of drafted comps + win rate in 32+ minute games" />
            <Axis label="Objective conversion" value={Math.round(((dossier.macro.firstDragon + dossier.macro.firstBaron) / 2) * 100)} tone="#71717a" hint="First dragon & first Baron rate" />
            <Axis label="Teamfight commitment" value={Math.round(dossier.compProfile.teamfight)} tone="#71717a" hint="Average teamfight rating across sampled drafts" />
            <Axis label="Poke / siege" value={Math.round(dossier.compProfile.poke)} tone="#71717a" hint="Average poke rating across sampled drafts" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-4">
            <KV k="Blue side rate" v={`${Math.round(dossier.macro.blueRate * 100)}%`} />
            <KV k="Avg kills/game" v={dossier.macro.kills.toFixed(0)} />
            <KV k="Win when FB" v={`${Math.round(dossier.macro.winWhenFirstBlood * 100)}%`} />
            <KV k="Win when down 15" v={`${Math.round(dossier.macro.winWhenDown15 * 100)}%`} />
          </div>
        </Panel>

        <Panel className="xl:col-span-7" title="Draft tendencies — what they pick and ban">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="eyebrow mb-2">Comfort champions</div>
              {dossier.comfort.slice(0, 8).map((c) => (
                <div key={c.championId} className="flex items-center gap-2 border-b border-edge/50 py-1.5 text-[12px] last:border-0">
                  <ChampTile id={c.championId} size={28} />
                  <b>{CHAMPION_BY_ID.get(c.championId)?.name ?? c.championId}</b>
                  {c.roles.map((r) => <RoleBadge key={r} role={r} />)}
                  <span className="ml-auto text-mute">{c.games}g</span>
                  <span className={`tick font-bold ${c.winRate >= 0.55 ? "text-mint" : "text-amber"}`}>{Math.round(c.winRate * 100)}%</span>
                </div>
              ))}
              {!dossier.comfort.length && <p className="text-[12px] text-mute">No repeated picks in the sample.</p>}
            </div>
            <div>
              <div className="eyebrow mb-2">Priority bans</div>
              {dossier.banPriority.slice(0, 8).map((b) => (
                <div key={b.championId} className="mb-1.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span>{CHAMPION_BY_ID.get(b.championId)?.name ?? b.championId}</span>
                    <span className="tick text-mute">{Math.round(b.rate * 100)}% of games</span>
                  </div>
                  <Meter value={b.rate * 100} tone="#ef4444" />
                </div>
              ))}
              <div className="eyebrow mb-1 mt-3">First-pick tendency</div>
              <div className="flex flex-wrap gap-1">
                {dossier.firstPickTendency.map(([champId, n]) => (
                  <span key={champId} className="rounded-full border border-edge2 bg-panel2 px-2 py-0.5 text-[11px] text-zinc-300">
                    {CHAMPION_BY_ID.get(champId)?.name ?? champId} ×{n}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="eyebrow mb-2">Pool depth by role — the fearless attack surface</div>
            <div className="grid grid-cols-5 gap-2">
              {dossier.roleDepth.map((r) => (
                <div key={r.role} className="rounded-lg border border-edge bg-panel2/50 p-2 text-center">
                  <RoleBadge role={r.role} />
                  <div className={`tick mt-1 text-xl font-bold ${r.distinct <= 4 ? "text-rose" : r.distinct <= 6 ? "text-amber" : "text-mint"}`}>{r.distinct}</div>
                  <div className="text-[10px] text-mute">unique</div>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-5" title="Counter suggestions vs their comfort">
          <div className="flex flex-col gap-3">
            {counters.slice(0, 5).map((c) => (
              <div key={c.championId} className="rounded-lg border border-edge bg-panel2/40 p-2">
                <div className="flex items-center gap-2">
                  <ChampTile id={c.championId} size={30} />
                  <b className="text-[12.5px]">{CHAMPION_BY_ID.get(c.championId)?.name ?? c.championId}</b>
                  <span className="ml-auto text-[11px] text-mute">
                    {c.games}g · {Math.round(c.winRate * 100)}% WR
                  </span>
                </div>
                <div className="mt-1.5 flex flex-col gap-1">
                  {c.counters.map((x: any) => (
                    <div key={x.championId} className="flex items-center gap-2 text-[11.5px]">
                      <ChampTile id={x.championId} size={24} />
                      <b>{x.name ?? CHAMPION_BY_ID.get(x.championId)?.name}</b>
                      <span className="text-mute">{x.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="xl:col-span-7" title="Roster champion pools (coach-graded)">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {poolByRole.map(({ role, rows }) => (
              <div key={role}>
                <div className="mb-1 flex items-center gap-2">
                  <RoleBadge role={role} />
                  <span className="text-[11.5px] text-mute">{rows[0]?.summoner ?? role}</span>
                  <span className="ml-auto text-[11px] text-mute">{rows.length} champions</span>
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(46px,1fr))] gap-1.5">
                  {[...rows]
                    .sort((a, b) => gradeRank(a.grade) - gradeRank(b.grade))
                    .map((r) => (
                      <ChampTile
                        key={r.championId + r.summoner}
                        id={r.championId}
                        size={46}
                        badge={<GradeBadge grade={r.grade} />}
                        title={`${CHAMPION_BY_ID.get(r.championId)?.name} · grade ${r.grade} · ${r.wins}-${r.games - r.wins}`}
                      />
                    ))}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="xl:col-span-5" title="Sampled games">
          <table className="w-full text-[11.5px]">
            <thead>
              <tr className="text-left text-mute">
                <th className="pb-1 font-medium">vs</th>
                <th className="pb-1 font-medium">Res</th>
                <th className="pb-1 font-medium">G</th>
                <th className="pb-1 font-medium">Min</th>
                <th className="pb-1 font-medium">GD@15</th>
                <th className="pb-1 font-medium">Their board</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((m) => (
                <tr key={m.id} className="border-t border-edge/60">
                  <td className="py-1">{m.opponentName}</td>
                  <td className={`py-1 font-bold ${m.resultWin ? "text-mint" : "text-rose"}`}>{m.resultWin ? "W" : "L"}</td>
                  <td className="py-1 tick">{m.gameNumber}</td>
                  <td className="py-1 tick">{m.minutes.toFixed(1)}</td>
                  <td className={`py-1 tick ${m.goldDiff15 > 0 ? "text-mint" : "text-rose"}`}>{m.goldDiff15.toFixed(0)}</td>
                  <td className="py-1 text-mute">{m.ourPicks.map((p) => CHAMPION_BY_ID.get(p.championId)?.name ?? p.championId).join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "ice" }: { label: string; value: string; tone?: any }) {
  return (
    <div className="panel px-3 py-2.5">
      <div className="eyebrow">{label}</div>
      <div className={`tick mt-0.5 text-[20px] font-bold ${tone === "mint" ? "text-mint" : tone === "rose" ? "text-rose" : "text-white"}`}>{value}</div>
    </div>
  );
}

function Axis({ label, value, tone, hint }: { label: string; value: number; tone: string; hint: string }) {
  return (
    <div title={hint}>
      <div className="mb-1 flex items-baseline justify-between text-[12px]">
        <span>{label}</span>
        <span className="tick font-bold">{value}</span>
      </div>
      <Meter value={value} tone={tone} />
      <div className="mt-0.5 text-[10px] text-mute">{hint}</div>
    </div>
  );
}
