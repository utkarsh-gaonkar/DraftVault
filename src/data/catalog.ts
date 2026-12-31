import type { DamageType, Grade, Role } from "@/db/schema";

/** ------------------------------------------------------------------
 * Champion reference catalogue.
 * Names/titles are public game reference data (Riot Data Dragon naming).
 * Every tactical number (scale, engage, poke, teamfight, tempo, escape,
 * utility) is an ORIGINAL rating authored for DraftVault — not scraped
 * from Riot or GRID content.
 *  ------------------------------------------------------------------ */

type Row = [
  id: string,
  name: string,
  title: string,
  roles: string,
  flex: string,
  resource: string,
  damage: DamageType,
  scale: number,
  engage: number,
  poke: number,
  teamfight: number,
  tempo: number,
  escape: number,
  utility: number,
  mechanic: number,
  tier: string,
  winCon: string,
];

const ROWS: Row[] = [
  ["Aatrox", "Aatrox", "the Darkin Blade", "TOP", "", "Fury", "AD", 68, 55, 20, 82, 48, 38, 55, 2, "A", "Teamfight"],
  ["Renekton", "Renekton", "the Butcher of the Sands", "TOP", "MID", "Fury", "AD", 34, 62, 30, 62, 72, 30, 48, 2, "A", "Early"],
  ["Ornn", "Ornn", "The Fire Below the Mountain", "TOP", "", "Mana", "AP", 78, 74, 40, 86, 32, 8, 70, 2, "S", "Teamfight"],
  ["Gnar", "Gnar", "the Missing Link", "TOP", "", "Rage", "Mixed", 72, 80, 35, 84, 50, 44, 74, 3, "S", "Teamfight"],
  ["Sett", "Sett", "the Boss", "TOP", "", "Health", "AD", 60, 70, 22, 78, 55, 18, 58, 1, "B", "Mid-game"],
  ["Mordekaiser", "Mordekaiser", "the Revenant Metallist", "TOP", "MID", "Mana", "AP", 82, 40, 30, 66, 46, 20, 50, 1, "A", "Split"],
  ["Fiora", "Fiora", "the Grand Duelist", "TOP", "", "Mana", "AD", 74, 26, 28, 40, 58, 76, 18, 3, "B", "Split"],
  ["Camille", "Camille", "the Steel Shadow", "TOP", "JGL", "Mana", "True", 70, 78, 24, 58, 56, 52, 60, 3, "A", "Pick"],
  ["Malphite", "Malphite", "Shard of the Monolith", "TOP", "SUP", "Mana", "AP", 70, 84, 34, 90, 30, 12, 72, 1, "A", "Teamfight"],
  ["Shen", "Shen", "the Eye of Twilight", "TOP", "SUP", "Energy", "Mixed", 62, 76, 30, 82, 44, 26, 66, 2, "A", "Roam"],
  ["Gragas", "Gragas", "the Rabble Rouser", "TOP", "JGL", "Mana", "AP", 64, 82, 40, 80, 52, 34, 64, 2, "B", "Teamfight"],
  ["K'Sante", "K'Sante", "the Proud", "TOP", "", "Mana", "AD", 66, 72, 26, 80, 48, 30, 62, 3, "B", "Teamfight"],
  ["Rumble", "Rumble", "the Mechanized Menace", "TOP", "", "Heat", "AP", 68, 34, 78, 74, 50, 16, 56, 2, "A", "Teamfight"],
  ["Darius", "Darius", "the Hand of Noxus", "TOP", "", "Mana", "AD", 58, 44, 20, 62, 66, 10, 44, 1, "B", "Snowball"],
  ["Maokai", "Maokai", "the Twisted Treant", "TOP", "JGL", "Mana", "AP", 66, 80, 26, 84, 40, 14, 78, 1, "A", "Teamfight"],
  ["Jayce", "Jayce", "the Defender of Tomorrow", "MID", "TOP", "Mana", "AD", 30, 30, 88, 52, 78, 34, 40, 3, "A", "Early"],
  ["Irelia", "Irelia", "the Blade Dancer", "TOP", "MID", "Mana", "AD", 72, 58, 24, 76, 52, 66, 44, 3, "B", "Teamfight"],

  ["Viego", "Viego", "The Ruined King", "JGL", "", "Mana", "AD", 74, 66, 20, 74, 60, 46, 40, 2, "S", "Snowball"],
  ["Vi", "Vi", "the Piltover Enforcer", "JGL", "", "Mana", "AD", 58, 92, 18, 78, 62, 24, 56, 2, "S", "Pick"],
  ["LeeSin", "Lee Sin", "the Blind Monk", "JGL", "", "Energy", "AD", 46, 84, 22, 62, 82, 84, 48, 3, "A", "Early"],
  ["Sejuani", "Sejuani", "Fury of the North", "JGL", "SUP", "Mana", "Mixed", 70, 78, 24, 88, 44, 18, 82, 2, "A", "Teamfight"],
  ["JarvanIV", "Jarvan IV", "the Example of Perfect Form", "JGL", "SUP", "Mana", "AD", 62, 88, 20, 84, 56, 20, 72, 2, "A", "Teamfight"],
  ["RekSai", "Rek'Sai", "the Void Burrower", "JGL", "", "Rage", "AD", 40, 86, 16, 58, 80, 62, 44, 2, "B", "Early"],
  ["KhaZix", "Kha'Zix", "the Sword of a Thousand Shadows", "JGL", "", "Mana", "AD", 70, 74, 14, 56, 74, 70, 22, 2, "A", "Pick"],
  ["Graves", "Graves", "the Outlaw", "JGL", "BOT", "Mana", "AD", 60, 76, 40, 62, 78, 58, 30, 2, "S", "Early"],
  ["Kayn", "Kayn", "the Shadow Assassin", "JGL", "", "Mana", "Mixed", 76, 72, 18, 72, 64, 56, 38, 3, "S", "Snowball"],
  ["Ekko", "Ekko", "the Boy Who Shattered Time", "JGL", "MID", "Mana", "AP", 72, 80, 26, 76, 60, 74, 46, 3, "A", "Pick"],
  ["Nidalee", "Nidalee", "the Bestial Huntress", "JGL", "", "Mana", "AP", 68, 78, 62, 52, 82, 84, 28, 3, "B", "Tempo"],
  ["Zac", "Zac", "the Secret Weapon", "JGL", "SUP", "Health", "AP", 66, 86, 12, 88, 48, 20, 78, 1, "A", "Teamfight"],
  ["Hecarim", "Hecarim", "the Shadow of War", "JGL", "", "Mana", "AD", 64, 88, 18, 86, 58, 40, 60, 2, "B", "Teamfight"],
  ["Volibear", "Volibear", "the Relentless Storm", "JGL", "TOP", "Mana", "Mixed", 74, 74, 16, 80, 54, 26, 62, 1, "B", "Teamfight"],
  ["Belveth", "Bel'Veth", "the Empress of the Void", "JGL", "", "Mana", "AD", 78, 70, 10, 68, 70, 74, 24, 3, "S", "Snowball"],
  ["Warwick", "Warwick", "the Uncaged Wrath of Zaun", "JGL", "TOP", "Mana", "AD", 70, 82, 14, 76, 56, 24, 58, 1, "B", "Teamfight"],

  ["Ahri", "Ahri", "the Nine-Tailed Fox", "MID", "", "Mana", "AP", 66, 70, 58, 68, 62, 78, 52, 2, "S", "Pick"],
  ["Orianna", "Orianna", "the Lady of Clockwork", "MID", "", "Mana", "AP", 76, 34, 56, 88, 44, 24, 76, 3, "A", "Teamfight"],
  ["Azir", "Azir", "the Emperor of the Sands", "MID", "", "Mana", "AP", 90, 20, 50, 86, 40, 22, 54, 3, "S", "Late"],
  ["Syndra", "Syndra", "the Dark Sovereign", "MID", "", "Mana", "AP", 82, 24, 68, 82, 46, 18, 66, 2, "A", "Late"],
  ["Viktor", "Viktor", "the Herald of the Arcane", "MID", "", "Mana", "AP", 88, 18, 54, 78, 38, 16, 60, 3, "B", "Late"],
  ["LeBlanc", "LeBlanc", "the Deceiver", "MID", "SUP", "Mana", "AP", 60, 66, 44, 54, 76, 88, 36, 3, "A", "Pick"],
  ["Akali", "Akali", "the Rogue Assassin", "MID", "TOP", "Energy", "Mixed", 64, 62, 30, 60, 70, 82, 26, 3, "A", "Pick"],
  ["Sylas", "Sylas", "the Unshackled", "MID", "JGL", "Mana", "AP", 70, 74, 34, 84, 58, 66, 68, 3, "S", "Teamfight"],
  ["Galio", "Galio", "the Colossus", "MID", "SUP", "Mana", "AP", 68, 82, 28, 90, 40, 20, 78, 2, "A", "Teamfight"],
  ["Zoe", "Zoe", "the Aspect of Twilight", "MID", "", "Mana", "AP", 62, 78, 52, 70, 66, 46, 72, 3, "B", "Pick"],
  ["Yone", "Yone", "the Unforgiven", "MID", "TOP", "Mana", "AD", 72, 60, 26, 82, 52, 44, 50, 3, "B", "Teamfight"],
  ["Katarina", "Katarina", "the Sinister Blade", "MID", "", "Mana", "Mixed", 66, 58, 18, 74, 64, 70, 22, 3, "B", "Snowball"],
  ["Zed", "Zed", "the Master of Shadows", "MID", "", "Energy", "AD", 56, 64, 30, 46, 72, 76, 20, 3, "B", "Pick"],
  ["TwistedFate", "Twisted Fate", "the Card Master", "MID", "", "Mana", "AP", 68, 20, 62, 76, 44, 28, 80, 2, "A", "Roam"],
  ["Corki", "Corki", "the Daring Bombardier", "MID", "BOT", "Mana", "Mixed", 74, 12, 84, 66, 46, 18, 24, 2, "B", "Late"],
  ["Qiyana", "Qiyana", "Princess of the Elements", "MID", "JGL", "Mana", "AD", 54, 84, 22, 60, 70, 62, 44, 3, "B", "Pick"],
  ["Neeko", "Neeko", "the Curious Chameleon", "MID", "SUP", "Mana", "AP", 70, 74, 40, 84, 48, 24, 74, 2, "C", "Teamfight"],
  ["Annie", "Annie", "the Dark Child", "MID", "SUP", "Mana", "AP", 72, 76, 44, 82, 46, 12, 70, 1, "C", "Teamfight"],
  ["Naafiri", "Naafiri", "the Hound of a Hundred Battles", "MID", "JGL", "Mana", "AD", 52, 78, 20, 66, 74, 52, 30, 2, "B", "Early"],

  ["Jinx", "Jinx", "the Shells of Zyphen", "BOT", "", "Mana", "AD", 92, 8, 52, 76, 50, 14, 40, 2, "S", "Late"],
  ["Kaisa", "Kai'Sa", "Daughter of the Void", "BOT", "", "Mana", "Mixed", 80, 30, 34, 72, 58, 44, 24, 2, "S", "Late"],
  ["Aphelios", "Aphelios", "the Weapon of the Faithful", "BOT", "", "Mana", "AD", 86, 14, 46, 70, 48, 26, 44, 3, "A", "Late"],
  ["Zeri", "Zeri", "the Living Lightning", "BOT", "", "Mana", "AD", 78, 26, 58, 74, 54, 70, 46, 3, "A", "Teamfight"],
  ["Ezreal", "Ezreal", "the Prodigal Explorer", "BOT", "", "Mana", "AD", 74, 18, 70, 60, 52, 62, 22, 3, "A", "Late"],
  ["Jhin", "Jhin", "the Virtuoso", "BOT", "", "Mana", "AD", 76, 10, 66, 78, 50, 12, 52, 2, "S", "Late"],
  ["Varus", "Varus", "the Arrow of Retribution", "BOT", "MID", "Mana", "AD", 78, 12, 68, 72, 48, 16, 50, 1, "A", "Late"],
  ["Lucian", "Lucian", "the Purifier", "BOT", "", "Mana", "AD", 56, 44, 54, 54, 80, 56, 20, 2, "A", "Early"],
  ["Vayne", "Vayne", "the Night Hunter", "BOT", "", "Mana", "AD", 90, 24, 22, 58, 62, 68, 24, 3, "A", "Late"],
  ["Caitlyn", "Caitlyn", "the Sheriff of Piltover", "BOT", "", "Mana", "AD", 68, 8, 80, 58, 68, 20, 46, 2, "A", "Lane Pressure"],
  ["Ashe", "Ashe", "the Frost Archer", "BOT", "", "Mana", "AD", 62, 16, 62, 80, 52, 14, 74, 1, "B", "Teamfight"],
  ["Draven", "Draven", "the Glorious Executioner", "BOT", "", "Mana", "AD", 48, 14, 50, 46, 88, 30, 22, 3, "B", "Snowball"],
  ["Smolder", "Smolder", "the Extraordinary Flame", "BOT", "", "Mana", "AD", 88, 26, 52, 68, 46, 34, 26, 2, "A", "Late"],
  ["Senna", "Senna", "the Redeemer", "BOT", "SUP", "Mana", "AD", 84, 14, 70, 66, 44, 16, 62, 2, "A", "Late"],
  ["Tristana", "Tristana", "the Yordle Gunner", "BOT", "MID", "Mana", "AD", 82, 30, 44, 62, 58, 40, 30, 1, "B", "Late"],
  ["Twitch", "Twitch", "the Plague Rat", "BOT", "JGL", "Mana", "AD", 86, 20, 30, 72, 56, 30, 40, 2, "B", "Late"],

  ["Thresh", "Thresh", "the Chain Warden", "SUP", "", "Mana", "AP", 58, 88, 34, 84, 58, 30, 82, 3, "S", "Pick"],
  ["Rakan", "Rakan", "The Charmer", "SUP", "", "Mana", "AP", 54, 94, 18, 88, 62, 60, 66, 3, "S", "Teamfight"],
  ["Nautilus", "Nautilus", "the Titan of the Depths", "SUP", "", "Mana", "AP", 62, 92, 16, 86, 46, 12, 88, 1, "A", "Pick"],
  ["Alistar", "Alistar", "the Minotaur", "SUP", "", "Mana", "AP", 56, 92, 10, 86, 50, 14, 84, 2, "A", "Teamfight"],
  ["Braum", "Braum", "the Heart of the Freljord", "SUP", "", "Mana", "AP", 66, 76, 24, 90, 40, 10, 88, 1, "A", "Protect"],
  ["Leona", "Leona", "the Radiant Dawn", "SUP", "", "Mana", "AP", 52, 96, 20, 84, 62, 12, 86, 1, "A", "Pick"],
  ["Rell", "Rell", "the Iron Cardinal", "SUP", "", "Mana", "AP", 58, 94, 18, 88, 54, 14, 88, 2, "A", "Teamfight"],
  ["Pyke", "Pyke", "the Bloodharbor Ripper", "SUP", "MID", "Mana", "AD", 44, 86, 28, 60, 76, 58, 68, 3, "A", "Gold Tempo"],
  ["Lulu", "Lulu", "the Fae Sorceress", "SUP", "MID", "Mana", "AP", 70, 20, 44, 78, 46, 20, 76, 2, "S", "Protect"],
  ["Janna", "Janna", "the Storm's Fury", "SUP", "", "Mana", "AP", 72, 12, 54, 82, 42, 22, 84, 2, "A", "Protect"],
  ["Nami", "Nami", "the Tidecaller", "SUP", "", "Mana", "AP", 66, 60, 48, 78, 52, 16, 78, 1, "B", "Protect"],
  ["Bard", "Bard", "the Wandering Caretaker", "SUP", "JGL", "Mana", "AP", 64, 90, 26, 88, 60, 44, 80, 3, "S", "Roam"],
  ["Karma", "Karma", "the Enlightened One", "SUP", "MID", "Mana", "AP", 68, 54, 62, 76, 54, 26, 74, 2, "B", "Teamfight"],
  ["Milio", "Milio", "the Gentle Flame", "SUP", "", "Mana", "AP", 68, 18, 40, 80, 44, 16, 82, 1, "A", "Protect"],
  ["Blitzcrank", "Blitzcrank", "the Great Steam Golem", "SUP", "", "Mana", "AP", 48, 94, 22, 74, 50, 10, 80, 1, "C", "Pick"],
  ["Taric", "Taric", "the Shield of Valoran", "SUP", "", "Mana", "AP", 74, 34, 26, 82, 40, 20, 86, 1, "C", "Protect"],
  ["Yuumi", "Yuumi", "the Magical Cat", "SUP", "", "Mana", "AP", 80, 10, 46, 76, 44, 66, 74, 2, "B", "Protect"],
  ["Velkoz", "Vel'Koz", "the Eye of the Void", "SUP", "MID", "Mana", "AP", 54, 30, 80, 62, 46, 12, 66, 2, "C", "Poke"],
  ["Sion", "Sion", "The Undead Juggernaut", "TOP", "JGL", "Mana", "Mixed", 76, 72, 16, 82, 46, 10, 72, 2, "B", "Teamfight"],
  ["Poppy", "Poppy", "Keeper of the Hammer", "SUP", "TOP", "Mana", "AD", 56, 84, 18, 80, 56, 20, 78, 2, "B", "Anti-Engage"],
];

