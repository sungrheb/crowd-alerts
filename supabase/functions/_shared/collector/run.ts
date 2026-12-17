export const ANOMALY_FAILURE_THRESHOLD = 10;

export type RunResult<Row> = {
  rows: Row[];
  failedAreaCds: string[];
};

/** 한 회차에서 실패한 장소가 임계값을 넘으면 이상 회차다. */
export function isAnomalousRun(failedCount: number): boolean {
  return failedCount > ANOMALY_FAILURE_THRESHOLD;
}

/**
 * 모든 장소를 동시에 최대 `concurrency`개씩 수집한다.
 * 한 장소가 실패하면 즉시 한 번만 다시 시도하고, 그래도 실패하면 건너뛴다.
 * 사후 보충은 하지 않는다(과거값을 받을 수 없다).
 */
export async function runCollection<Row>(options: {
  areaCds: string[];
  fetchOne: (areaCd: string) => Promise<Row>;
  concurrency: number;
}): Promise<RunResult<Row>> {
  const { areaCds, fetchOne, concurrency } = options;
  const rows: Row[] = [];
  const failedAreaCds: string[] = [];
  let next = 0;

  async function attempt(areaCd: string): Promise<Row | null> {
    for (let tries = 0; tries < 2; tries++) {
      try {
        return await fetchOne(areaCd);
      } catch {
        // 첫 실패는 바로 한 번 더 시도한다.
      }
    }
    return null;
  }

  async function worker() {
    while (next < areaCds.length) {
      const areaCd = areaCds[next++];
      const row = await attempt(areaCd);
      if (row === null) failedAreaCds.push(areaCd);
      else rows.push(row);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, areaCds.length) }, worker));
  return { rows, failedAreaCds };
}
