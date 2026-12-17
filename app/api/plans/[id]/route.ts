import { readDeviceId } from "@/lib/plans/device";
import { adminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(_request: Request, ctx: RouteContext<"/api/plans/[id]">) {
  const { id } = await ctx.params;
  const deviceId = await readDeviceId();
  if (!deviceId || !UUID.test(id)) return Response.json({ error: "찾을 수 없어요." }, { status: 404 });
  // 내 기기의 방문 예정만 지울 수 있다.
  const { error } = await adminClient().from("visit_plans").delete().eq("id", id).eq("device_id", deviceId);
  if (error) return Response.json({ error: "지우지 못했어요." }, { status: 500 });
  return new Response(null, { status: 204 });
}
