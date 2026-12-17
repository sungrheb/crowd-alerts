import { describe, expect, it } from "vitest";
import { buildRequestUrl, parseHolidays } from "./parse.ts";

const wrap = (item: unknown) => ({
  response: {
    header: { resultCode: "00", resultMsg: "NORMAL SERVICE." },
    body: { items: item === undefined ? "" : { item }, totalCount: 1 },
  },
});

describe("parseHolidays", () => {
  it("항목이 여러 개면 날짜와 이름을 ISO 날짜로 바꾼다", () => {
    const json = wrap([
      { dateName: "설날", isHoliday: "Y", locdate: 20270206 },
      { dateName: "대체공휴일(설날)", isHoliday: "Y", locdate: 20270208 },
    ]);
    expect(parseHolidays(json)).toEqual([
      { day: "2027-02-06", name: "설날" },
      { day: "2027-02-08", name: "대체공휴일(설날)" },
    ]);
  });

  it("항목이 하나면 배열이 아니라 객체로 온다", () => {
    const json = wrap({ dateName: "신정", isHoliday: "Y", locdate: 20270101 });
    expect(parseHolidays(json)).toEqual([{ day: "2027-01-01", name: "신정" }]);
  });

  it("공휴일이 없는 달은 items가 빈 문자열이다", () => {
    expect(parseHolidays(wrap(undefined))).toEqual([]);
  });

  it("쉬는 날이 아닌 기념일(isHoliday N)은 뺀다", () => {
    const json = wrap([
      { dateName: "국군의 날", isHoliday: "N", locdate: 20271001 },
      { dateName: "개천절", isHoliday: "Y", locdate: 20271003 },
    ]);
    expect(parseHolidays(json).map((h) => h.day)).toEqual(["2027-10-03"]);
  });

  it("정상 코드가 아니면 오류를 던지고, 메시지에 키가 들어가지 않는다", () => {
    const bad = { response: { header: { resultCode: "30", resultMsg: "SERVICE KEY IS NOT REGISTERED ERROR." } } };
    expect(() => parseHolidays(bad)).toThrow(/30/);
    expect(() => parseHolidays({})).toThrow();
  });
});

describe("buildRequestUrl", () => {
  it("디코딩 키와 인코딩 키 어느 쪽을 등록해도 같은 주소가 된다", () => {
    const decoded = "ab+cd/ef==";
    const encoded = encodeURIComponent(decoded);
    const a = buildRequestUrl(decoded, 2027, 2);
    const b = buildRequestUrl(encoded, 2027, 2);
    expect(a).toBe(b);
    expect(a).toContain("serviceKey=ab%2Bcd%2Fef%3D%3D");
    expect(a).toContain("solYear=2027");
    expect(a).toContain("solMonth=02");
    expect(a).toContain("_type=json");
  });
});
