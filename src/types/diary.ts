// 2026-11-30 21:58 KST
// 일기 관련 공용 타입. docs/API.md 4절과 일치해야 한다.

import type { EmotionId } from "./emotion";
import type { CrisisContact } from "./crisis";

export type AnalysisStatus = "ok" | "failed";

/** 일기 쓰기, 목록 조회, 단건 조회, 재분석 응답에서 공통으로 쓰는 모양. */
export interface DiaryEntry {
  id: string;
  content: string;
  emotion: EmotionId | null;
  empathyMessage: string;
  isCrisis: boolean;
  /** isCrisis가 true일 때만 값이 있고, 그 외에는 null이다. */
  crisisContacts: CrisisContact[] | null;
  analysisStatus: AnalysisStatus;
  aiModel: string | null;
  /** ISO 8601 문자열(UTC). */
  createdAt: string;
}

/** POST /api/diary 요청 본문. */
export interface CreateDiaryRequest {
  /** 1자 이상 200자 이하(공백 포함), 공백만 있는 문자열은 허용하지 않는다. */
  content: string;
}

/** GET /api/diary 쿼리 파라미터. */
export interface ListDiaryQuery {
  /** 1~50, 생략하면 20. */
  limit?: number;
  /** 생략하면 첫 페이지. 이전 응답의 nextCursor 값을 그대로 넣는다. */
  cursor?: string;
}
