import Link from "next/link";
import { FixedNotice } from "./notices";

/** 모든 화면의 공통 틀: 머리글, 본문 폭과 여백, 고정 문구. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-lg font-semibold">
          붐빔 알리미
        </Link>
        <Link href="/plans" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          내 방문 예정
        </Link>
      </header>
      <main className="flex flex-1 flex-col gap-4">{children}</main>
      <footer className="border-t pt-4">
        <FixedNotice />
      </footer>
    </div>
  );
}
