// 2026-11-30 22:12 KST
// 화면 전체에서 재사용하는 버튼 스타일. src/styles/README.md에서 정한 색과
// 모서리 둥글기 값만 쓴다(새 색을 추가하지 않는다).

export const primaryButtonClass =
  "inline-flex items-center justify-center rounded-control bg-accent-strong px-5 py-2.5 text-base font-medium text-accent-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong disabled:cursor-not-allowed disabled:opacity-60";

export const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-control border border-border bg-paper px-5 py-2.5 text-base font-medium text-accent-strong transition hover:bg-paper-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong disabled:cursor-not-allowed disabled:opacity-60";

// paper 배경 + crisis-text 글자(8.49:1, src/styles/README.md에 이미 있는 조합)만
// 쓰기 때문에 새로 계산해 더할 색 조합이 없다.
export const dangerButtonClass =
  "inline-flex items-center justify-center rounded-control border-2 border-crisis-text bg-paper px-5 py-2.5 text-base font-medium text-crisis-text transition hover:bg-crisis-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong disabled:cursor-not-allowed disabled:opacity-60";
