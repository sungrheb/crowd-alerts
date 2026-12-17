import { describe, expect, it } from "vitest";
import {
  alertDecision,
  dayGroup,
  inWatchWindow,
  judgeLevel,
  seoulDate,
} from "./judge.ts";

describe("dayGroup", () => {
  it("평일은 weekday", () => {
    expect(dayGroup("2026-12-17", new Set())).toBe("weekday");
  });
  it("토요일과 일요일은 offday", () => {
    expect(dayGroup("2026-12-19", new Set())).toBe("offday");
    expect(dayGroup("2026-12-20", new Set())).toBe("offday");
  });
  it("공휴일은 평일이어도 offday", () => {
    expect(dayGroup("2026-12-25", new Set(["2026-12-25"]))).toBe("offday");
  });
});

describe("seoulDate", () => {
  it("UTC 15시 이후는 서울 기준 다음 날이다", () => {
    expect(seoulDate(new Date("2026-12-17T15:30:00Z"))).toBe("2026-12-18");
    expect(seoulDate(new Date("2026-12-17T14:59:00Z"))).toBe("2026-12-17");
  });
});

describe("judgeLevel", () => {
  it("기준점이 없으면 판정 불가", () => {
    expect(judgeLevel(1000, null)).toBe("unknown");
    expect(judgeLevel(1000, 0)).toBe("unknown");
  });
  it("현재 값이 없으면 판정 불가", () => {
    expect(judgeLevel(null, 1000)).toBe("unknown");
  });
  it("80% 미만은 평소 범위", () => {
    expect(judgeLevel(799, 1000)).toBe("normal");
  });
  it("80% 이상 100% 이하는 혼잡", () => {
    expect(judgeLevel(800, 1000)).toBe("busy");
    expect(judgeLevel(1000, 1000)).toBe("busy");
  });
  it("100%를 넘으면 매우 혼잡", () => {
    expect(judgeLevel(1001, 1000)).toBe("very_busy");
  });
});

describe("inWatchWindow", () => {
  const visit = new Date("2026-12-18T12:00:00+09:00");
  it("방문 3시간 전부터 방문 시각까지", () => {
    expect(inWatchWindow(new Date("2026-12-18T09:00:00+09:00"), visit)).toBe(true);
    expect(inWatchWindow(new Date("2026-12-18T12:00:00+09:00"), visit)).toBe(true);
  });
  it("그 밖에는 아니다", () => {
    expect(inWatchWindow(new Date("2026-12-18T08:59:00+09:00"), visit)).toBe(false);
    expect(inWatchWindow(new Date("2026-12-18T12:01:00+09:00"), visit)).toBe(false);
  });
});

describe("alertDecision", () => {
  const now = new Date("2026-12-18T10:00:00+09:00");
  const base = {
    current: 1200,
    previous: 1100,
    baseline: 1000,
    now,
    lastAlertAt: null as Date | null,
    alertsTodayForDevice: 0,
    dataAt: new Date("2026-12-18T09:55:00+09:00") as Date | null,
  };
  it("2회 연속 기준점 초과이면 보낸다", () => {
    expect(alertDecision(base)).toEqual({ send: true });
  });
  it("이전 값이 기준점 이하이면 보내지 않는다", () => {
    expect(alertDecision({ ...base, previous: 1000 })).toEqual({ send: false, reason: "not-consecutive" });
  });
  it("이전 값이 없으면 보내지 않는다", () => {
    expect(alertDecision({ ...base, previous: null })).toEqual({ send: false, reason: "not-consecutive" });
  });
  it("기준점이 없으면 보내지 않는다", () => {
    expect(alertDecision({ ...base, baseline: null })).toEqual({ send: false, reason: "no-baseline" });
  });
  it("60분 안에 보낸 적이 있으면 보내지 않는다", () => {
    const last = new Date("2026-12-18T09:01:00+09:00");
    expect(alertDecision({ ...base, lastAlertAt: last })).toEqual({ send: false, reason: "cooldown" });
  });
  it("60분이 지났으면 다시 보낸다", () => {
    const last = new Date("2026-12-18T09:00:00+09:00");
    expect(alertDecision({ ...base, lastAlertAt: last })).toEqual({ send: true });
  });
  it("기기가 오늘 3건을 받았으면 보내지 않는다", () => {
    expect(alertDecision({ ...base, alertsTodayForDevice: 3 })).toEqual({ send: false, reason: "daily-limit" });
    expect(alertDecision({ ...base, alertsTodayForDevice: 2 })).toEqual({ send: true });
  });
  it("자료가 15분보다 오래됐거나 없으면 보내지 않는다", () => {
    const old = new Date("2026-12-18T09:44:00+09:00");
    expect(alertDecision({ ...base, dataAt: old })).toEqual({ send: false, reason: "stale" });
    expect(alertDecision({ ...base, dataAt: null })).toEqual({ send: false, reason: "stale" });
    expect(alertDecision({ ...base, dataAt: new Date("2026-12-18T09:45:00+09:00") })).toEqual({ send: true });
  });
  it("서울 01～04시에는 보내지 않는다", () => {
    const night = new Date("2026-12-18T02:00:00+09:00");
    expect(alertDecision({ ...base, now: night })).toEqual({ send: false, reason: "night" });
  });
});
