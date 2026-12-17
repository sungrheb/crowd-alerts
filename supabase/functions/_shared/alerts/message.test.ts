import { describe, expect, it } from "vitest";
import { alertMessage, FIXED_NOTICE, FORBIDDEN_WORDS } from "./message.ts";

describe("alertMessage", () => {
  const m = alertMessage({ areaNm: "강남역", ratio: 1.18, areaCd: "POI014" });

  it("장소 이름과 기준점 대비 비율이 들어간다", () => {
    expect(m.title).toContain("강남역");
    expect(m.body).toContain("118%");
  });
  it("데이터 지연과 출발 판단 문장이 들어간다", () => {
    expect(m.body).toContain("10～30분");
    expect(m.body).toContain("출발");
  });
  it("공식 재난 정보가 아니라는 문구가 들어간다", () => {
    expect(m.body).toContain("공식 재난 정보가 아닙니다");
    expect(FIXED_NOTICE).toContain("공식 재난 정보가 아닙니다");
  });
  it("누르면 그 장소의 상세로 간다", () => {
    expect(m.url).toBe("/places/POI014");
  });
  it("금지 표현이 없다", () => {
    const text = `${m.title} ${m.body} ${FIXED_NOTICE}`;
    for (const word of FORBIDDEN_WORDS) expect(text).not.toContain(word);
  });
});
