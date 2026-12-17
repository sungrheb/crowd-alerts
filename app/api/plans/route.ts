import { readDeviceId, writeDeviceId } from "@/lib/plans/device";
import { MAX_PLANS_PER_DEVICE, validatePlanRequest } from "@/lib/plans/validate";
import { adminClient } from "@/lib/supabase/admin";

export async function GET() {
  const deviceId = await readDeviceId();
  if (!deviceId) return Response.json({ plans: [] });
  const { data, error } = await adminClient()
    .from("visit_plans")
    .select("id, area_cd, visit_at, places(area_nm)")
    .eq("device_id", deviceId)
    .gt("visit_at", new Date().toISOString())
    .order("visit_at");
  if (error) return Response.json({ error: "목록을 불러오지 못했어요." }, { status: 500 });
  return Response.json({ plans: data });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = validatePlanRequest(body, new Date());
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const { subscription, areaCd, visitAt } = parsed.value;
  const db = adminClient();

  const device = await db
    .from("devices")
    .upsert(
      { endpoint: subscription.endpoint, p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
      { onConflict: "endpoint" },
    )
    .select("id")
    .single();
  if (device.error) return Response.json({ error: "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." }, { status: 500 });
  const deviceId = device.data.id as string;

  const count = await db
    .from("visit_plans")
    .select("id", { count: "exact", head: true })
    .eq("device_id", deviceId)
    .gt("visit_at", new Date().toISOString());
  if ((count.count ?? 0) >= MAX_PLANS_PER_DEVICE) {
    return Response.json(
      { error: `방문 예정은 ${MAX_PLANS_PER_DEVICE}건까지 등록할 수 있어요. 지난 것이나 필요 없는 것을 지워 주세요.` },
      { status: 409 },
    );
  }

  const inserted = await db
    .from("visit_plans")
    .insert({ device_id: deviceId, area_cd: areaCd, visit_at: visitAt.toISOString() })
    .select("id")
    .single();
  if (inserted.error) {
    const unknownPlace = inserted.error.code === "23503";
    return Response.json(
      { error: unknownPlace ? "장소를 고를 수 없어요." : "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." },
      { status: unknownPlace ? 400 : 500 },
    );
  }

  await writeDeviceId(deviceId);
  return Response.json({ id: inserted.data.id }, { status: 201 });
}
