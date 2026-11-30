// 2026-11-30 22:09 KST
// POST /api/diary, GET /api/diary 라우트 핸들러 테스트.
// 세션, DB 모듈, @/lib/ai를 가짜로 바꿔서 라우트 핸들러를 직접 호출한다.

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AnalysisResult } from "@/types/ai";
import type { DiaryEntryRow } from "@/lib/db/diary";

const { getSessionUserId } = vi.hoisted(() => ({ getSessionUserId: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getSessionUserId }));

const { analyzeDiaryEntry } = vi.hoisted(() => ({ analyzeDiaryEntry: vi.fn() }));
vi.mock("@/lib/ai", () => ({ analyzeDiaryEntry }));

const { createDiaryEntry, listDiaryEntries, CursorError } = vi.hoisted(() => {
  class CursorError extends Error {}
  return {
    createDiaryEntry: vi.fn(),
    listDiaryEntries: vi.fn(),
    CursorError,
  };
});
vi.mock("@/lib/db/diary", async () => {
  const actual = await vi.importActual<typeof import("@/lib/db/diary")>("@/lib/db/diary");
  return {
    ...actual,
    createDiaryEntry,
    listDiaryEntries,
    CursorError,
  };
});

const { POST, GET } = await import("./route");

const USER_ID = "google-sub-1";

function makeRow(overrides: Partial<DiaryEntryRow> = {}): DiaryEntryRow {
  return {
    id: "0f2a9c3e-6b7b-4d2a-9d8e-7e2a6a0b1c23",
    content: "오늘은 발표를 잘 마쳐서 마음이 가벼웠다",
    emotion: "joy",
    empathy_message: "발표를 무사히 마쳤다니 정말 다행이에요.",
    is_crisis: false,
    analysis_status: "ok",
    ai_model: "nvidia/nemotron-3-ultra-550b-a55b:free",
    created_at: new Date("2026-11-30T12:00:00.000Z"),
    ...overrides,
  };
}

function okAnalysis(overrides: Partial<AnalysisResult> = {}): AnalysisResult {
  return {
    status: "ok",
    emotion: "joy",
    empathyMessage: "발표를 무사히 마쳤다니 정말 다행이에요.",
    isCrisis: false,
    aiModel: "nvidia/nemotron-3-ultra-550b-a55b:free",
    ...overrides,
  };
}

function postRequest(body: unknown) {
  return new NextRequest("http://localhost/api/diary", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

function getRequest(query: string) {
  return new NextRequest(`http://localhost/api/diary${query}`);
}

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUserId.mockResolvedValue(USER_ID);
});

