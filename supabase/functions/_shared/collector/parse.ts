export type SnapshotFields = {
  area_cd: string;
  sub_stn_cnt: number | null;
  bus_stn_cnt: number | null;
  pop_min: number | null;
  pop_max: number | null;
  congest_lvl: number | null;
  ppltn_time: string | null;
  replace_yn: boolean | null;
  sub_acml_on_min: number | null;
  sub_acml_on_max: number | null;
  sub_acml_off_min: number | null;
  sub_acml_off_max: number | null;
  sub_30m_on_min: number | null;
  sub_30m_on_max: number | null;
  sub_30m_off_min: number | null;
  sub_30m_off_max: number | null;
  sub_10m_on_min: number | null;
  sub_10m_on_max: number | null;
  sub_10m_off_min: number | null;
  sub_10m_off_max: number | null;
  sub_5m_on_min: number | null;
  sub_5m_on_max: number | null;
  sub_5m_off_min: number | null;
  sub_5m_off_max: number | null;
  bus_acml_on_min: number | null;
  bus_acml_on_max: number | null;
  bus_acml_off_min: number | null;
  bus_acml_off_max: number | null;
  bus_30m_on_min: number | null;
  bus_30m_on_max: number | null;
  bus_30m_off_min: number | null;
  bus_30m_off_max: number | null;
  bus_10m_on_min: number | null;
  bus_10m_on_max: number | null;
  bus_10m_off_min: number | null;
  bus_10m_off_max: number | null;
  bus_5m_on_min: number | null;
  bus_5m_on_max: number | null;
  bus_5m_off_min: number | null;
  bus_5m_off_max: number | null;
};

const CONGEST_LEVELS: Record<string, number> = {
  여유: 1,
  보통: 2,
  "약간 붐빔": 3,
  붐빔: 4,
};

type Json = Record<string, unknown>;

const FIELD_MAP: ReadonlyArray<readonly [keyof SnapshotFields, string, "SUB" | "BUS"]> = [
  ["sub_acml_on_min", "SUB_ACML_GTON_PPLTN_MIN", "SUB"],
  ["sub_acml_on_max", "SUB_ACML_GTON_PPLTN_MAX", "SUB"],
  ["sub_acml_off_min", "SUB_ACML_GTOFF_PPLTN_MIN", "SUB"],
  ["sub_acml_off_max", "SUB_ACML_GTOFF_PPLTN_MAX", "SUB"],
  ["sub_30m_on_min", "SUB_30WTHN_GTON_PPLTN_MIN", "SUB"],
  ["sub_30m_on_max", "SUB_30WTHN_GTON_PPLTN_MAX", "SUB"],
  ["sub_30m_off_min", "SUB_30WTHN_GTOFF_PPLTN_MIN", "SUB"],
  ["sub_30m_off_max", "SUB_30WTHN_GTOFF_PPLTN_MAX", "SUB"],
  ["sub_10m_on_min", "SUB_10WTHN_GTON_PPLTN_MIN", "SUB"],
  ["sub_10m_on_max", "SUB_10WTHN_GTON_PPLTN_MAX", "SUB"],
  ["sub_10m_off_min", "SUB_10WTHN_GTOFF_PPLTN_MIN", "SUB"],
  ["sub_10m_off_max", "SUB_10WTHN_GTOFF_PPLTN_MAX", "SUB"],
  ["sub_5m_on_min", "SUB_5WTHN_GTON_PPLTN_MIN", "SUB"],
  ["sub_5m_on_max", "SUB_5WTHN_GTON_PPLTN_MAX", "SUB"],
  ["sub_5m_off_min", "SUB_5WTHN_GTOFF_PPLTN_MIN", "SUB"],
  ["sub_5m_off_max", "SUB_5WTHN_GTOFF_PPLTN_MAX", "SUB"],
  ["bus_acml_on_min", "BUS_ACML_GTON_PPLTN_MIN", "BUS"],
  ["bus_acml_on_max", "BUS_ACML_GTON_PPLTN_MAX", "BUS"],
  ["bus_acml_off_min", "BUS_ACML_GTOFF_PPLTN_MIN", "BUS"],
  ["bus_acml_off_max", "BUS_ACML_GTOFF_PPLTN_MAX", "BUS"],
  ["bus_30m_on_min", "BUS_30WTHN_GTON_PPLTN_MIN", "BUS"],
  ["bus_30m_on_max", "BUS_30WTHN_GTON_PPLTN_MAX", "BUS"],
  ["bus_30m_off_min", "BUS_30WTHN_GTOFF_PPLTN_MIN", "BUS"],
  ["bus_30m_off_max", "BUS_30WTHN_GTOFF_PPLTN_MAX", "BUS"],
  ["bus_10m_on_min", "BUS_10WTHN_GTON_PPLTN_MIN", "BUS"],
  ["bus_10m_on_max", "BUS_10WTHN_GTON_PPLTN_MAX", "BUS"],
  ["bus_10m_off_min", "BUS_10WTHN_GTOFF_PPLTN_MIN", "BUS"],
  ["bus_10m_off_max", "BUS_10WTHN_GTOFF_PPLTN_MAX", "BUS"],
  ["bus_5m_on_min", "BUS_5WTHN_GTON_PPLTN_MIN", "BUS"],
  ["bus_5m_on_max", "BUS_5WTHN_GTON_PPLTN_MAX", "BUS"],
  ["bus_5m_off_min", "BUS_5WTHN_GTOFF_PPLTN_MIN", "BUS"],
  ["bus_5m_off_max", "BUS_5WTHN_GTOFF_PPLTN_MAX", "BUS"],
];

