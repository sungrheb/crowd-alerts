export const MAX_PLANS_PER_DEVICE = 5;
const MAX_DAYS_AHEAD = 31;

export type PushSubscriptionJson = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

export type PlanRequest = {
  subscription: PushSubscriptionJson;
  areaCd: string;
  visitAt: Date;
};

type Result = { ok: true; value: PlanRequest } | { ok: false; error: string };

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

/** 방문 예정 등록 요청을 검사한다. 오류 문구는 그대로 사용자에게 보여 준다. */
export function validatePlanRequest(input: unknown, now: Date): Result {
  const body = asRecord(input);
  if (!body) return { ok: false, error: "요청 형식이 올바르지 않아요." };

  const areaCd = body.areaCd;
  if (typeof areaCd !== "string" || !/^POI\d{3}$/.test(areaCd)) {
    return { ok: false, error: "장소를 고를 수 없어요." };
  }

  const sub = asRecord(body.subscription);
  const keys = asRecord(sub?.keys);
  if (
    !sub ||
    typeof sub.endpoint !== "string" ||
    !sub.endpoint.startsWith("https://") ||
    !keys ||
    typeof keys.p256dh !== "string" ||
    typeof keys.auth !== "string" ||
    !keys.p256dh ||
    !keys.auth
  ) {
    return { ok: false, error: "알림을 받을 수 있는 기기가 아니에요." };
  }

  const visitAt = typeof body.visitAt === "string" ? new Date(body.visitAt) : new Date(NaN);
  if (Number.isNaN(visitAt.getTime())) {
    return { ok: false, error: "방문 시각을 확인해 주세요." };
  }
  if (visitAt.getTime() <= now.getTime()) {
    return { ok: false, error: "방문 시각은 지금 이후여야 해요." };
  }
  if (visitAt.getTime() > now.getTime() + MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000) {
    return { ok: false, error: "방문 시각은 31일 안으로 정해 주세요." };
  }

  return {
    ok: true,
    value: {
      subscription: { endpoint: sub.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
      areaCd,
      visitAt,
    },
  };
}
