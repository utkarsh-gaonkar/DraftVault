import Link from "next/link";
import { CHAMPIONS } from "@/data/catalog";
import { db } from "@/db";
import { matches, players, teams } from "@/db/schema";
import { seedIfNeeded } from "@/db/seed";
import { Chip, KV, Panel } from "@/components/ui";
import { NewSeriesForm } from "@/components/NewSeries";
import { listSeries } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function Home() {
  await seedIfNeeded();
  const [rows, allTeams, ms, roster] = await Promise.all([
    listSeries(),
    db.select().from(teams),
    db.select({ id: matches.id }).from(matches),
    db.select({ id: players.id }).from(players),
  ]);
  const ourTeam = allTeams.find((t) => t.isUs) ?? allTeams[0];
  const active = rows.filter((r) => r.status !== "archived");

  return (
    <div className="flex flex-col gap-4">
      <section className="panel relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-ice/10 blur-3xl" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="eyebrow mb-1.5">Cloud9 × JetBrains · Sky&apos;s The Limit 2026 · Category 2 (LoL)</div>
            <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-tight">
              The fearless-series board your assistants are currently keeping in a spreadsheet.
            </h1>
            <p className="mt-2 text-[13.5px] text-mute">
              DraftVault tracks every consumed champion across a BO3/BO5, tells you <b className="text-white">before</b> the
              lock which players are about to run out of pool, scores the board you are drafting in real time, and exports
              the scouting sheet the booth actually prints.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {active.map((s) => (
                <Link key={s.id} href={`/draft/${s.id}`} className="rounded-md bg-ice px-3.5 py-1.5 text-[13px] font-bold text-void hover:brightness-110">
                  Open live board · {s.oppTeam?.tag} {s.state.seriesScore.us}–{s.state.seriesScore.them}
                </Link>
              ))}
              <Link href="/scouting" className="rounded-md border border-edge px-3.5 py-1.5 text-[13px] font-semibold text-mute hover:text-white">
                Opponent dossiers
              </Link>
              <Link href="/docs" className="rounded-md border border-edge px-3.5 py-1.5 text-[13px] font-semibold text-mute hover:text-white">
                Build plan & checklist
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <Metric n={CHAMPIONS.length} label="champions profiled" />
            <Metric n={ms.length} label="scouted games" />
            <Metric n={roster.length} label="players tracked" />
            <Metric n={active.length} label="series boards" />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-5" title="Series boards" right={<span className="text-[11px] text-mute">{rows.length} total</span>}>
          <div className="flex flex-col gap-2">
            {rows.map((s) => {
              const locks = s.state.lockedUs.length + s.state.lockedThem.length;
              const g = s.state.games.find((x) => x.gameNumber === s.state.activeGame);
              return (
                <Link
                  key={s.id}
                  href={`/draft/${s.id}`}
                  className="rounded-lg border border-edge bg-panel2/50 p-3 transition hover:border-ice/60"
                >
                  <div className="flex items-center gap-2">
                    <b className="text-[13.5px]">{s.label}</b>
                    <Chip tone="ice">{s.format.toUpperCase()}</Chip>
                    {s.fearless && <Chip tone="violet">fearless</Chip>}
                    <span className="ml-auto tick text-[13px] font-bold">
                      {s.state.seriesScore.us}–{s.state.seriesScore.them}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11.5px] text-mute">
                    <span>
                      {ourTeam?.tag} vs {s.oppTeam?.name}
                    </span>
                    <span>·</span>
                    <span>
                      game {s.state.activeGame} · {g?.complete ? "draft complete" : `${(g?.bans.us.length ?? 0) + (g?.bans.them.length ?? 0) + (g?.picks.us.length ?? 0) + (g?.picks.them.length ?? 0)} turns logged`}
                    </span>
                    <span>·</span>
                    <span className={locks > 12 ? "text-rose" : "text-amber"}>{locks} champions consumed</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </Panel>

        <Panel className="xl:col-span-4" title="New prep board">
          <NewSeriesForm teams={allTeams.map((t) => ({ ...t, style: t.style }))} ourTag={ourTeam?.tag ?? "C9"} />
        </Panel>

        <div className="flex flex-col gap-4 xl:col-span-3">
          <Panel title="Data layer">
            <KV k="champions" v={CHAMPIONS.length} />
            <KV k="teams / rosters" v={`${allTeams.length} · ${roster.length} players`} />
            <KV k="scouted games" v={ms.length} />
            <KV k="store" v="PostgreSQL + Drizzle" tone="text-mint" />
            <p className="mt-2 text-[11px] text-mute">
              Synthetic fixtures by default, deterministic seed. <code className="text-ice">POST /api/system/seed {"{ force: true }"}</code> rebuilds.
            </p>
          </Panel>
          <Panel title="API surface">
            <ul className="flex flex-col gap-1 text-[11.5px] text-mute">
              {[
                "GET/POST /api/series",
                "GET/PATCH/DELETE /api/series/:id",
                "POST /api/series/:id/actions",
                "POST /api/series/:id/plans",
                "POST /api/series/:id/simulate",
                "GET /api/scouting/:teamId",
                "GET /api/export/:seriesId?format=csv",
                "POST /api/system/seed",
                "GET /api/health",
              ].map((e) => (
                <li key={e} className="font-mono text-[10.5px]">
                  {e}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Feature
          n="01"
          title="Fearless state is derived, never typed"
          body="Bans and picks are an append-only event log. The engine recomputes locks, turn order and legality from it — a mis-entered ban cannot corrupt the series."
        />
        <Feature
          n="02"
          title="Pool-collapse alerts"
          body="Every candidate action is scored against coach-graded player pools. When a fearless lock leaves a starter with zero S/A champions, the board flags it on turn, not on Tuesday."
        />
        <Feature
          n="03"
          title="Transparent draft model"
          body="Win-probability is a linear model over engage/escape, scaling-vs-game-length, damage balance, comfort and sequence. Every term is shown as a driver so staff can argue with it."
        />
        <Feature
          n="04"
          title="Scouting sheet out, not screenshots"
          body="Export JSON/CSV or print the series sheet. Same shape the analyst team already emails each other at 2am."
        />
      </section>
    </div>
  );
}

function Metric({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-lg border border-edge bg-panel2/60 px-4 py-3">
      <div className="tick text-2xl font-extrabold text-ice">{n}</div>
      <div className="eyebrow">{label}</div>
    </div>
  );
}

function Feature({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="panel p-4">
      <div className="text-[11px] font-bold tracking-widest text-mute">{n}</div>
      <h3 className="mt-1 text-[14px] font-bold">{title}</h3>
      <p className="mt-1 text-[12px] text-mute">{body}</p>
    </div>
  );
}
