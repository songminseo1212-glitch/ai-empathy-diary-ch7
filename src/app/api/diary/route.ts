// 2026-11-30 22:09 KST
// 일기 쓰기(POST), 목록 조회(GET). docs/API.md 4.1, 4.2.

import { NextResponse, type NextRequest } from "next/server";
import { analyzeDiaryEntry } from "@/lib/ai";
import { getSessionUserId } from "@/lib/auth/session";
import { CursorError, createDiaryEntry, listDiaryEntries, toDiaryEntryBase } from "@/lib/db/diary";
import { internalError, unauthorized, validationError } from "@/app/api/_lib/http";
import { withCrisisContacts } from "@/app/api/_lib/serialize";
import { createDiarySchema, listDiaryQuerySchema } from "@/app/api/_lib/validation";

// 1차 모델 대기(최대 15초), 2차 모델 대기, DB 저장이 모두 끝나야 응답한다(docs/API.md 1절, PRD 5.5).
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError("요청 본문은 JSON이어야 합니다.");
  }

  const parsed = createDiarySchema.safeParse(body);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "입력값이 올바르지 않습니다.");
  }

  // analyzeDiaryEntry는 예외를 던지지 않는다(docs/API.md 5절). 실패해도 status: "failed"로 반환된다.
  const analysis = await analyzeDiaryEntry(parsed.data.content);

  try {
    const row = await createDiaryEntry(userId, parsed.data.content, analysis);
    return NextResponse.json(withCrisisContacts(toDiaryEntryBase(row)), { status: 201 });
  } catch {
    return internalError();
  }
}

export async function GET(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return unauthorized();

  const searchParams = request.nextUrl.searchParams;
  const parsed = listDiaryQuerySchema.safeParse({
    limit: searchParams.get("limit") ?? undefined,
    cursor: searchParams.get("cursor") ?? undefined,
  });
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "입력값이 올바르지 않습니다.");
  }

  try {
    const page = await listDiaryEntries(userId, parsed.data);
    return NextResponse.json({
      items: page.items.map((row) => withCrisisContacts(toDiaryEntryBase(row))),
      nextCursor: page.nextCursor,
    });
  } catch (error) {
    if (error instanceof CursorError) {
      return validationError(error.message);
    }
    return internalError();
  }
}
