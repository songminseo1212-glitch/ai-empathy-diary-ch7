// 2026-11-30 21:55 KST
// 키보드 사용자를 위한 "본문으로 건너뛰기" 링크. 평소에는 화면에 보이지 않고,
// Tab으로 포커스를 받으면 나타난다.

export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-control focus:bg-accent-strong focus:px-4 focus:py-2 focus:text-accent-foreground focus:outline-2 focus:outline-offset-2 focus:outline-accent-strong"
    >
      본문으로 건너뛰기
    </a>
  );
}
