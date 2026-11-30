// 2026-11-30 21:58 KST
// API 공통 오류, 페이지 나누기 타입. docs/API.md 1절과 일치해야 한다.

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}