const SMALLINT_MAX = 32767;

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** 서울 시각 "2026-12-17 13:10"을 오프셋이 붙은 ISO 문자열로 바꾼다. */
function kstToIso(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/);
  return match ? `${match[1]}T${match[2]}:00+09:00` : null;
}

/** 도시데이터 한 장소의 JSON 응답에서 저장할 필드만 뽑는다. 정상 응답이 아니면 던진다. */
export function parseCityData(json: unknown): SnapshotFields {
  const root = (json ?? {}) as Json;
  const code = (root.RESULT as Json | undefined)?.["RESULT.CODE"];
  const city = root.CITYDATA as Json | undefined;
  if (code !== "INFO-000" || !city) {
    throw new Error(`citydata 응답이 정상이 아닙니다: ${String(code ?? "RESULT 없음")}`);
  }

  const ppltn = ((city.LIVE_PPLTN_STTS as Json[] | undefined) ?? [])[0] ?? {};
  const sub = city.LIVE_SUB_PPLTN as Json | undefined;
  const bus = city.LIVE_BUS_PPLTN as Json | undefined;

  const row = {
    area_cd: String(city.AREA_CD),
    sub_stn_cnt: toNumber(sub?.SUB_STN_CNT),
    bus_stn_cnt: toNumber(bus?.BUS_STN_CNT),
    pop_min: toNumber(ppltn.AREA_PPLTN_MIN),
    pop_max: toNumber(ppltn.AREA_PPLTN_MAX),
    congest_lvl: CONGEST_LEVELS[String(ppltn.AREA_CONGEST_LVL ?? "")] ?? null,
    ppltn_time: kstToIso(ppltn.PPLTN_TIME),
    replace_yn: ppltn.REPLACE_YN === undefined ? null : ppltn.REPLACE_YN === "Y",
  } as SnapshotFields;

  for (const [field, source, mode] of FIELD_MAP) {
    const block = mode === "SUB" ? sub : bus;
    const value = toNumber(block?.[source]);
    // 최근 30·10·5분 열은 smallint라서, 넘치면 한 장소 때문에 회차 전체가 저장되지 않는다. 당일 누적(acml)은 integer다.
    const isSmallint = !String(field).includes("_acml_");
    (row[field] as number | null) = value !== null && isSmallint ? Math.min(value, SMALLINT_MAX) : value;
  }
  return row;
}