export const CHAMPIONS = ROWS.map((r) => ({
  id: r[0],
  name: r[1],
  title: r[2],
  roles: r[3].split("|") as Role[],
  flex: (r[4] ? r[4] : "").split(",").filter(Boolean) as Role[],
  resource: r[5],
  damageType: r[6],
  scale: r[7],
  engage: r[8],
  poke: r[9],
  teamfight: r[10],
  tempo: r[11],
  escape: r[12],
  utility: r[13],
  mechanicLoad: r[14],
  metaTier: r[15],
  winCon: r[16],
}));

export const CHAMPION_BY_ID = new Map(CHAMPIONS.map((c) => [c.id, c]));

export type TeamSeed = {
  name: string;
  tag: string;
  region: string;
  color: string;
  isUs: boolean;
  style: string;
  notes: string;
  roster: [string, Role, number][];
  /** Coach-labelled comfort champions per role, drives the fixture generator. */
  comfort: Record<Role, string[]>;
  /** Macro bias: early aggression 0-100, scaling preference 0-100. */
  aggression: number;
  scalingPref: number;
};

export const TEAMS: TeamSeed[] = [
  {
    name: "Cloud9",
    tag: "C9",
    region: "NA",
    color: "#4cc2ff",
    isUs: true,
    style: "Vision-first skirmish / mid-tempo",
    notes: "Our reference roster. Draft identity: flexible bot lane, engage-forward top.",
    roster: [
      ["Ranger", "TOP", 72],
      ["Blitz", "JGL", 78],
      ["Cipher", "MID", 84],
      ["Vandal", "BOT", 80],
      ["Anchor", "SUP", 74],
    ],
    comfort: {
      TOP: ["Ornn", "Gnar", "Aatrox", "K'Sante", "Malphite", "Shen"],
      JGL: ["Vi", "Viego", "Sejuani", "Zac", "Kayn", "Maokai"],
      MID: ["Ahri", "Sylas", "Azir", "Orianna", "Galio", "Syndra"],
      BOT: ["Jinx", "Kai'Sa", "Aphelios", "Ezreal", "Smolder"],
      SUP: ["Thresh", "Rakan", "Bard", "Nautilus", "Lulu"],
    },
    aggression: 66,
    scalingPref: 62,
  },
  {
    name: "Nova Collective",
    tag: "NVA",
    region: "NA",
    color: "#ff7a45",
    isUs: false,
    style: "High-engage, dive-first",
    notes: "Wins with front-to-back collapse. Will sac lane priority for side dives.",
    roster: [
      ["Krait", "TOP", 70],
      ["Havoc", "JGL", 82],
      ["Solaris", "MID", 76],
      ["Drift", "BOT", 74],
      ["Tether", "SUP", 79],
    ],
    comfort: {
      TOP: ["Aatrox", "Sett", "Gnar", "Rumble"],
      JGL: ["Vi", "Lee Sin", "Rek'Sai", "Volibear", "Warwick"],
      MID: ["Sylas", "Akali", "Ahri", "Naafiri", "Qiyana"],
      BOT: ["Kai'Sa", "Lucian", "Draven", "Jinx"],
      SUP: ["Rakan", "Leona", "Pyke", "Nautilus", "Alistar"],
    },
    aggression: 88,
    scalingPref: 34,
  },
  {
    name: "Aurora Vanguard",
    tag: "AUR",
    region: "EU",
    color: "#9d7bff",
    isUs: false,
    style: "Late-game scaling / objective control",
    notes: "Comfortable losing 3k at 15:00. Ban their hyper-carries or race nothing.",
    roster: [
      ["Bastion", "TOP", 68],
      ["Fennick", "JGL", 66],
      ["Oriel", "MID", 81],
      ["Vexley", "BOT", 85],
      ["Marisol", "SUP", 72],
    ],
    comfort: {
      TOP: ["Mordekaiser", "Fiora", "Ornn", "Camille"],
      JGL: ["Maokai", "Jarvan IV", "Sejuani", "Graves"],
      MID: ["Azir", "Orianna", "Syndra", "Viktor", "Twisted Fate"],
      BOT: ["Aphelios", "Jinx", "Vayne", "Caitlyn"],
      SUP: ["Janna", "Braum", "Lulu", "Milio"],
    },
    aggression: 38,
    scalingPref: 92,
  },
  {
    name: "Obsidian Wolves",
    tag: "OBW",
    region: "KR",
    color: "#f2c14e",
    isUs: false,
    style: "Draft traps / flex-heavy",
    notes: "Opens with a flex pick in 70%+ of games. Their G1 ban wave is noise, not signal.",
    roster: [
      ["Rook", "TOP", 74],
      ["Sable", "JGL", 77],
      ["Kite", "MID", 79],
      ["Nyx", "BOT", 76],
      ["Onyx", "SUP", 71],
    ],
    comfort: {
      TOP: ["Camille", "Jayce", "Irelia", "Shen", "Maokai"],
      JGL: ["Nidalee", "Ekko", "Kha'Zix", "Bel'Veth", "Graves"],
      MID: ["Zed", "LeBlanc", "Zoe", "Neeko", "Katarina"],
      BOT: ["Zeri", "Varus", "Tristana", "Senna"],
      SUP: ["Thresh", "Bard", "Karma", "Rell", "Poppy"],
    },
    aggression: 62,
    scalingPref: 58,
  },
  {
    name: "Solstice Nine",
    tag: "S9",
    region: "BRA",
    color: "#4ade80",
    isUs: false,
    style: "Lane-pressure / snowball",
    notes: "First-tower dependent. Denote Caitlyn lanes; punish with wave-clear supports.",
    roster: [
      ["Titan", "TOP", 71],
      ["Corvo", "JGL", 73],
      ["Lyra", "MID", 75],
      ["Pilo", "BOT", 83],
      ["Wren", "SUP", 69],
    ],
    comfort: {
      TOP: ["Renekton", "Darius", "Jayce", "Gnar", "Mordekaiser"],
      JGL: ["Lee Sin", "Graves", "Viego", "Rek'Sai"],
      MID: ["Ahri", "Yone", "Corki", "Jayce", "Galio"],
      BOT: ["Caitlyn", "Lucian", "Ashe", "Twitch"],
      SUP: ["Leona", "Blitzcrank", "Nami", "Thresh"],
    },
    aggression: 84,
    scalingPref: 40,
  },
];

export const GRADE_WEIGHT: Record<Grade, number> = { S: 100, A: 82, B: 60, C: 34 };
export const ROLE_LABEL: Record<Role, string> = {
  TOP: "Top",
  JGL: "Jungle",
  MID: "Mid",
  BOT: "Bot",
  SUP: "Support",
};
