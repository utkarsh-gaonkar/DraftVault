import { notFound } from "next/navigation";
import { ChampTile, Chip, Panel } from "@/components/ui";
import { seedIfNeeded } from "@/db/seed";
import { seriesReview } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function DraftReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await seedIfNeeded();
  const { id } = await params;
  let review: Awaited<ReturnType<typeof seriesReview>> | null = null;
  try {
    review = await seriesReview(Number(id));
  } catch {
    notFound();
  }
  if (!review) notFound();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Post-series review</div>
          <h1 className="text-2xl font-bold">{review.series.label}</h1>
        </div>
        <Chip tone="violet">What the lock cost us</Chip>
      </div>

      {review.games.length === 0 ? (
        <Panel>
          <p className="text-sm text-mute">No completed game has a subsequent game to compare yet.</p>
        </Panel>
      ) : (
        review.games.map((game) => (
          <Panel
            key={game.gameNumber}
            title={`Game ${game.gameNumber} → entering Game ${game.gameNumber + 1}`}
            right={<Chip tone={game.result === "W" ? "mint" : "rose"}>{game.result ?? "No result"}</Chip>}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="eyebrow mb-2">Champions made unavailable</div>
                <div className="flex flex-wrap gap-1">
                  {game.newlyLocked.map((id) => (
                    <ChampTile key={id} id={id} size={34} strike title={`${id} became fearless-locked`} />
                  ))}
                  {game.newlyLocked.length === 0 && <span className="text-sm text-mute">No new lock.</span>}
                </div>
              </div>
              <div>
                <div className="eyebrow mb-2">Starter losing their last S/A option</div>
                {game.lostLastOptions.length ? (
                  <ul className="list-disc pl-4 text-sm text-rose">
                    {game.lostLastOptions.map((summoner) => <li key={summoner}>{summoner}</li>)}
                  </ul>
                ) : (
                  <p className="text-sm text-mute">No starter crossed from comfort to critical.</p>
                )}
              </div>
              <div>
                <div className="eyebrow mb-2">Engine recommendation for next board</div>
                <div className="flex flex-wrap gap-1">
                  {game.recommended.map((id) => <ChampTile key={id} id={id} size={34} title={id} />)}
                </div>
              </div>
            </div>
          </Panel>
        ))
      )}
    </main>
  );
}
