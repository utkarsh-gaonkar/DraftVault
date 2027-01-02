import { notFound } from "next/navigation";
import DraftStudio, { type Snap } from "@/components/DraftStudio";
import { seedIfNeeded } from "@/db/seed";
import { seriesSnapshot } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function DraftPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
}) {
  await seedIfNeeded();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  let snap;
  try {
    snap = await seriesSnapshot(Number(id));
  } catch {
    notFound();
  }
  return (
    <>
      <DraftStudio initial={JSON.parse(JSON.stringify(snap)) as Snap} initialPresentMode={query.mode === "present"} />
    </>
  );
}
