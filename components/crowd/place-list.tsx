"use client";

import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "./status-badge";
import type { Level } from "../../supabase/functions/_shared/alerts/judge.ts";

export type PlaceRow = {
  areaCd: string;
  areaNm: string;
  category: string;
  level: Level;
  label: string;
  ratioText: string | null;
};

export function PlaceList({ places }: { places: PlaceRow[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim();
  const shown = q ? places.filter((p) => p.areaNm.includes(q)) : places;

  return (
    <section className="flex flex-col gap-3">
      <Input
        type="search"
        placeholder="장소 이름 검색"
        aria-label="장소 이름 검색"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">찾는 장소가 없어요.</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {shown.map((p) => (
            <li key={p.areaCd}>
              <Link href={`/places/${p.areaCd}`} className="flex items-center justify-between gap-3 px-3 py-3 hover:bg-muted">
                <span className="flex flex-col">
                  <span className="font-medium">{p.areaNm}</span>
                  <span className="text-xs text-muted-foreground">{p.ratioText ?? p.category}</span>
                </span>
                <StatusBadge level={p.level} label={p.label} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
