import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { matches, teams } from "@/db/schema";
import { seedIfNeeded } from "@/db/seed";
import { Chip, KV, Meter, Panel } from "@/components/ui";
import { buildDossier } from "@/lib/insights";
import { loadMatches } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function ScoutingIndex() {
  await seedIfNeeded();
  const all = await db.select().from(teams).orderBy(desc(teams.isUs), eq(teams.region, "NA"));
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
          <h1 className="text-[24px] font-bold tracking-tight">Opponent dossiers, generated from game state</h1>
          <p className="max-w-3xl text-[13px] text-mute">
            Every number below is aggregated from stored games; every sentence is produced by the rules engine in{" "}
            <code className="text-ice">src/lib/insights.ts</code>. Swap the synthetic fixtures for a GRID import and the
            same dossier rebuilds — no code changes.
          </p>
        </div>
        <Chip tone="ice">{foes.length} tracked opponents</Chip>
      </header>

      {us && (
        <Panel title="Our own tendencies (what other teams are scouting)" right={<Link className="text-[11px] text-ice" href={`/scouting/${us.team.id}`}>full dossier →</Link>}>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <KV k="Record" v={`${Math.round(us.dossier.macro.winRate * 100)}% WR`} />
            <KV k="Avg game" v={`${us.dossier.macro.avgMinutes.toFixed(1)} min`} />
            <KV k="Aggro index" v={us.dossier.aggressionIndex} />
            <KV k="Signature" v={us.dossier.comfort[0]?.championId ?? "—"} />
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {foes.map(({ team, dossier, count }) => (
          <Panel key={team.id} title={`${team.name} · ${team.region}`} pad>
            <div className="flex items-center gap-2">
              <span className="h-8 w-1.5 rounded-full" style={{ background: team.color }} />
              <div>
                <div className="text-[13px] font-bold">{team.tag}</div>
                <div className="text-[11px] text-mute">{team.style}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-1.5 text-[11.5px]">
              <Labeled label="Win rate" value={Math.round(dossier.macro.winRate * 100)} suffix={`${Math.round(dossier.macro.winRate * 100)}%`} />
              <Labeled label="Early aggression" value={dossier.aggressionIndex} tone="#f5c451" />
              <Labeled label="Scaling comfort" value={dossier.scaleIndex} tone="#9d7bff" />
              <Labeled label="Game length (min)" value={Math.min(100, (dossier.macro.avgMinutes / 45) * 100)} tone="#4cc2ff" suffix={dossier.macro.avgMinutes.toFixed(1)} />
            </div>
            <div className="mt-3 text-[11.5px]">
              <div className="eyebrow mb-1">Ban priority</div>
              <div className="flex flex-wrap gap-1">
                {dossier.banPriority.slice(0, 4).map((b) => (
                  <span key={b.championId} className="rounded-full border border-rose/40 bg-rose/10 px-2 py-0.5 text-[10.5px] text-rose">
                    {b.championId}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-3 text-[11.5px]">
              <div className="eyebrow mb-1">Top threat</div>
              <p className="text-mute">
                {dossier.callouts[0]?.detail ?? "No sampled games yet."}
              </p>
            </div>
            <Link
              href={`/scouting/${team.id}`}
              className="mt-3 block rounded-md bg-ice/15 py-1.5 text-center text-[12px] font-bold text-ice ring-1 ring-ice/40 hover:bg-ice/25"
            >
              Open dossier ({count} games)
            </Link>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function Labeled({ label, value, tone = "#79f2c4", suffix }: { label: string; value: number; tone?: string; suffix?: string }) {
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
