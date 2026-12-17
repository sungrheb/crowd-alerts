// 매월 pg_cron이 호출한다. 공공데이터포털 특일정보에서 올해와 내년의 공휴일을 받아 holidays를 채운다.
// 주소에 인증키가 들어 있으므로 오류 메시지와 로그에 주소를 남기지 않는다.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { buildRequestUrl, parseHolidays, type Holiday } from "../_shared/holidays/parse.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  const token = Deno.env.get("COLLECTOR_TOKEN");
  if (!token || req.headers.get("x-collector-token") !== token) {
    return json({ error: "unauthorized" }, 401);
  }
  const key = Deno.env.get("DATA_GO_KR_KEY");
  if (!key) return json({ error: "DATA_GO_KR_KEY is not set" }, 500);

  // 서울 시각 기준 올해와 내년
  const thisYear = new Date(Date.now() + 9 * 3600_000).getUTCFullYear();
  const years = [thisYear, thisYear + 1];

  const holidays: Holiday[] = [];
  for (const year of years) {
    for (let month = 1; month <= 12; month++) {
      let response: Response;
      try {
        response = await fetch(buildRequestUrl(key, year, month), { signal: AbortSignal.timeout(15_000) });
      } catch {
        return json({ error: `request failed at ${year}-${month}` }, 502);
      }
      if (!response.ok) return json({ error: `HTTP ${response.status} at ${year}-${month}` }, 502);
      try {
        holidays.push(...parseHolidays(await response.json()));
      } catch (e) {
        return json({ error: (e as Error).message, at: `${year}-${month}` }, 502);
      }
    }
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // 받은 해의 값으로 통째로 맞춘다: 삭제 후 삽입이 아니라 upsert로 갱신하고, 목록에 없는 해당 연도 행은 지운다.
  const { error } = await supabase.from("holidays").upsert(holidays.map((h) => ({ day: h.day, name: h.name })), { onConflict: "day" });
  if (error) return json({ error: "holidays upsert failed", detail: error.message }, 500);

  const keep = new Set(holidays.map((h) => h.day));
  const { data: existing } = await supabase
    .from("holidays")
    .select("day")
    .gte("day", `${years[0]}-01-01`)
    .lte("day", `${years[1]}-12-31`);
  const stale = (existing ?? []).map((r) => r.day as string).filter((d) => !keep.has(d));
  if (stale.length) await supabase.from("holidays").delete().in("day", stale);

  return json({ years, count: holidays.length, removed: stale.length });
});
