import { describe, expect, it } from "vitest";
import { describeStatus } from "./level";

describe("describeStatus", () => {
  it("기준점이 없으면 데이터 수집 중", () => {
    expect(describeStatus({ current: 900, baseline: null })).toEqual({
      level: "unknown",
      label: "데이터 수집 중",
      ratioText: null,
    });
  });
  it("비율을 퍼센트 문구로 만든다", () => {
    expect(describeStatus({ current: 820, baseline: 1000 })).toEqual({
      level: "busy",
      label: "혼잡",
      ratioText: "평소 최대의 82%",
    });
    expect(describeStatus({ current: 1100, baseline: 1000 }).label).toBe("매우 혼잡");
    expect(describeStatus({ current: 500, baseline: 1000 }).label).toBe("평소 범위");
  });
  it("현재 값이 없으면 데이터 수집 중", () => {
    expect(describeStatus({ current: null, baseline: 1000 }).label).toBe("데이터 수집 중");
  });
});
