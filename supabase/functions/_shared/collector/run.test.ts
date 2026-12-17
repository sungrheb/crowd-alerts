import { describe, expect, it, vi } from "vitest";
import { ANOMALY_FAILURE_THRESHOLD, isAnomalousRun, runCollection } from "./run.ts";

const codes = (n: number) => Array.from({ length: n }, (_, i) => `POI${String(i + 1).padStart(3, "0")}`);

describe("runCollection", () => {
  it("모든 장소가 성공하면 장소마다 한 행을 돌려준다", async () => {
    const fetchOne = vi.fn(async (areaCd: string) => ({ area_cd: areaCd }));
    const result = await runCollection({ areaCds: codes(25), fetchOne, concurrency: 10 });
    expect(result.rows).toHaveLength(25);
    expect(result.failedAreaCds).toEqual([]);
    expect(fetchOne).toHaveBeenCalledTimes(25);
  });

  it("동시에 보내는 요청은 concurrency를 넘지 않는다", async () => {
    let active = 0;
    let peak = 0;
    const fetchOne = async (areaCd: string) => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return { area_cd: areaCd };
    };
    await runCollection({ areaCds: codes(40), fetchOne, concurrency: 10 });
    expect(peak).toBeLessThanOrEqual(10);
    expect(peak).toBeGreaterThan(1);
  });

  it("한 번 실패하면 즉시 한 번만 다시 시도한다", async () => {
    const calls: Record<string, number> = {};
    const fetchOne = async (areaCd: string) => {
      calls[areaCd] = (calls[areaCd] ?? 0) + 1;
      if (areaCd === "POI002" && calls[areaCd] === 1) throw new Error("timeout");
      return { area_cd: areaCd };
    };
    const result = await runCollection({ areaCds: codes(3), fetchOne, concurrency: 2 });
    expect(result.failedAreaCds).toEqual([]);
    expect(calls["POI002"]).toBe(2);
    expect(result.rows).toHaveLength(3);
  });

  it("두 번 다 실패하면 건너뛰고 실패 목록에 남기며 세 번째 시도는 하지 않는다", async () => {
    const calls: Record<string, number> = {};
    const fetchOne = async (areaCd: string) => {
      calls[areaCd] = (calls[areaCd] ?? 0) + 1;
      if (areaCd === "POI002") throw new Error("down");
      return { area_cd: areaCd };
    };
    const result = await runCollection({ areaCds: codes(3), fetchOne, concurrency: 2 });
    expect(result.failedAreaCds).toEqual(["POI002"]);
    expect(result.rows.map((r) => r.area_cd).sort()).toEqual(["POI001", "POI003"]);
    expect(calls["POI002"]).toBe(2);
  });
});

describe("isAnomalousRun", () => {
  it("실패가 10곳을 넘을 때만 이상 회차다", () => {
    expect(ANOMALY_FAILURE_THRESHOLD).toBe(10);
    expect(isAnomalousRun(10)).toBe(false);
    expect(isAnomalousRun(11)).toBe(true);
    expect(isAnomalousRun(0)).toBe(false);
  });
});
