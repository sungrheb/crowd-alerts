"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function PlanForm({ areaCd, areaNm }: { areaCd: string; areaNm: string }) {
  const router = useRouter();
  const [visitAt, setVisitAt] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!visitAt) return setError("방문 시각을 골라 주세요.");
    if (!pushSupported()) {
      return setError("이 브라우저는 알림을 받을 수 없어요. 안드로이드 크롬에서 열어 주세요.");
    }
    setState("saving");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("idle");
        return setError("알림을 허용해야 방문 예정을 등록할 수 있어요. 브라우저 설정에서 알림을 허용해 주세요.");
      }
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
        }));
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          areaCd,
          visitAt: new Date(visitAt).toISOString(),
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setState("idle");
        return setError(body?.error ?? "등록하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }
      setState("done");
      router.refresh();
    } catch {
      setState("idle");
      setError("등록하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="rounded-lg border px-3 py-3 text-sm">
        {areaNm} 방문 예정을 등록했어요. 방문 3시간 전부터 지켜보다가 평소 최대보다 사람이 많이 몰리면 알려 드릴게요.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border p-4">
      <h2 className="font-semibold">이곳에 갈 예정이에요</h2>
      <div className="flex flex-col gap-2">
        <Label htmlFor="visit-at">방문 시각</Label>
        <Input id="visit-at" type="datetime-local" value={visitAt} onChange={(e) => setVisitAt(e.target.value)} />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={state === "saving"}>
        {state === "saving" ? "등록하는 중" : "방문 예정 등록하고 알림 받기"}
      </Button>
    </form>
  );
}
