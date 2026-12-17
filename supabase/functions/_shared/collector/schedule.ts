const FIVE_MINUTES_MS = 5 * 60 * 1000;
const KST_OFFSET_HOURS = 9;

/** 호출 시각이 속한 5분 구간의 시작(UTC)을 돌려준다. 스냅샷의 기준 시각으로 쓴다. */
export function runSlot(now: Date): Date {
  return new Date(Math.floor(now.getTime() / FIVE_MINUTES_MS) * FIVE_MINUTES_MS);
}

/** 구간 시작부터 실제 호출까지 걸린 초. */
export function callDelaySeconds(slot: Date, calledAt: Date): number {
  return Math.round((calledAt.getTime() - slot.getTime()) / 1000);
}

/** 서울 시각 01:00～04:59는 승하차를 제공하지 않으므로 수집하지 않는다. */
export function isCollectionTime(now: Date): boolean {
  const kstHour = (now.getUTCHours() + KST_OFFSET_HOURS) % 24;
  return !(kstHour >= 1 && kstHour <= 4);
}
