// 5분마다 pg_cron이 호출한다. 방문 예정 장소를 판정해 조건이 맞으면 웹 푸시를 보낸다.
// 푸시 구독 정보와 VAPID 개인 키는 로그와 오류 응답에 남기지 않는다.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import webpush from "npm:web-push@3.6.7";
import {
  alertDecision,
  inWatchWindow,
  seoulDate,
} from "../_shared/alerts/judge.ts";
import { alertMessage } from "../_shared/alerts/message.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

type Status = {
  area_cd: string;
  area_nm: string;
  current_pop: number | null;
  previous_pop: number | null;
  run_at: string | null;
  baseline: number | null;
};

Deno.serve(async (req) => {
  const token = Deno.env.get("COLLECTOR_TOKEN");
  if (!token || req.headers.get("x-collector-token") !== token) {
    return json({ error: "unauthorized" }, 401);
  }

  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT");
  if (!publicKey || !privateKey || !subject) {
    return json({ error: "VAPID settings are not set" }, 500);
  }
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
  } catch {
    return json({ error: "VAPID settings are invalid" }, 500);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const now = new Date();

  // 지난 방문 예정은 정리한다.
  await supabase.from("visit_plans").delete().lt("visit_at", now.toISOString());

  const peak = await supabase.rpc("refresh_today_peak");
  if (peak.error) return json({ error: "peak refresh failed", detail: peak.error.message }, 500);

  const windowEnd = new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString();
  const plansRes = await supabase
    .from("visit_plans")
    .select("id, area_cd, visit_at, last_alert_at, device_id, devices(id, endpoint, p256dh, auth)")
    .gte("visit_at", now.toISOString())
    .lte("visit_at", windowEnd);
  if (plansRes.error) return json({ error: "plans unavailable", detail: plansRes.error.message }, 500);

  const statusRes = await supabase.rpc("place_status");
  if (statusRes.error) return json({ error: "status unavailable", detail: statusRes.error.message }, 500);
  const statusByArea = new Map<string, Status>((statusRes.data as Status[]).map((s) => [s.area_cd, s]));

  const dayStart = new Date(`${seoulDate(now)}T00:00:00+09:00`).toISOString();
  const sentToday = new Map<string, number>();
  const todayLog = await supabase.from("alert_log").select("device_id").gte("sent_at", dayStart);
  for (const row of todayLog.data ?? []) {
    sentToday.set(row.device_id, (sentToday.get(row.device_id) ?? 0) + 1);
  }

  let sent = 0;
  let removedDevices = 0;
  const skipped: Record<string, number> = {};

  for (const plan of plansRes.data ?? []) {
    const visitAt = new Date(plan.visit_at);
    if (!inWatchWindow(now, visitAt)) continue;
    const status = statusByArea.get(plan.area_cd);
    const device = Array.isArray(plan.devices) ? plan.devices[0] : plan.devices;
    if (!status || !device) continue;

    const decision = alertDecision({
      current: status.current_pop,
      previous: status.previous_pop,
      baseline: status.baseline,
      now,
      lastAlertAt: plan.last_alert_at ? new Date(plan.last_alert_at) : null,
      alertsTodayForDevice: sentToday.get(plan.device_id) ?? 0,
      dataAt: status.run_at ? new Date(status.run_at) : null,
    });
    if (!decision.send) {
      skipped[decision.reason] = (skipped[decision.reason] ?? 0) + 1;
      continue;
    }

    const message = alertMessage({
      areaNm: status.area_nm,
      areaCd: status.area_cd,
      ratio: status.current_pop! / status.baseline!,
    });
    try {
      await webpush.sendNotification(
        { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
        JSON.stringify(message),
        { TTL: 30 * 60 },
      );
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        // 구독이 만료됐다. 기기와 그 방문 예정을 정리한다.
        await supabase.from("devices").delete().eq("id", device.id);
        removedDevices += 1;
      } else {
        skipped["send-failed"] = (skipped["send-failed"] ?? 0) + 1;
      }
      continue;
    }

    sent += 1;
    sentToday.set(plan.device_id, (sentToday.get(plan.device_id) ?? 0) + 1);
    await supabase.from("visit_plans").update({ last_alert_at: now.toISOString() }).eq("id", plan.id);
    await supabase.from("alert_log").insert({
      plan_id: plan.id,
      device_id: plan.device_id,
      area_cd: plan.area_cd,
      ratio: status.current_pop! / status.baseline!,
    });
  }

  return json({ plans: plansRes.data?.length ?? 0, sent, removedDevices, skipped });
});
