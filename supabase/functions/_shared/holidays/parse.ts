export type Holiday = { day: string; name: string };

type Json = Record<string, unknown>;

const BASE_URL = "http://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo";

/** 공공데이터포털 키는 디코딩 형태와 인코딩 형태가 있다. 어느 쪽이든 같은 주소가 되게 한다. */
export function buildRequestUrl(serviceKey: string, year: number, month: number): string {
  let decoded = serviceKey;
  try {
    decoded = decodeURIComponent(serviceKey);
  } catch {
    // 이미 디코딩된 키에 % 가 들어 있는 경우는 그대로 쓴다.
  }
  const mm = String(month).padStart(2, "0");
  return `${BASE_URL}?serviceKey=${encodeURIComponent(decoded)}&solYear=${year}&solMonth=${mm}&numOfRows=50&_type=json`;
}

function toIsoDate(locdate: unknown): string {
  const s = String(locdate);
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

/** 특일정보 getRestDeInfo 응답에서 쉬는 날만 뽑는다. 정상 코드가 아니면 던진다. */
export function parseHolidays(json: unknown): Holiday[] {
  const response = ((json ?? {}) as Json).response as Json | undefined;
  const header = response?.header as Json | undefined;
  const code = header?.resultCode;
  if (code !== "00") {
    throw new Error(`특일정보 응답이 정상이 아닙니다: ${String(code ?? "header 없음")} ${String(header?.resultMsg ?? "")}`.trim());
  }

  const items = (response?.body as Json | undefined)?.items;
  const raw = items && typeof items === "object" ? (items as Json).item : undefined;
  const list = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];

  return (list as Json[])
    .filter((item) => item.isHoliday === "Y")
    .map((item) => ({ day: toIsoDate(item.locdate), name: String(item.dateName) }));
}
