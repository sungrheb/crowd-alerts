import { FIXED_NOTICE } from "../../supabase/functions/_shared/alerts/message.ts";

/** 수집 28일 차(2027-01-14)까지 판정 위에 보이는 안내. 기준선 방식으로 바꾸면 지운다. */
const ACCURACY_NOTICE_UNTIL = "2027-01-14";

export function AccuracyNotice({ today }: { today: string }) {
  if (today >= ACCURACY_NOTICE_UNTIL) return null;
  return (
    <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground" role="note">
      기준점이 쌓이는 중이라 정확하지 않을 수 있어요.
    </p>
  );
}

export function FixedNotice() {
  return <p className="text-xs text-muted-foreground">{FIXED_NOTICE}</p>;
}
