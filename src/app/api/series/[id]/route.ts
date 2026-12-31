import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { draftEvents, draftPlans, series } from "@/db/schema";
import { seriesSnapshot } from "@/lib/repo";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function snapshotOr404(id: number) {
  try {
    return NextResponse.json(await seriesSnapshot(id));
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 404 });
  }
}

/** Accepted ruleset fields, with coercion, so PATCH and POST share one code path. */
function patchFromBody(body: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (typeof body.notes === "string") patch.notes = body.notes;
  if (typeof body.label === "string") patch.label = body.label;
  if (body.format === "bo3" || body.format === "bo5") patch.format = body.format;
  if (typeof body.fearless === "boolean") patch.fearless = body.fearless;
  if (body.g1OurSide === "us" || body.g1OurSide === "them") patch.g1OurSide = body.g1OurSide;
  if (Number.isFinite(Number(body.bansGame1))) patch.bansGame1 = Number(body.bansGame1);
  if (Number.isFinite(Number(body.bansFearless))) patch.bansFearless = Number(body.bansFearless);
  if (Number.isFinite(Number(body.currentGame))) patch.currentGame = Number(body.currentGame);
  if (typeof body.status === "string") patch.status = body.status;
  if (body.swap && typeof body.swap === "object") patch.swapJson = body.swap;
  return patch;
}

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return snapshotOr404(Number(id));
}

/** Convenience alias so client code can POST ruleset updates without remembering PATCH. */
export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const n = Number(id);
  const body = await req.json().catch(() => ({}));
  const patch = patchFromBody(body as Record<string, unknown>);
  if (!Object.keys(patch).length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  await db.update(series).set(patch).where(eq(series.id, n));
  return snapshotOr404(n);
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const n = Number(id);
  const body = await req.json().catch(() => ({}));
  const patch = patchFromBody(body as Record<string, unknown>);
  if (!Object.keys(patch).length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  await db.update(series).set(patch).where(eq(series.id, n));
  return snapshotOr404(n);
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const n = Number(id);
  await db.delete(draftEvents).where(eq(draftEvents.seriesId, n));
  await db.delete(draftPlans).where(eq(draftPlans.seriesId, n));
  await db.delete(series).where(eq(series.id, n));
  return NextResponse.json({ ok: true });
}
