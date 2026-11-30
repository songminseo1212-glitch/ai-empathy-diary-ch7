// 2026-11-30 22:09 KST
// GET /api/diary/:id, DELETE /api/diary/:id 라우트 핸들러 테스트.

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DiaryEntryRow } from "@/lib/db/diary";

const { getSessionUserId } = vi.hoisted(() => ({ getSessionUserId: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getSessionUserId }));

const { getDiaryEntry, deleteDiaryEntry } = vi.hoisted(() => ({
  getDiaryEntry: vi.fn(),
  deleteDiaryEntry: vi.fn(),
}));
vi.mock("@/lib/db/diary", async () => {
  const actual = await vi.importActual<typeof import("@/lib/db/diary")>("@/lib/db/diary");
  return { ...actual, getDiaryEntry, deleteDiaryEntry };
});

const { GET, DELETE } = await import("./route");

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

function ctx(id: string) {
  return { params: Promise.resolve({ id }) };
}

function req(method: "GET" | "DELETE", id: string) {
  return new NextRequest(`http://localhost/api/diary/${id}`, { method });
}

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUserId.mockResolvedValue(USER_ID);
});

describe("GET /api/diary/:id", () => {
  it("로그인하지 않으면 401을 반환한다", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await GET(req("GET", VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(401);
  });

  it("잘못된 UUID면 400을 반환한다", async () => {
    const res = await GET(req("GET", "not-a-uuid"), ctx("not-a-uuid"));
    expect(res.status).toBe(400);
    expect(getDiaryEntry).not.toHaveBeenCalled();
  });

  it("남의 일기이거나 없으면 404를 반환한다", async () => {
    getDiaryEntry.mockResolvedValue(null);
    const res = await GET(req("GET", VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("정상 조회는 200과 DiaryEntry 모양을 반환한다", async () => {
    getDiaryEntry.mockResolvedValue(makeRow());
    const res = await GET(req("GET", VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.id).toBe(VALID_ID);
    expect(json.crisisContacts).toBeNull();
    expect(getDiaryEntry).toHaveBeenCalledWith(USER_ID, VALID_ID);
  });

  it("DB 오류는 500을 반환한다", async () => {
    getDiaryEntry.mockRejectedValue(new Error("db down"));
    const res = await GET(req("GET", VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(500);
  });
});

describe("DELETE /api/diary/:id", () => {
  it("로그인하지 않으면 401을 반환한다", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await DELETE(req("DELETE", VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(401);
  });

  it("잘못된 UUID면 400을 반환한다", async () => {
    const res = await DELETE(req("DELETE", "not-a-uuid"), ctx("not-a-uuid"));
    expect(res.status).toBe(400);
    expect(deleteDiaryEntry).not.toHaveBeenCalled();
  });

  it("남의 일기이거나 없으면 404를 반환한다", async () => {
    deleteDiaryEntry.mockResolvedValue(false);
    const res = await DELETE(req("DELETE", VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(404);
  });

  it("정상 삭제는 204와 빈 본문을 반환한다", async () => {
    deleteDiaryEntry.mockResolvedValue(true);
    const res = await DELETE(req("DELETE", VALID_ID), ctx(VALID_ID));
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(deleteDiaryEntry).toHaveBeenCalledWith(USER_ID, VALID_ID);
  });
});
