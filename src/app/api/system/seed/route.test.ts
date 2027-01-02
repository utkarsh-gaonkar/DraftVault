import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { seedDatabase } = vi.hoisted(() => ({ seedDatabase: vi.fn() }));

vi.mock("@/db/seed", () => ({ seedDatabase }));

import { POST } from "./route";

async function post(body: string, token?: string) {
  const headers = new Headers({ "content-type": "application/json" });
  if (token) headers.set("authorization", `Bearer ${token}`);
  return POST(new Request("http://localhost/api/system/seed", { method: "POST", headers, body }));
}

describe("system seed route", () => {
  beforeEach(() => {
    vi.stubEnv("SEED_ADMIN_TOKEN", "");
    vi.stubEnv("NODE_ENV", "test");
    seedDatabase.mockReset().mockResolvedValue({ ok: true, skipped: false });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects malformed JSON without seeding", async () => {
    const response = await post("{");

    expect(response.status).toBe(400);
    expect(seedDatabase).not.toHaveBeenCalled();
  });

  it("rejects a force flag that is not boolean", async () => {
    const response = await post('{"force":"true"}');

    expect(response.status).toBe(400);
    expect(seedDatabase).not.toHaveBeenCalled();
  });

  it("requires the configured token when one is set", async () => {
    vi.stubEnv("SEED_ADMIN_TOKEN", "test-secret");

    const response = await post('{"force":true}');

    expect(response.status).toBe(401);
    expect(seedDatabase).not.toHaveBeenCalled();
  });

  it("rejects an incorrect configured token", async () => {
    vi.stubEnv("SEED_ADMIN_TOKEN", "test-secret");

    const response = await post('{"force":true}', "wrong-secret");

    expect(response.status).toBe(401);
    expect(seedDatabase).not.toHaveBeenCalled();
  });

  it("allows a correctly authenticated seed request", async () => {
    vi.stubEnv("SEED_ADMIN_TOKEN", "test-secret");

    const response = await post('{"force":true}', "test-secret");

    expect(response.status).toBe(200);
    expect(seedDatabase).toHaveBeenCalledWith(true);
  });

  it("fails closed in production when the token is not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = await post('{"force":true}');

    expect(response.status).toBe(503);
    expect(seedDatabase).not.toHaveBeenCalled();
  });

  it("preserves unauthenticated seed setup for local development", async () => {
    vi.stubEnv("NODE_ENV", "development");

    const response = await post('{"force":true}');

    expect(response.status).toBe(200);
    expect(seedDatabase).toHaveBeenCalledWith(true);
  });
});
