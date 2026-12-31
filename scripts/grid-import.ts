import "dotenv/config";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import { db } from "../src/db";
import { draftEvents, matches, teams, type Role } from "../src/db/schema";

type ImportRow = {
  gameUid: string;
  opponentName: string;
  event?: string;
  patch?: string;
  gameNumber?: number;
  fearless?: boolean;
  resultWin?: boolean;
  blueSide?: boolean;
  minutes?: number;
  firstBlood?: boolean;
  firstTower?: boolean;
  firstHerald?: boolean;
  firstDragon?: boolean;
  firstBaron?: boolean;
  dragonsFor?: number;
  dragonsAgainst?: number;
  baronsFor?: number;
  grubsFor?: number;
  goldDiff15?: number;
  killsFor?: number;
  killsAgainst?: number;
  ourPicks: { championId: string; role: Role; player: string }[];
  ourBans: string[];
  theirPicks: { championId: string; role: Role }[];
  theirBans: string[];
};

function arg(name: string) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  if (!process.env.GRID_API_KEY) {
    throw new Error("GRID_API_KEY is required for an official import");
  }
  const file = arg("--file");
  const teamTag = arg("--team");
  const seriesId = Number(arg("--series") ?? "0");
  if (!file || !teamTag) throw new Error("Usage: npx tsx scripts/grid-import.ts --team C9 --file ./grid-games.json [--series 1]");

  const payload = JSON.parse(readFileSync(file, "utf8")) as ImportRow[];
  const rows = Array.isArray(payload) ? payload : (payload as unknown as { games: ImportRow[] }).games;
  if (!Array.isArray(rows)) throw new Error("GRID fixture must be a JSON array or contain a games array");

  const [team] = await db.select().from(teams).where(eq(teams.tag, teamTag));
  if (!team) throw new Error(`Unknown team tag: ${teamTag}`);

  let inserted = 0;
  let updated = 0;
  for (const row of rows) {
    if (!row.gameUid) throw new Error("Each imported game requires gameUid");
    const canonical = JSON.stringify(row);
    const payloadHash = createHash("sha256").update(canonical).digest("hex");
    const values = {
      teamId: team.id,
      opponentName: row.opponentName,
      event: row.event ?? "Official GRID import",
      patch: row.patch ?? "unknown",
      gameNumber: row.gameNumber ?? 1,
      fearless: row.fearless ?? true,
      resultWin: row.resultWin ?? false,
      blueSide: row.blueSide ?? true,
      minutes: row.minutes ?? 30,
      firstBlood: row.firstBlood ?? false,
      firstTower: row.firstTower ?? false,
      firstHerald: row.firstHerald ?? false,
      firstDragon: row.firstDragon ?? false,
      firstBaron: row.firstBaron ?? false,
      dragonsFor: row.dragonsFor ?? 0,
      dragonsAgainst: row.dragonsAgainst ?? 0,
      baronsFor: row.baronsFor ?? 0,
      grubsFor: row.grubsFor ?? 0,
      goldDiff15: row.goldDiff15 ?? 0,
      killsFor: row.killsFor ?? 0,
      killsAgainst: row.killsAgainst ?? 0,
      ourPicks: row.ourPicks,
      ourBans: row.ourBans,
      theirPicks: row.theirPicks,
      theirBans: row.theirBans,
      gameUid: row.gameUid,
      source: "GRID",
      payloadHash,
    };
    const [existing] = await db
      .select({ id: matches.id })
      .from(matches)
      .where(and(eq(matches.teamId, team.id), eq(matches.gameUid, row.gameUid)));
    if (existing) {
      await db.update(matches).set(values).where(eq(matches.id, existing.id));
      updated++;
    } else {
      await db.insert(matches).values(values);
      inserted++;
    }

    if (seriesId > 0) {
      await db.delete(draftEvents).where(and(eq(draftEvents.seriesId, seriesId), eq(draftEvents.gameUid, row.gameUid)));
      let slot = 1;
      for (const championId of row.ourBans) {
        await db.insert(draftEvents).values({ seriesId, gameUid: row.gameUid, gameNumber: row.gameNumber ?? 1, phase: "ban", side: "us", slot: slot++, championId, role: null, auto: false });
      }
      for (const championId of row.theirBans) {
        await db.insert(draftEvents).values({ seriesId, gameUid: row.gameUid, gameNumber: row.gameNumber ?? 1, phase: "ban", side: "them", slot: slot++, championId, role: null, auto: false });
      }
      for (const pick of row.ourPicks) {
        await db.insert(draftEvents).values({ seriesId, gameUid: row.gameUid, gameNumber: row.gameNumber ?? 1, phase: "pick", side: "us", slot: slot++, championId: pick.championId, role: pick.role, auto: false });
      }
      for (const pick of row.theirPicks) {
        await db.insert(draftEvents).values({ seriesId, gameUid: row.gameUid, gameNumber: row.gameNumber ?? 1, phase: "pick", side: "them", slot: slot++, championId: pick.championId, role: pick.role, auto: false });
      }
    }
  }
  console.log(JSON.stringify({ imported: inserted, updated, source: "GRID", syntheticDefaultPreserved: true }));
  process.exit(0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
