/** 모든 화면과 알림에 들어가는 고정 문구. */
export const FIXED_NOTICE =
  "공식 재난 정보가 아닙니다. 서울시 공공데이터를 바탕으로 하며 10～30분 늦을 수 있습니다. 알림이 없어도 안전을 뜻하지 않습니다. 위급하면 112, 119에 연락하세요.";

/** 공식 단계 이름처럼 보이거나 안전을 보증하는 표현. 알림과 화면 문구에 쓰지 않는다. */
export const FORBIDDEN_WORDS = ["경보", "긴급", "대피", "[서울시]", "안전합니다", "관심", "주의", "경계", "심각"];

export type AlertMessage = { title: string; body: string; url: string };

export function alertMessage(input: { areaNm: string; areaCd: string; ratio: number }): AlertMessage {
  const percent = Math.round(input.ratio * 100);
  return {
    title: `${input.areaNm}에 평소보다 사람이 많이 몰리고 있어요`,
    body:
      `평소 최대의 ${percent}% 수준입니다(데이터는 10～30분 늦어요). ` +
      `출발 시각을 늦추거나 근처 다른 곳을 고려해 보세요. 공식 재난 정보가 아닙니다.`,
    url: `/places/${input.areaCd}`,
  };
}
