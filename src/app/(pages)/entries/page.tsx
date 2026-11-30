// 2026-11-30 22:12 KST
// 지난 기록 화면의 라우트 진입점. EntriesView가 useSearchParams를 쓰므로
// Next.js 권장대로 Suspense로 감싼다(node_modules/next/dist/docs 참고).

import { Suspense } from "react";
import { EntriesView } from "./EntriesView";

export default function EntriesPage() {
  return (
    <Suspense
      fallback={
        <p role="status" aria-live="polite" className="text-base text-ink-soft">
          지난 기록을 불러오는 중입니다.
        </p>
      }
    >
      <EntriesView />
    </Suspense>
  );
}
