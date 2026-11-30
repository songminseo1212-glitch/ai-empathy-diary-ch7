// 2026-11-30 22:09 KST
// POST /api/diary/:id/reanalyze 라우트 핸들러 테스트.

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AnalysisResult } from "@/types/ai";
import type { DiaryEntryRow } from "@/lib/db/diary";

const { getSessionUserId } = vi.hoisted(() => ({ getSessionUserId: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getSessionUserId }));

const { analyzeDiaryEntry } = vi.hoisted(() => ({ analyzeDiaryEntry: vi.fn() }));
vi.mock("@/lib/ai", () => ({ analyzeDiaryEntry }));

const { getDiaryEntry, updateDiaryEntryAnalysis } = vi.hoisted(() => ({
  getDiaryEntry: vi.fn(),
  updateDiaryEntryAnalysis: vi.fn(),
}));
vi.mock("@/lib/db/diary", async () => {
  const actual = await vi.importActual<typeof import("@/lib/db/diary")>("@/lib/db/diary");
  return { ...actual, getDiaryEntry, updateDiaryEntryAnalysis };
});

const { POST } = await import("./route");

const USER_ID = "google-sub-1";
const VALID_ID = "0f2a9c3e-6b7b-4d2a-9d8e-7e2a6a0b1c23";

function makeRow(overrides: Partial<DiaryEntryRow> = {}): DiaryEntryRow {
  return {
    id: VALID_ID,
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
    emotion: "calm",
    empathyMessage: "다시 읽어 봐도 담담한 하루였네요.",
    isCrisis: false,
    aiModel: "nvidia/nemotron-3-ultra-550b-a55b:free",
    ...overrides,
  };
}

function ctx(id: string) {
  return { params: Promise.resolve({ id }) };
}

function req(id: string) {
  return new NextRequest(`http://localhost/api/diary/${id}/reanalyze`, { method: "POST" });
}

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUserId.mockResolvedValue(USER_ID);
});

describe("POST /api/diary/:id/reanalyze", () => {
  it("로그인하지 않으면 401을 반환한다", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await POST(req(VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(401);
    expect(analyzeDiaryEntry).not.toHaveBeenCalled();
  });

  it("잘못된 UUID면 400을 반환한다", async () => {
    const res = await POST(req("not-a-uuid"), ctx("not-a-uuid"));
    expect(res.status).toBe(400);
    expect(getDiaryEntry).not.toHaveBeenCalled();
  });

  it("남의 일기이거나 없으면 404를 반환한다", async () => {
    getDiaryEntry.mockResolvedValue(null);
    const res = await POST(req(VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(404);
    expect(analyzeDiaryEntry).not.toHaveBeenCalled();
  });

  it("이미 위기(true)였고 새 분석이 false면 OR 규칙으로 isCrisis가 true로 유지된다", async () => {
    getDiaryEntry.mockResolvedValue(makeRow({ is_crisis: true }));
    analyzeDiaryEntry.mockResolvedValue(okAnalysis({ isCrisis: false }));
    updateDiaryEntryAnalysis.mockResolvedValue(makeRow({ is_crisis: true }));

    const res = await POST(req(VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(200);
    expect(updateDiaryEntryAnalysis).toHaveBeenCalledWith(
      USER_ID,
      VALID_ID,
      expect.objectContaining({ isCrisis: true }),
    );
    const json = await res.json();
    expect(json.isCrisis).toBe(true);
    expect(json.crisisContacts).not.toBeNull();
  });

  it("기존이 false이고 새 분석도 false면 isCrisis는 false로 유지된다", async () => {
    getDiaryEntry.mockResolvedValue(makeRow({ is_crisis: false }));
    analyzeDiaryEntry.mockResolvedValue(okAnalysis({ isCrisis: false }));
    updateDiaryEntryAnalysis.mockResolvedValue(makeRow({ is_crisis: false }));

    const res = await POST(req(VALID_ID), ctx(VALID_ID));
    expect(updateDiaryEntryAnalysis).toHaveBeenCalledWith(
      USER_ID,
      VALID_ID,
      expect.objectContaining({ isCrisis: false }),
    );
    const json = await res.json();
    expect(json.isCrisis).toBe(false);
    expect(json.crisisContacts).toBeNull();
  });

  it("기존이 false이고 새 분석이 true면 isCrisis가 true가 된다", async () => {
    getDiaryEntry.mockResolvedValue(makeRow({ is_crisis: false }));
    analyzeDiaryEntry.mockResolvedValue(okAnalysis({ isCrisis: true }));
    updateDiaryEntryAnalysis.mockResolvedValue(makeRow({ is_crisis: true }));

    const res = await POST(req(VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(200);
    expect(updateDiaryEntryAnalysis).toHaveBeenCalledWith(
      USER_ID,
      VALID_ID,
      expect.objectContaining({ isCrisis: true }),
    );
  });

  it("재분석에 쓰는 content는 요청 본문이 아니라 기존에 저장된 값이다", async () => {
    getDiaryEntry.mockResolvedValue(makeRow({ content: "저장된 원래 내용" }));
    analyzeDiaryEntry.mockResolvedValue(okAnalysis());
    updateDiaryEntryAnalysis.mockResolvedValue(makeRow({ content: "저장된 원래 내용" }));

    await POST(req(VALID_ID), ctx(VALID_ID));
    expect(analyzeDiaryEntry).toHaveBeenCalledWith("저장된 원래 내용");
  });

  it("DB 오류는 500을 반환한다", async () => {
    getDiaryEntry.mockRejectedValue(new Error("db down"));
    const res = await POST(req(VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(500);
  });
});
