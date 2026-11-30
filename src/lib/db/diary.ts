// 2026-11-30 22:09 KST
// diary.entries 표 접근 함수. 모든 함수는 userId를 필수로 받고,
// 모든 쿼리에 user_id = $userId 조건을 넣는다. 값은 전부 매개변수로 넘긴다
// (문자열 이어 붙이기 금지. postgres.js의 sql`` 태그드 템플릿이 매개변수화해 준다).

import { getSql } from "./client";
import type { AnalysisResult } from "@/types/ai";
import type { AnalysisStatus, DiaryEntry } from "@/types/diary";
import type { EmotionId } from "@/types/emotion";

/** diary.entries 한 행의 모양(열 이름 그대로). */
export interface DiaryEntryRow {
  id: string;
  content: string;
  emotion: EmotionId | null;
  empathy_message: string;
  is_crisis: boolean;
  analysis_status: AnalysisStatus;
  ai_model: string | null;
  created_at: Date;
}

/** DB 행을 API 응답(DiaryEntry) 모양으로 바꾼다. crisisContacts는 호출자(API 라우트)가 붙인다. */
export function toDiaryEntryBase(row: DiaryEntryRow): Omit<DiaryEntry, "crisisContacts"> {
  return {
    id: row.id,
    content: row.content,
    emotion: row.emotion,
    empathyMessage: row.empathy_message,
    isCrisis: row.is_crisis,
    analysisStatus: row.analysis_status,
    aiModel: row.ai_model,
    createdAt: row.created_at.toISOString(),
  };
}

export async function createDiaryEntry(
  userId: string,
  content: string,
  analysis: AnalysisResult
): Promise<DiaryEntryRow> {
  const sql = getSql();
  const [row] = await sql<DiaryEntryRow[]>`
    INSERT INTO diary.entries
      (user_id, content, emotion, empathy_message, is_crisis, analysis_status, ai_model)
    VALUES
      (${userId}, ${content}, ${analysis.emotion}, ${analysis.empathyMessage}, ${analysis.isCrisis}, ${analysis.status}, ${analysis.aiModel})
    RETURNING id, content, emotion, empathy_message, is_crisis, analysis_status, ai_model, created_at
  `;
  return row;
}

export async function getDiaryEntry(userId: string, id: string): Promise<DiaryEntryRow | null> {
  const sql = getSql();
  const [row] = await sql<DiaryEntryRow[]>`
    SELECT id, content, emotion, empathy_message, is_crisis, analysis_status, ai_model, created_at
    FROM diary.entries
    WHERE id = ${id} AND user_id = ${userId}
  `;
  return row ?? null;
}

export async function deleteDiaryEntry(userId: string, id: string): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM diary.entries
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING id
  `;
  return rows.length > 0;
}

/**
 * 분석 결과로 일기를 갱신한다. isCrisis는 전달받은 값을 그대로 쓴다
 * (기존 값과의 OR 계산은 호출자인 재분석 라우트가 한다, docs/API.md 4.5).
 */
export async function updateDiaryEntryAnalysis(
  userId: string,
  id: string,
  analysis: AnalysisResult
): Promise<DiaryEntryRow | null> {
  const sql = getSql();
  const [row] = await sql<DiaryEntryRow[]>`
    UPDATE diary.entries
    SET
      emotion = ${analysis.emotion},
      empathy_message = ${analysis.empathyMessage},
      is_crisis = ${analysis.isCrisis},
      analysis_status = ${analysis.status},
      ai_model = ${analysis.aiModel}
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING id, content, emotion, empathy_message, is_crisis, analysis_status, ai_model, created_at
  `;
  return row ?? null;
}

export interface ListDiaryEntriesOptions {
  limit: number;
  cursor?: string;
}

export interface ListDiaryEntriesResult {
  items: DiaryEntryRow[];
  nextCursor: string | null;
}

/** cursor 형식이 잘못되었을 때 던지는 오류. 라우트에서 400으로 변환한다. */
export class CursorError extends Error {}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CursorPayload {
  createdAt: string;
  id: string;
}

function encodeCursor(row: DiaryEntryRow): string {
  const payload: CursorPayload = { createdAt: row.created_at.toISOString(), id: row.id };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeCursor(cursor: string): CursorPayload {
  try {
    const payload = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (
      typeof payload !== "object" ||
      payload === null ||
      typeof payload.createdAt !== "string" ||
      typeof payload.id !== "string" ||
      Number.isNaN(Date.parse(payload.createdAt)) ||
      !UUID_RE.test(payload.id)
    ) {
      throw new Error("invalid cursor payload");
    }
    return payload as CursorPayload;
  } catch {
    throw new CursorError("cursor 형식이 올바르지 않습니다.");
  }
}

/** 최신순(created_at DESC, id DESC) 커서 페이지 나누기. 본인이 쓴 일기만 조회한다. */
export async function listDiaryEntries(
  userId: string,
  { limit, cursor }: ListDiaryEntriesOptions
): Promise<ListDiaryEntriesResult> {
  const anchor = cursor ? decodeCursor(cursor) : null;
  const sql = getSql();

  const rows = await sql<DiaryEntryRow[]>`
    SELECT id, content, emotion, empathy_message, is_crisis, analysis_status, ai_model, created_at
    FROM diary.entries
    WHERE user_id = ${userId}
      ${anchor ? sql`AND (created_at, id) < (${anchor.createdAt}::timestamptz, ${anchor.id}::uuid)` : sql``}
    ORDER BY created_at DESC, id DESC
    LIMIT ${limit + 1}
  `;

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];

  return {
    items,
    nextCursor: hasMore && last ? encodeCursor(last) : null,
  };
}
