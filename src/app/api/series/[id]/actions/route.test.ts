import { beforeEach, describe, expect, it, vi } from "vitest";

const loadEvents = vi.fn();
const snapshot = vi.fn();

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(async () => [{
          id: 1,
          format: "bo3",
          fearless: true,
          bansGame1: 6,
          bansFearless: 4,
          g1OurSide: "us",
          swapJson: {},
        }]),
      })),
    })),
    insert: vi.fn(() => ({ values: vi.fn(async () => undefined) })),
  },
}));

vi.mock("@/lib/repo", () => ({
  configOf: vi.fn((row: Record<string, unknown>) => ({
    format: row.format,
    fearless: row.fearless,
    bansGame1: row.bansGame1,
    bansFearless: row.bansFearless,
    firstGamePickSide: row.g1OurSide,
    swap: {},
  })),
  loadEvents: (...args: unknown[]) => loadEvents(...args),
  seriesSnapshot: (...args: unknown[]) => snapshot(...args),
}));

import { POST } from "./route";

async function post(body: Record<string, unknown>) {
  const request = new Request("http://localhost/api/series/1/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return POST(request, { params: Promise.resolve({ id: "1" }) });
}

describe("series action route", () => {
  beforeEach(() => {
    loadEvents.mockReset();
    snapshot.mockReset();
    loadEvents.mockResolvedValue([]);
    snapshot.mockResolvedValue({ ok: true, activeGame: 1 });
  });

  it("rejects a pick in ban phase with 409", async () => {
    const response = await post({ type: "pick", gameNumber: 1, championId: "Ahri", role: "MID" });
    expect(response.status).toBe(409);
  });

  it("rejects an unknown champion with 409", async () => {
    const response = await post({ type: "ban", gameNumber: 1, championId: "NotAChampion" });
    expect(response.status).toBe(409);
  });

  it("rejects an opponent-side manual action with 409", async () => {
    loadEvents.mockResolvedValue([
      { gameNumber: 1, phase: "ban", side: "us", slot: 1, championId: "Ahri", role: null },
    ]);
    const response = await post({ type: "ban", gameNumber: 1, championId: "Zed" });
    expect(response.status).toBe(409);
  });

  it("rejects a fearless-locked champion with 409", async () => {
    loadEvents.mockResolvedValue([
      { gameNumber: 1, phase: "ban", side: "us", slot: 1, championId: "Ahri", role: null },
      { gameNumber: 1, phase: "ban", side: "them", slot: 1, championId: "Zed", role: null },
      { gameNumber: 1, phase: "ban", side: "them", slot: 2, championId: "Jinx", role: null },
      { gameNumber: 1, phase: "ban", side: "us", slot: 2, championId: "Thresh", role: null },
      { gameNumber: 1, phase: "ban", side: "us", slot: 3, championId: "Ashe", role: null },
      { gameNumber: 1, phase: "ban", side: "them", slot: 3, championId: "Syndra", role: null },
      { gameNumber: 1, phase: "pick", side: "us", slot: 1, championId: "Gnar", role: "TOP" },
    ]);
    const response = await post({ type: "pick", gameNumber: 2, championId: "Gnar", role: "TOP" });
    expect(response.status).toBe(409);
  });

  it("returns 200 and a snapshot for a legal first ban", async () => {
    const response = await post({ type: "ban", gameNumber: 1, championId: "Ahri" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, activeGame: 1 });
  });

  it("rejects a result before the draft is complete", async () => {
    const response = await post({ type: "result", gameNumber: 1, win: true });
    expect(response.status).toBe(409);
  });
});
