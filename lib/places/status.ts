import { adminClient } from "@/lib/supabase/admin";
import { describeStatus, type StatusView } from "./level";

export type PlaceStatus = {
  areaCd: string;
  areaNm: string;
  category: string;
  currentPop: number | null;
  baseline: number | null;
  ppltnTime: string | null;
  congestLvl: number | null;
  runAt: string | null;
  view: StatusView;
};

type Row = {
  area_cd: string;
  area_nm: string;
  category: string;
  current_pop: number | null;
  ppltn_time: string | null;
  congest_lvl: number | null;
  run_at: string | null;
  baseline: number | null;
};

/** 121개 장소의 현재 상태. 수집 자료가 3시간 넘게 끊긴 장소는 현재값이 비어 있다. */
export async function getPlaceStatuses(): Promise<PlaceStatus[]> {
  const { data, error } = await adminClient().rpc("place_status");
  if (error) throw new Error("장소 상태를 불러오지 못했습니다.");
  return (data as Row[]).map((r) => ({
    areaCd: r.area_cd,
    areaNm: r.area_nm,
    category: r.category,
    currentPop: r.current_pop,
    baseline: r.baseline,
    ppltnTime: r.ppltn_time,
    congestLvl: r.congest_lvl,
    runAt: r.run_at,
    view: describeStatus({ current: r.current_pop, baseline: r.baseline }),
  }));
}
