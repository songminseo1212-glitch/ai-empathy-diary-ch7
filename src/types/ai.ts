// 2026-11-30 21:58 KST
// AI 모듈(src/lib/ai/)과 백엔드 사이의 함수 반환 타입. docs/API.md 5절과 일치해야 한다.
// 실제 analyzeDiaryEntry 구현은 2단계(ai-integration-specialist) 일이다.

import type { EmotionId } from "./emotion";

export interface AnalysisResult {
  status: "ok" | "failed";
  /** status가 "failed"면 null. */
  emotion: EmotionId | null;
  /** AI 메시지 또는 기본 위로 문구. 항상 값이 있다. */
  empathyMessage: string;
  /** 키워드 규칙과 AI 판단 중 하나라도 true면 true. */
  isCrisis: boolean;
  /** 실제로 응답한 모델 id. status가 "failed"면 null. */
  aiModel: string | null;
}
