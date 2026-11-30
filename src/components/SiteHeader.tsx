// 2026-11-30 21:55 KST
// 모든 화면 위쪽에 보이는 공통 머리글. 앱 이름을 보여 준다.

import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-2xl items-center px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="font-serif text-xl font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong sm:text-2xl"
        >
          AI 공감 다이어리
        </Link>
      </div>
    </header>
  );
}
