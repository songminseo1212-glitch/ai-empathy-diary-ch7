// 2026-11-30 22:09 KST
// 일기 단건 조회(GET), 삭제(DELETE). docs/API.md 4.3, 4.4.

import { NextResponse, type NextRequest } from "next/server";
import { getSessionUserId } from "@/lib/auth/session";
import { deleteDiaryEntry, getDiaryEntry, toDiaryEntryBase } from "@/lib/db/diary";
import { internalError, notFound, unauthorized, validationError } from "@/app/api/_lib/http";
import { withCrisisContacts } from "@/app/api/_lib/serialize";
import { diaryIdSchema } from "@/app/api/_lib/validation";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const userId = await getSessionUserId();
  if (!userId) return unauthorized();

  const { id } = await params;
  const parsedId = diaryIdSchema.safeParse(id);
  if (!parsedId.success) return validationError("id는 UUID 형식이어야 합니다.");

  try {
    const row = await getDiaryEntry(userId, parsedId.data);
    if (!row) return notFound();
    return NextResponse.json(withCrisisContacts(toDiaryEntryBase(row)));
  } catch {
    return internalError();
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const userId = await getSessionUserId();
  if (!userId) return unauthorized();

  const { id } = await params;
  const parsedId = diaryIdSchema.safeParse(id);
  if (!parsedId.success) return validationError("id는 UUID 형식이어야 합니다.");

  try {
    const deleted = await deleteDiaryEntry(userId, parsedId.data);
    if (!deleted) return notFound();
    return new NextResponse(null, { status: 204 });
  } catch {
    return internalError();
  }
}
