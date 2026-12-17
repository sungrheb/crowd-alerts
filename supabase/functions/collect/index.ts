// 5분마다 pg_cron이 호출한다. 서울시 121개 장소의 citydata를 받아 스냅샷으로 저장한다.
// 서울 API 주소에 인증키가 들어 있으므로 오류 메시지와 로그에 주소를 남기지 않는다.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { parseCityData } from "../_shared/collector/parse.ts";
import { isAnomalousRun, runCollection } from "../_shared/collector/run.ts";
import { callDelaySeconds, isCollectionTime, runSlot } from "../_shared/collector/schedule.ts";

const CONCURRENCY = 10;
const REQUEST_TIMEOUT_MS = 15_000;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  const token = Deno.env.get("COLLECTOR_TOKEN");
  if (!token || req.headers.get("x-collector-token") !== token) {
    return json({ error: "unauthorized" }, 401);
  }

  const startedAt = new Date();
  if (!isCollectionTime(startedAt)) return json({ skipped: "no-transit-hours" });

  const seoulKey = Deno.env.get("SEOUL_API_KEY");
  if (!seoulKey) return json({ error: "SEOUL_API_KEY is not set" }, 500);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: places, error: placesError } = await supabase.from("places").select("area_cd");
  if (placesError || !places?.length) {
    return json({ error: "places unavailable", detail: placesError?.message }, 500);
  }

  const slot = runSlot(startedAt);

  const fetchOne = async (areaCd: string) => {
    const calledAt = new Date();
    let response: Response;
    try {
      response = await fetch(
        `http://openapi.seoul.go.kr:8088/${seoulKey}/json/citydata/1/5/${areaCd}`,
        { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
      );
    } catch {
      throw new Error(`${areaCd}: request failed`);
    }
    if (!response.ok) throw new Error(`${areaCd}: HTTP ${response.status}`);
    const parsed = parseCityData(await response.json());
    return {
      ...parsed,
      area_cd: areaCd,
      run_at: slot.toISOString(),
      call_delay_s: callDelaySeconds(slot, calledAt),
    };
  };

  const { rows, failedAreaCds } = await runCollection({
    areaCds: places.map((p) => p.area_cd as string),
    fetchOne,
    concurrency: CONCURRENCY,
  });

  // 저장에 실패해도 회차 기록은 남긴다. 모든 장소를 실패로 처리해 이상 회차로 표시한다.
  let saveError: string | null = null;
  if (rows.length) {
    const { error } = await supabase.from("snapshots").upsert(rows, { onConflict: "area_cd,run_at" });
    if (error) saveError = error.message;
  }

  const allAreaCds = places.map((p) => p.area_cd as string);
  const failed = saveError ? allAreaCds : failedAreaCds;
  const okCount = saveError ? 0 : rows.length;
  const finishedAt = new Date();
  const run = {
    run_at: slot.toISOString(),
    started_at: startedAt.toISOString(),
    finished_at: finishedAt.toISOString(),
    duration_ms: finishedAt.getTime() - startedAt.getTime(),
    ok_count: okCount,
    fail_count: failed.length,
    failed_area_cds: failed,
    anomalous: saveError ? true : isAnomalousRun(failed.length),
  };
  const { error: runError } = await supabase.from("collection_runs").upsert(run, { onConflict: "run_at" });

  if (saveError) return json({ error: "snapshot insert failed", detail: saveError }, 500);
  if (runError) console.error("collection_runs upsert failed:", runError.message);

  return json({ ok: run.ok_count, failed: run.fail_count, anomalous: run.anomalous, ms: run.duration_ms });
});
