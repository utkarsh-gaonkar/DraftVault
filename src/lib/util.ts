import { CHAMPIONS } from "@/data/catalog";

/** Deterministic PRNG so synthetic scouting fixtures are reproducible. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const strip = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const BY_NAME = new Map<string, string>();
for (const c of CHAMPIONS) {
  BY_NAME.set(strip(c.name), c.id);
  BY_NAME.set(strip(c.id), c.id);
}

/** Resolve a coach-entered champion string ("Kai'Sa", "kaisa", "Kaisa") to a catalogue id. */
export function champId(name: string): string | null {
  return BY_NAME.get(strip(name)) ?? null;
}

export function resolveList(names: string[]): string[] {
  const out: string[] = [];
  for (const n of names) {
    const id = champId(n);
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function nameOf(id: string): string {
  return CHAMPIONS.find((c) => c.id === id)?.name ?? id;
}

export function idsDistinct<T>(xs: T[], key: (x: T) => string) {
  const seen = new Set<string>();
  return xs.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
}
