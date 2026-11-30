// 2026-11-30 21:55 KST
// 모든 화면 위쪽에 보이는 공통 머리글. 앱 이름을 보여 준다.

import Link from "next/link";

const navLinkClassName =
  "text-sm font-medium text-ink-soft underline-offset-2 hover:text-accent-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong sm:text-base";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="font-serif text-xl font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong sm:text-2xl"
        >
          AI 공감 다이어리
        </Link>
        <nav aria-label="주요 메뉴">
          <ul className="flex flex-wrap items-center gap-4">
            <li>
              <Link href="/write" className={navLinkClassName}>
                일기 쓰기
              </Link>
            </li>
            <li>
              <Link href="/entries" className={navLinkClassName}>
                지난 기록
              </Link>
            </li>
            <li>
              <Link href="/" className={navLinkClassName}>
                로그아웃
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
