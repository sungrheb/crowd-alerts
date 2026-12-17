import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/crowd/app-shell";
import { AccuracyNotice } from "@/components/crowd/notices";
import { PlanForm } from "@/components/crowd/plan-form";
import { StatusBadge } from "@/components/crowd/status-badge";
import { getPlaceStatuses } from "@/lib/places/status";
import { seoulDate } from "../../../supabase/functions/_shared/alerts/judge.ts";

const SEOUL_LEVELS: Record<number, string> = { 1: "여유", 2: "보통", 3: "약간 붐빔", 4: "붐빔" };

const timeFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default async function PlacePage(props: PageProps<"/places/[areaCd]">) {
  await connection();
  const { areaCd } = await props.params;
  const place = (await getPlaceStatuses()).find((p) => p.areaCd === areaCd);
  if (!place) notFound();

  return (
    <AppShell>
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">{place.areaNm}</h1>
          <StatusBadge level={place.view.level} label={place.view.label} />
        </div>
        <p className="text-sm text-muted-foreground">{place.category}</p>
      </section>
      <AccuracyNotice today={seoulDate(new Date())} />
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">기준점 대비</dt>
        <dd>{place.view.ratioText ?? "데이터 수집 중"}</dd>
        <dt className="text-muted-foreground">현재 인구</dt>
        <dd>{place.currentPop == null ? "자료 없음" : `약 ${place.currentPop.toLocaleString("ko-KR")}명`}</dd>
        <dt className="text-muted-foreground">서울시 혼잡도</dt>
        <dd>{place.congestLvl == null ? "자료 없음" : (SEOUL_LEVELS[place.congestLvl] ?? "자료 없음")}</dd>
        <dt className="text-muted-foreground">인구 데이터 시각</dt>
        <dd>{place.ppltnTime ? timeFormatter.format(new Date(place.ppltnTime)) : "자료 없음"}</dd>
      </dl>
      <PlanForm areaCd={place.areaCd} areaNm={place.areaNm} />
    </AppShell>
  );
}
