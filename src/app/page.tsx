import Link from "next/link";
import { CHAMPIONS } from "@/data/catalog";
import { db } from "@/db";
import { matches, teams } from "@/db/schema";
import { seedIfNeeded } from "@/db/seed";
import { Chip, Panel } from "@/components/ui";
import { NewSeriesForm } from "@/components/NewSeries";
import { listSeries } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function Home() {
  await seedIfNeeded();
  const [rows, teamRows, matchRows] = await Promise.all([
    listSeries(),
    db.select().from(teams),
    db.select({ id: matches.id }).from(matches),
  ]);
  const allTeams = [
    ...new Map(teamRows.sort((a, b) => a.id - b.id).map((team) => [team.tag, team])).values(),
  ];
  const ourTeam = allTeams.find((team) => team.isUs) ?? allTeams[0];
  const active = rows.filter((row) => row.status !== "archived");
  const groupedBoards = new Map<string, (typeof active)[number]>();

  for (const board of active) {
    const key = JSON.stringify([
      board.label,
      board.ourTeam?.tag,
      board.oppTeam?.tag,
      board.format,
      board.status,
      board.state.activeGame,
      board.state.seriesScore.us,
      board.state.seriesScore.them,
      board.turnCount,
    ]);
    if (!groupedBoards.has(key)) groupedBoards.set(key, board);
  }

  const boards = [...groupedBoards.values()];
  const featured = boards.find((board) => board.status === "active") ?? boards[0];

  return (
    <div className="flex flex-col gap-4">
      <section className="home-hero panel relative overflow-hidden p-5 sm:p-6">
        <div className="home-hero-glow pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full" />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-3xl">
            <div className="eyebrow mb-3">Fearless series operations · League of Legends</div>
            <h1 className="max-w-2xl text-4xl leading-[1.04] font-bold tracking-tight sm:text-5xl">
              Draft the series.
              <span className="block text-ice">Keep every pick.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-mute sm:text-base">
              A live draft room that tracks fearless locks across games, surfaces player-pool risk, and turns scouting
              into a plan your staff can use.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {featured ? (
                <Link
                  href={`/draft/${featured.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-ice px-4 py-2.5 text-sm font-bold text-void transition hover:brightness-110"
                >
                  Resume live board <span aria-hidden>→</span>
                </Link>
              ) : (
                <a href="#new-series" className="rounded-lg bg-ice px-4 py-2.5 text-sm font-bold text-void">
                  Create a series <span aria-hidden>→</span>
                </a>
              )}
              <Link
                href="/scouting"
                className="inline-flex items-center rounded-lg border border-edge2 bg-void/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-ice/50"
              >
                Explore scouting
              </Link>
            </div>
          </div>

          <div className="flex gap-6 border-t border-edge pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
            <HeroStat value={CHAMPIONS.length} label="champions" />
            <HeroStat value={matchRows.length} label="synthetic games" />
            <HeroStat value={allTeams.length} label="teams" />
          </div>
        </div>
        <div className="relative mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-edge pt-4 text-xs text-mute">
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            Rules validated on every action
          </span>
          <span>Series-wide pick locks</span>
          <span>Scouting fixtures are synthetic</span>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.8fr)]">
        <Panel
          title="Series boards"
          right={<span className="text-xs text-mute">{boards.length} in progress or planning</span>}
        >
          {boards.length ? (
            <div className="flex flex-col gap-2">
              {boards.map((board) => {
                const game = board.state.games.find((item) => item.gameNumber === board.state.activeGame);
                const turns = board.turnCount;
                const turnLabel = game?.complete ? "Draft complete" : `${turns} turns logged`;

                return (
                  <Link
                    key={board.id}
                    href={`/draft/${board.id}`}
                    className="group rounded-xl border border-edge bg-void/35 p-4 transition hover:border-ice/50 hover:bg-panel2/70"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white group-hover:text-ice">
                        {board.label}
                      </span>
                      <Chip tone={board.status === "active" ? "mint" : "neutral"}>
                        {board.status === "active" ? "In progress" : "Planning"}
                      </Chip>
                      <Chip tone="ice">{board.format.toUpperCase()}</Chip>
                      {board.fearless && <Chip tone="violet">Fearless</Chip>}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
                      <span>{board.ourTeam?.tag ?? ourTeam?.tag} vs {board.oppTeam?.name ?? "Opponent"}</span>
                      <span aria-hidden>·</span>
                      <span>Game {board.state.activeGame}</span>
                      <span aria-hidden>·</span>
                      <span>{turnLabel}</span>
                      <span className="ml-auto tick text-sm font-bold text-white">
                        {board.state.seriesScore.us}–{board.state.seriesScore.them}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-edge2 p-6 text-center">
              <p className="text-sm font-semibold">No series boards yet</p>
              <p className="mt-1 text-xs text-mute">Start a prep board to set the format, opponent, and fearless rules.</p>
            </div>
          )}
        </Panel>

        <Panel
          className="scroll-mt-24"
          title="Start a prep board"
          right={<span className="text-xs text-mute">BO3 / BO5</span>}
        >
          <div id="new-series">
            <p className="mb-4 text-xs leading-5 text-mute">
              Choose an opponent and series format. DraftVault builds the board and applies your rules as you go.
            </p>
            <NewSeriesForm teams={allTeams} ourTag={ourTeam?.tag ?? "C9"} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function HeroStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-[72px]">
      <div className="tick text-2xl font-bold text-white">{value}</div>
      <div className="mt-0.5 text-[11px] text-mute">{label}</div>
    </div>
  );
}
