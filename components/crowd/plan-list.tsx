"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export type PlanItem = { id: string; areaCd: string; areaNm: string; visitAt: string };

const formatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function PlanList({ plans }: { plans: PlanItem[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function remove(id: string) {
    setError(null);
    setBusyId(id);
    const response = await fetch(`/api/plans/${id}`, { method: "DELETE" });
    setBusyId(null);
    if (!response.ok) return setError("지우지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    router.refresh();
  }

  if (plans.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-muted-foreground">등록한 방문 예정이 없어요.</p>
        <Button render={<Link href="/" />}>장소 고르러 가기</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col divide-y rounded-lg border">
        {plans.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-3">
            <Link href={`/places/${p.areaCd}`} className="flex flex-col">
              <span className="font-medium">{p.areaNm}</span>
              <span className="text-xs text-muted-foreground">{formatter.format(new Date(p.visitAt))}</span>
            </Link>
            <Button variant="outline" size="sm" disabled={busyId === p.id} onClick={() => remove(p.id)}>
              삭제
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
