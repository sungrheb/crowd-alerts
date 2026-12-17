import { describe, expect, it } from "vitest";
import { MAX_PLANS_PER_DEVICE, validatePlanRequest } from "./validate";

const now = new Date("2026-12-18T10:00:00+09:00");
const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "p", auth: "a" },
};

describe("validatePlanRequest", () => {
  it("올바른 요청은 통과한다", () => {
    const result = validatePlanRequest(
      { subscription, areaCd: "POI014", visitAt: "2026-12-18T15:00:00+09:00" },
      now,
    );
    expect(result).toEqual({
      ok: true,
      value: { subscription, areaCd: "POI014", visitAt: new Date("2026-12-18T15:00:00+09:00") },
    });
  });
  it("지난 시각은 거절한다", () => {
    const result = validatePlanRequest(
      { subscription, areaCd: "POI014", visitAt: "2026-12-18T09:00:00+09:00" },
      now,
    );
    expect(result).toEqual({ ok: false, error: "방문 시각은 지금 이후여야 해요." });
  });
  it("31일보다 먼 시각은 거절한다", () => {
    const result = validatePlanRequest(
      { subscription, areaCd: "POI014", visitAt: "2027-02-01T10:00:00+09:00" },
      now,
    );
    expect(result.ok).toBe(false);
  });
  it("장소 코드 형식이 틀리면 거절한다", () => {
    const result = validatePlanRequest(
      { subscription, areaCd: "x'; drop", visitAt: "2026-12-18T15:00:00+09:00" },
      now,
    );
    expect(result).toEqual({ ok: false, error: "장소를 고를 수 없어요." });
  });
  it("푸시 구독이 없거나 형식이 틀리면 거절한다", () => {
    expect(
      validatePlanRequest({ areaCd: "POI014", visitAt: "2026-12-18T15:00:00+09:00" }, now).ok,
    ).toBe(false);
    expect(
      validatePlanRequest(
        { subscription: { endpoint: "http://insecure", keys: { p256dh: "p", auth: "a" } }, areaCd: "POI014", visitAt: "2026-12-18T15:00:00+09:00" },
        now,
      ).ok,
    ).toBe(false);
  });
  it("방문 시각이 날짜가 아니면 거절한다", () => {
    expect(validatePlanRequest({ subscription, areaCd: "POI014", visitAt: "내일" }, now).ok).toBe(false);
  });
  it("기기당 최대 5건", () => {
    expect(MAX_PLANS_PER_DEVICE).toBe(5);
  });
});
