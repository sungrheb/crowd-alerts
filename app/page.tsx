import { connection } from "next/server";
import { AppShell } from "@/components/crowd/app-shell";
import { AccuracyNotice } from "@/components/crowd/notices";
import { PlaceList } from "@/components/crowd/place-list";
import { getPlaceStatuses } from "@/lib/places/status";
import { seoulDate } from "../supabase/functions/_shared/alerts/judge.ts";

export default async function Home() {
  await connection();
  const places = await getPlaceStatuses();
  return (
    <AppShell>
      <section className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold">어디에 가시나요?</h1>
        <p className="text-sm text-muted-foreground">
          가려는 곳을 등록하면 평소보다 사람이 많이 몰릴 때 출발 전에 알려 드려요.
        </p>
      </section>
      <AccuracyNotice today={seoulDate(new Date())} />
      <PlaceList
        places={places.map((p) => ({
          areaCd: p.areaCd,
          areaNm: p.areaNm,
          category: p.category,
          level: p.view.level,
          label: p.view.label,
          ratioText: p.view.ratioText,
        }))}
      />
    </AppShell>
  );
}
