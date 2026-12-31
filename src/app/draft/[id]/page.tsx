import { notFound } from "next/navigation";
import DraftStudio from "@/components/DraftStudio";
import { seedIfNeeded } from "@/db/seed";
import { seriesSnapshot } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  await seedIfNeeded();
  const { id } = await params;
  let snap;
  try {
    snap = await seriesSnapshot(Number(id));
  } catch {
    notFound();
  }
  return (
    <>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <DraftStudio initial={JSON.parse(JSON.stringify(snap)) as any} />
    </>
  );
}
