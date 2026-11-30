// 2026-11-30 22:09 KST
// 일기 API 입력 검증 스키마. docs/API.md 4절을 따른다.

import { z } from "zod";

/** 일기 ID. UUID 형식이 아니면 400(VALIDATION_ERROR). */
export const diaryIdSchema = z.uuid();

/** POST /api/diary 요청 본문. 200자 제한은 공백을 포함한 글자 수다. */
export const createDiarySchema = z.object({
  content: z
    .string()
    .min(1, "일기 내용을 입력해 주세요.")
    .max(200, "일기 내용은 200자를 넘을 수 없습니다.")
    .refine((value) => value.trim().length > 0, "일기 내용을 입력해 주세요."),
});

/** GET /api/diary 쿼리 파라미터. limit은 1~50, 생략하면 20. */
export const listDiaryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).optional(),
});
