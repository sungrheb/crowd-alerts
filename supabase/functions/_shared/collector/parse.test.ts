import { describe, expect, it } from "vitest";
import fixture from "./fixtures/gwanghwamun.json";
import { parseCityData } from "./parse.ts";

describe("parseCityData", () => {
  it("장소 코드, 인구, 혼잡도, 인구 시각을 뽑는다", () => {
    const row = parseCityData(fixture);
    expect(row.area_cd).toBe("POI009");
    expect(row.pop_min).toBe(42000);
    expect(row.pop_max).toBe(44000);
    expect(row.congest_lvl).toBe(2); // 보통
    // PPLTN_TIME은 서울 시각(KST)이다.
    expect(row.ppltn_time).toBe("2026-12-17T13:10:00+09:00");
    expect(row.replace_yn).toBe(false);
  });

  it("지하철 당일 누적과 최근 30·10·5분 승하차 범위를 숫자로 뽑는다", () => {
    const row = parseCityData(fixture);
    expect(row.sub_stn_cnt).toBe(4);
    expect(row.sub_acml_on_min).toBe(19900);
    expect(row.sub_acml_off_max).toBe(108100);
    expect(row.sub_30m_off_min).toBe(3300);
    expect(row.sub_10m_off_min).toBe(950);
    expect(row.sub_10m_off_max).toBe(1000);
    expect(row.sub_5m_on_min).toBe(300);
    expect(row.sub_5m_off_max).toBe(600);
  });

  it("버스 필드도 같은 방식으로 뽑는다", () => {
    const row = parseCityData(fixture);
    expect(row.bus_stn_cnt).toBe(41);
    expect(row.bus_acml_on_min).toBe(9100);
    expect(row.bus_10m_on_max).toBe(300);
    expect(row.bus_5m_off_min).toBe(100);
  });

  it("승하차 블록이 없으면 해당 필드를 null로 둔다", () => {
    const noTransit = {
      ...fixture,
      CITYDATA: { ...fixture.CITYDATA, LIVE_SUB_PPLTN: undefined, LIVE_BUS_PPLTN: undefined },
    };
    const row = parseCityData(noTransit);
    expect(row.sub_stn_cnt).toBeNull();
    expect(row.sub_10m_off_min).toBeNull();
    expect(row.bus_stn_cnt).toBeNull();
    expect(row.pop_min).toBe(42000);
  });

  it("알 수 없는 혼잡도 문구는 null이다", () => {
    const odd = JSON.parse(JSON.stringify(fixture));
    odd.CITYDATA.LIVE_PPLTN_STTS[0].AREA_CONGEST_LVL = "";
    expect(parseCityData(odd).congest_lvl).toBeNull();
  });

  it("혼잡도 4단계를 1～4로 바꾼다", () => {
    const levels: Record<string, number> = { 여유: 1, 보통: 2, "약간 붐빔": 3, 붐빔: 4 };
    for (const [text, code] of Object.entries(levels)) {
      const j = JSON.parse(JSON.stringify(fixture));
      j.CITYDATA.LIVE_PPLTN_STTS[0].AREA_CONGEST_LVL = text;
      expect(parseCityData(j).congest_lvl).toBe(code);
    }
  });

  it("정상이 아닌 응답은 오류를 던진다", () => {
    expect(() => parseCityData({ RESULT: { "RESULT.CODE": "ERROR-337" } })).toThrow(/ERROR-337/);
    expect(() => parseCityData({})).toThrow();
  });

  it("smallint 열에 들어가는 최근 30·10·5분 값은 32,767로 제한하고 당일 누적은 그대로 둔다", () => {
    const big = JSON.parse(JSON.stringify(fixture));
    big.CITYDATA.LIVE_SUB_PPLTN.SUB_30WTHN_GTOFF_PPLTN_MAX = "48000";
    big.CITYDATA.LIVE_BUS_PPLTN.BUS_5WTHN_GTON_PPLTN_MIN = "40000";
    big.CITYDATA.LIVE_SUB_PPLTN.SUB_ACML_GTOFF_PPLTN_MAX = "250000";
    const row = parseCityData(big);
    expect(row.sub_30m_off_max).toBe(32767);
    expect(row.bus_5m_on_min).toBe(32767);
    expect(row.sub_acml_off_max).toBe(250000);
  });
});
