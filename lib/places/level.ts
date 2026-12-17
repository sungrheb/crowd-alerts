import { judgeLevel, type Level } from "../../supabase/functions/_shared/alerts/judge.ts";

export type StatusView = { level: Level; label: string; ratioText: string | null };

const LABELS: Record<Level, string> = {
  unknown: "데이터 수집 중",
  normal: "평소 범위",
  busy: "혼잡",
  very_busy: "매우 혼잡",
};

/** 현재 인구와 기준점으로 화면에 보일 상태와 비율 문구를 만든다. */
export function describeStatus(input: { current: number | null; baseline: number | null }): StatusView {
  const level = judgeLevel(input.current, input.baseline);
  const ratioText =
    level === "unknown" ? null : `평소 최대의 ${Math.round((input.current! / input.baseline!) * 100)}%`;
  return { level, label: LABELS[level], ratioText };
}
