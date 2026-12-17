import { Badge } from "@/components/ui/badge";
import type { Level } from "../../supabase/functions/_shared/alerts/judge.ts";

const VARIANT = {
  unknown: "outline",
  normal: "secondary",
  busy: "default",
  very_busy: "destructive",
} as const;

export function StatusBadge({ level, label }: { level: Level; label: string }) {
  return <Badge variant={VARIANT[level]}>{label}</Badge>;
}
