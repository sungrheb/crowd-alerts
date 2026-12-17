import { describe, expect, it } from "vitest";
import { callDelaySeconds, isCollectionTime, runSlot } from "./schedule.ts";

describe("runSlot", () => {
  it("5분 구간 시작으로 내린다", () => {
    expect(runSlot(new Date("2026-12-17T05:02:31Z")).toISOString()).toBe("2026-12-17T05:00:00.000Z");
    expect(runSlot(new Date("2026-12-17T05:07:00Z")).toISOString()).toBe("2026-12-17T05:05:00.000Z");
    expect(runSlot(new Date("2026-12-17T05:04:59.999Z")).toISOString()).toBe("2026-12-17T05:00:00.000Z");
  });
});

describe("callDelaySeconds", () => {
  it("구간 시작부터 실제 호출까지 초를 반올림한다", () => {
    const slot = new Date("2026-12-17T05:00:00Z");
    expect(callDelaySeconds(slot, new Date("2026-12-17T05:02:20.4Z"))).toBe(140);
  });
});

describe("isCollectionTime", () => {
  it("서울 시각 01:00～04:59는 수집하지 않는다", () => {
    // 서울 01:02 = UTC 전날 16:02
    expect(isCollectionTime(new Date("2026-12-16T16:02:00Z"))).toBe(false);
    // 서울 04:57 = UTC 19:57
    expect(isCollectionTime(new Date("2026-12-16T19:57:00Z"))).toBe(false);
  });

  it("서울 05:02와 00:57은 수집한다", () => {
    expect(isCollectionTime(new Date("2026-12-16T20:02:00Z"))).toBe(true); // 서울 05:02
    expect(isCollectionTime(new Date("2026-12-16T15:57:00Z"))).toBe(true); // 서울 00:57
    expect(isCollectionTime(new Date("2026-12-17T04:02:00Z"))).toBe(true); // 서울 13:02
  });
});