describe("POST /api/diary", () => {
  it("로그인하지 않으면 401을 반환한다", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await POST(postRequest({ content: "내용" }));
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHORIZED");
    expect(analyzeDiaryEntry).not.toHaveBeenCalled();
  });

  it("빈 문자열은 400을 반환한다", async () => {
    const res = await POST(postRequest({ content: "" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("공백만 있는 문자열은 400을 반환한다", async () => {
    const res = await POST(postRequest({ content: "    " }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("201자는 400을 반환한다", async () => {
    const res = await POST(postRequest({ content: "가".repeat(201) }));
    expect(res.status).toBe(400);
  });

  it("200자는 정확히 통과해서 201을 반환한다", async () => {
    const content = "가".repeat(200);
    analyzeDiaryEntry.mockResolvedValue(okAnalysis());
    createDiaryEntry.mockResolvedValue(makeRow({ content }));

    const res = await POST(postRequest({ content }));
    expect(res.status).toBe(201);
    expect(createDiaryEntry).toHaveBeenCalledWith(USER_ID, content, okAnalysis());
  });

  it("정상 저장이면 201과 DiaryEntry 응답 모양이 일치한다", async () => {
    analyzeDiaryEntry.mockResolvedValue(okAnalysis());
    createDiaryEntry.mockResolvedValue(makeRow());

    const res = await POST(postRequest({ content: "오늘은 발표를 잘 마쳐서 마음이 가벼웠다" }));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json).toEqual({
      id: "0f2a9c3e-6b7b-4d2a-9d8e-7e2a6a0b1c23",
      content: "오늘은 발표를 잘 마쳐서 마음이 가벼웠다",
      emotion: "joy",
      empathyMessage: "발표를 무사히 마쳤다니 정말 다행이에요.",
      isCrisis: false,
      crisisContacts: null,
      analysisStatus: "ok",
      aiModel: "nvidia/nemotron-3-ultra-550b-a55b:free",
      createdAt: "2026-11-30T12:00:00.000Z",
    });
  });

  it("AI가 실패해도(status: failed) 201로 저장된다", async () => {
    analyzeDiaryEntry.mockResolvedValue({
      status: "failed",
      emotion: null,
      empathyMessage: "오늘 하루도 기록해 줘서 고마워요.",
      isCrisis: false,
      aiModel: null,
    } satisfies AnalysisResult);
    createDiaryEntry.mockResolvedValue(
      makeRow({
        emotion: null,
        empathy_message: "오늘 하루도 기록해 줘서 고마워요.",
        analysis_status: "failed",
        ai_model: null,
      }),
    );

    const res = await POST(postRequest({ content: "그냥 그런 하루였다" }));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.analysisStatus).toBe("failed");
    expect(json.emotion).toBeNull();
    expect(json.aiModel).toBeNull();
  });

  it("위기로 판정되면 crisisContacts에 고정 배열이 붙는다", async () => {
    analyzeDiaryEntry.mockResolvedValue(okAnalysis({ isCrisis: true }));
    createDiaryEntry.mockResolvedValue(makeRow({ is_crisis: true }));

    const res = await POST(postRequest({ content: "힘든 하루였다" }));
    const json = await res.json();
    expect(json.isCrisis).toBe(true);
    expect(json.crisisContacts).toEqual([
      { label: "자살예방상담전화", phone: "109" },
      { label: "정신건강위기상담전화", phone: "1577-0199" },
      { label: "청소년상담전화", phone: "1388" },
      { label: "긴급신고", phone: "119" },
    ]);
  });

  it("DB 저장이 실패하면 500을 반환하고 내부 오류 내용을 담지 않는다", async () => {
    analyzeDiaryEntry.mockResolvedValue(okAnalysis());
    createDiaryEntry.mockRejectedValue(new Error("connection refused at 10.0.0.1:6543"));

    const res = await POST(postRequest({ content: "오늘도 무사히" }));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(json)).not.toContain("10.0.0.1");
  });
});

describe("GET /api/diary", () => {
  it("로그인하지 않으면 401을 반환한다", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await GET(getRequest(""));
    expect(res.status).toBe(401);
  });

  it("limit이 범위를 벗어나면 400을 반환한다", async () => {
    const res = await GET(getRequest("?limit=0"));
    expect(res.status).toBe(400);
    expect(listDiaryEntries).not.toHaveBeenCalled();
  });

  it("limit이 51이면 400을 반환한다", async () => {
    const res = await GET(getRequest("?limit=51"));
    expect(res.status).toBe(400);
  });

  it("limit을 생략하면 20으로 조회한다", async () => {
    listDiaryEntries.mockResolvedValue({ items: [], nextCursor: null });
    const res = await GET(getRequest(""));
    expect(res.status).toBe(200);
    expect(listDiaryEntries).toHaveBeenCalledWith(USER_ID, { limit: 20, cursor: undefined });
  });

  it("cursor 형식이 잘못되면 400을 반환한다", async () => {
    listDiaryEntries.mockRejectedValue(new CursorError("cursor 형식이 올바르지 않습니다."));
    const res = await GET(getRequest("?cursor=not-a-valid-cursor"));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("기록이 없으면 items가 빈 배열이다", async () => {
    listDiaryEntries.mockResolvedValue({ items: [], nextCursor: null });
    const res = await GET(getRequest(""));
    const json = await res.json();
    expect(json).toEqual({ items: [], nextCursor: null });
  });

  it("정상 조회는 200과 목록 모양을 반환한다", async () => {
    listDiaryEntries.mockResolvedValue({ items: [makeRow()], nextCursor: "next-abc" });
    const res = await GET(getRequest("?limit=10"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.nextCursor).toBe("next-abc");
    expect(json.items).toHaveLength(1);
    expect(json.items[0].id).toBe("0f2a9c3e-6b7b-4d2a-9d8e-7e2a6a0b1c23");
  });
});
