import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export type Role = "TOP" | "JGL" | "MID" | "BOT" | "SUP";
export const ROLES: Role[] = ["TOP", "JGL", "MID", "BOT", "SUP"];
export type DamageType = "AD" | "AP" | "Mixed" | "True";
export type Grade = "S" | "A" | "B" | "C";

/** Reference catalogue of champions with an *original* tactical taxonomy
 *  (scale / engage / poke / teamfight / tempo / escape / utility) authored for
 *  this project. Names come from Riot's public Data Dragon reference data. */
export const champions = pgTable("champions", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  title: text("title").notNull(),
  roles: jsonb("roles").$type<Role[]>().notNull(),
  flex: jsonb("flex").$type<Role[]>().notNull().default([]),
  resource: text("resource").notNull().default("Mana"),
  damageType: text("damageType").$type<DamageType>().notNull().default("AD"),
  scale: integer("scale").notNull().default(50),
  engage: integer("engage").notNull().default(50),
  poke: integer("poke").notNull().default(50),
  teamfight: integer("teamfight").notNull().default(50),
  tempo: integer("tempo").notNull().default(50),
  escape: integer("escape").notNull().default(50),
  utility: integer("utility").notNull().default(50),
  mechanicLoad: integer("mechanicLoad").notNull().default(2),
  metaTier: text("metaTier").notNull().default("B"),
  winCon: text("winCon").notNull().default("Mid-game"),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tag: text("tag").notNull(),
  region: text("region").notNull().default("NA"),
  color: text("color").notNull().default("#4cc2ff"),
  isUs: boolean("isUs").notNull().default(false),
  style: text("style").notNull().default("Balanced"),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("createdAt").defaultNow(),
});

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  teamId: integer("teamId").notNull(),
  summoner: text("summoner").notNull(),
  role: text("role").$type<Role>().notNull(),
  formIndex: real("formIndex").notNull().default(50),
  starter: boolean("starter").notNull().default(true),
});

/** Per-player champion pool. `grade` is a coach-assigned proficiency tier. */
export const playerPools = pgTable("player_pools", {
  id: serial("id").primaryKey(),
  playerId: integer("playerId").notNull(),
  championId: text("championId").notNull(),
  grade: text("grade").$type<Grade>().notNull().default("B"),
  games: integer("games").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  lastPlayedDays: integer("lastPlayedDays").notNull().default(30),
  flex: jsonb("flex").$type<Role[]>().notNull().default([]),
});

/** Scouting fixture: one completed game from the perspective of `teamId`. */
export const matches = pgTable("matches", {
  id: serial("id").primaryKey(),
  teamId: integer("teamId").notNull(),
  gameUid: text("gameUid"),
  source: text("source").notNull().default("synthetic"),
  payloadHash: text("payloadHash"),
  opponentName: text("opponentName").notNull(),
  event: text("event").notNull().default("Scrim Block"),
  patch: text("patch").notNull().default("26.03"),
  gameNumber: integer("gameNumber").notNull().default(1),
  fearless: boolean("fearless").notNull().default(true),
  resultWin: boolean("resultWin").notNull().default(false),
  blueSide: boolean("blueSide").notNull().default(true),
  minutes: real("minutes").notNull().default(30),
  firstBlood: boolean("firstBlood").notNull().default(false),
  firstTower: boolean("firstTower").notNull().default(false),
  firstHerald: boolean("firstHerald").notNull().default(false),
  firstDragon: boolean("firstDragon").notNull().default(false),
  firstBaron: boolean("firstBaron").notNull().default(false),
  dragonsFor: integer("dragonsFor").notNull().default(2),
  dragonsAgainst: integer("dragonsAgainst").notNull().default(2),
  baronsFor: integer("baronsFor").notNull().default(0),
  grubsFor: integer("grubsFor").notNull().default(2),
  goldDiff15: real("goldDiff15").notNull().default(0),
  killsFor: integer("killsFor").notNull().default(28),
  killsAgainst: integer("killsAgainst").notNull().default(26),
  ourPicks: jsonb("ourPicks").$type<{ championId: string; role: Role; player: string }[]>().notNull(),
  ourBans: jsonb("ourBans").$type<string[]>().notNull(),
  theirPicks: jsonb("theirPicks").$type<{ championId: string; role: Role }[]>().notNull(),
  theirBans: jsonb("theirBans").$type<string[]>().notNull(),
  playedAt: timestamp("playedAt").defaultNow(),
});

/** A best-of series being prepared / run with fearless draft state tracked. */
export const series = pgTable("series", {
  id: serial("id").primaryKey(),
  ourTeamId: integer("ourTeamId").notNull(),
  opponentTeamId: integer("opponentTeamId").notNull(),
  label: text("label").notNull().default("Series"),
  format: text("format").notNull().default("bo3"),
  fearless: boolean("fearless").notNull().default(true),
  bansGame1: integer("bansGame1").notNull().default(6),
  bansFearless: integer("bansFearless").notNull().default(4),
  g1OurSide: text("g1OurSide").$type<"us" | "them">().notNull().default("us"),
  swapJson: jsonb("swapJson").$type<Record<string, boolean>>().notNull().default({}),
  currentGame: integer("currentGame").notNull().default(1),
  status: text("status").notNull().default("active"),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("createdAt").defaultNow(),
});

/** Immutable audit log of every ban/pick, which is what makes fearless state derivable. */
export const draftEvents = pgTable("draft_events", {
  id: serial("id").primaryKey(),
  seriesId: integer("seriesId").notNull(),
  gameUid: text("gameUid"),
  gameNumber: integer("gameNumber").notNull(),
  phase: text("phase").$type<"ban" | "pick">().notNull(),
  side: text("side").$type<"us" | "them">().notNull(),
  slot: integer("slot").notNull().default(0),
  championId: text("championId").notNull(),
  role: text("role").$type<Role | null>().default(null),
  auto: boolean("auto").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

/** Modular per-game draft plan: the "organizer" half of the blueprint. */
export const draftPlans = pgTable("draft_plans", {
  id: serial("id").primaryKey(),
  seriesId: integer("seriesId").notNull(),
  gameNumber: integer("gameNumber").notNull(),
  title: text("title").notNull().default("Plan A"),
  winCondition: text("winCondition").notNull().default(""),
  priorityBans: jsonb("priorityBans").$type<string[]>().notNull().default([]),
  protectedPicks: jsonb("protectedPicks").$type<string[]>().notNull().default([]),
  flexPicks: jsonb("flexPicks").$type<string[]>().notNull().default([]),
  branchIfLostFirst: text("branchIfLostFirst").notNull().default(""),
  risk: text("risk").notNull().default(""),
  confidence: integer("confidence").notNull().default(60),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
