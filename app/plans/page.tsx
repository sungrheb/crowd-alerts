import { connection } from "next/server";
import { AppShell } from "@/components/crowd/app-shell";
import { PlanList } from "@/components/crowd/plan-list";
import { readDeviceId } from "@/lib/plans/device";
import { adminClient } from "@/lib/supabase/admin";

export default async function PlansPage() {
  await connection();
  const deviceId = await readDeviceId();
  let plans: { id: string; areaCd: string; areaNm: string; visitAt: string }[] = [];
  if (deviceId) {
    const { data, error } = await adminClient()
      .from("visit_plans")
      .select("id, area_cd, visit_at, places(area_nm)")
      .eq("device_id", deviceId)
      .gt("visit_at", new Date().toISOString())
      .order("visit_at");
    if (error) throw new Error("방문 예정을 불러오지 못했습니다.");
    plans = (data ?? []).map((r) => {
      const place = Array.isArray(r.places) ? r.places[0] : r.places;
      return { id: r.id, areaCd: r.area_cd, areaNm: place?.area_nm ?? r.area_cd, visitAt: r.visit_at };
    });
  }
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">내 방문 예정</h1>
      <PlanList plans={plans} />
    </AppShell>
  );
}
