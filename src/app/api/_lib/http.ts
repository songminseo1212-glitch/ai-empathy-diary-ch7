// 2026-11-30 22:09 KST
// 일기 API 라우트가 공통으로 쓰는 오류 응답. docs/API.md 1절 형식을 따른다.

import { NextResponse } from "next/server";
import type { ApiErrorCode, ApiErrorResponse } from "@/types/api";

function errorResponse(code: ApiErrorCode, message: string, status: number) {
  return NextResponse.json<ApiErrorResponse>({ error: { code, message } }, { status });
}

export const unauthorized = () => errorResponse("UNAUTHORIZED", "로그인이 필요합니다.", 401);

export const validationError = (message: string) => errorResponse("VALIDATION_ERROR", message, 400);

export const notFound = () => errorResponse("NOT_FOUND", "일기를 찾을 수 없습니다.", 404);

export const internalError = () => errorResponse("INTERNAL_ERROR", "서버 오류가 발생했습니다.", 500);
