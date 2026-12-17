const HOUR_MS = 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * HOUR_MS;

export type DayGroup = "weekday" | "offday";
export type Level = "unknown" | "normal" | "busy" | "very_busy";

export const WATCH_HOURS_BEFORE = 3;
export const COOLDOWN_MINUTES = 60;
export const DAILY_LIMIT_PER_DEVICE = 3;
export const BUSY_RATIO = 0.8;
export const MAX_DATA_AGE_MINUTES = 15;

/** 서울 달력 날짜(YYYY-MM-DD). */
export function seoulDate(at: Date): string {
  return new Date(at.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 토·일·공휴일은 offday, 나머지는 weekday. */
export function dayGroup(date: string, holidays: Set<string>): DayGroup {
  const isoDow = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 일요일, 6 토요일
  return isoDow === 0 || isoDow === 6 || holidays.has(date) ? "offday" : "weekday";
}

/** 기준점 대비 현재 인구로 상태를 정한다. */
export function judgeLevel(current: number | null, baseline: number | null): Level {
  if (current == null || baseline == null || baseline <= 0) return "unknown";
  if (current > baseline) return "very_busy";
  if (current >= baseline * BUSY_RATIO) return "busy";
  return "normal";
}

/** 방문 3시간 전부터 방문 시각까지만 지켜본다. */
export function inWatchWindow(now: Date, visitAt: Date): boolean {
  const t = now.getTime();
  return t >= visitAt.getTime() - WATCH_HOURS_BEFORE * HOUR_MS && t <= visitAt.getTime();
}

export type AlertInput = {
  current: number | null;
  previous: number | null;
  baseline: number | null;
  now: Date;
  lastAlertAt: Date | null;
  alertsTodayForDevice: number;
  /** 현재값을 만든 스냅샷의 시각. */
  dataAt: Date | null;
};

export type AlertDecision =
  | { send: true }
  | { send: false; reason: "stale" | "night" | "no-baseline" | "not-consecutive" | "cooldown" | "daily-limit" };

/** 서울 01～04시는 승하차 자료가 없어 판정하지 않는다. */
function isNight(now: Date): boolean {
  const kstHour = new Date(now.getTime() + KST_OFFSET_MS).getUTCHours();
  return kstHour >= 1 && kstHour <= 4;
}

export function alertDecision(input: AlertInput): AlertDecision {
  if (isNight(input.now)) return { send: false, reason: "night" };
  if (!input.dataAt || input.now.getTime() - input.dataAt.getTime() > MAX_DATA_AGE_MINUTES * 60 * 1000) {
    return { send: false, reason: "stale" };
  }
  if (input.baseline == null || input.baseline <= 0) return { send: false, reason: "no-baseline" };
  const bothOver =
    input.current != null &&
    input.previous != null &&
    input.current > input.baseline &&
    input.previous > input.baseline;
  if (!bothOver) return { send: false, reason: "not-consecutive" };
  if (
    input.lastAlertAt &&
    input.now.getTime() - input.lastAlertAt.getTime() < COOLDOWN_MINUTES * 60 * 1000
  ) {
    return { send: false, reason: "cooldown" };
  }
  if (input.alertsTodayForDevice >= DAILY_LIMIT_PER_DEVICE) {
    return { send: false, reason: "daily-limit" };
  }
  return { send: true };
}
