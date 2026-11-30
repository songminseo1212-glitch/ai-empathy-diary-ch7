// 2026-11-30 22:09 KST
// 일기 다시 분석. docs/API.md 4.5.

import { NextResponse, type NextRequest } from "next/server";
import { analyzeDiaryEntry } from "@/lib/ai";
import { getSessionUserId } from "@/lib/auth/session";
import { getDiaryEntry, toDiaryEntryBase, updateDiaryEntryAnalysis } from "@/lib/db/diary";
import { internalError, notFound, unauthorized, validationError } from "@/app/api/_lib/http";
import { withCrisisContacts } from "@/app/api/_lib/serialize";
import { diaryIdSchema } from "@/app/api/_lib/validation";
import type { AnalysisResult } from "@/types/ai";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// 1차 모델 대기(최대 15초), 2차 모델 대기, DB 저장이 모두 끝나야 응답한다(docs/API.md 1절, PRD 5.5).
export const maxDuration = 30;

export async function POST(_request: NextRequest, { params }: RouteParams) {
  const userId = await getSessionUserId();
  if (!userId) return unauthorized();

  const { id } = await params;
  const parsedId = diaryIdSchema.safeParse(id);
  if (!parsedId.success) return validationError("id는 UUID 형식이어야 합니다.");

  try {
    const existing = await getDiaryEntry(userId, parsedId.data);
    if (!existing) return notFound();

    // analyzeDiaryEntry는 예외를 던지지 않는다(docs/API.md 5절).
    const analysis = await analyzeDiaryEntry(existing.content);

    // isCrisis는 기존 값과 새 분석 결과를 OR로 계산한다. 한 번 위기로 판정되면
    // 재분석으로 위기 표시가 사라지지 않는다(docs/API.md 4.5).
    const merged: AnalysisResult = {
      ...analysis,
      isCrisis: existing.is_crisis || analysis.isCrisis,
    };

    const updated = await updateDiaryEntryAnalysis(userId, parsedId.data, merged);
    if (!updated) return notFound();

    return NextResponse.json(withCrisisContacts(toDiaryEntryBase(updated)));
  } catch {
    return internalError();
  }
}
