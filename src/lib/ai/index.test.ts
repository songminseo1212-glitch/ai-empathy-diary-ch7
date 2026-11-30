// 2026-11-30 22:10 KST
// analyzeDiaryEntry 통합 테스트. fetch는 가짜로 대체한다.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 1차 모델 시간 초과를 실제로 15초 기다리지 않도록 테스트에서만 대기 시간을 줄인다.
vi.mock("./constants", async () => {
  const actual = await vi.importActual<typeof import("./constants")>("./constants");
  return { ...actual, PRIMARY_TIMEOUT_MS: 50, SECONDARY_TIMEOUT_MS: 50 };
});

import { analyzeDiaryEntry } from "./index";
import { DEFAULT_EMPATHY_MESSAGE, PRIMARY_MODEL, SECONDARY_MODEL } from "./constants";

function okResponse(body: { emotion: string; empathyMessage: string; isCrisis: boolean }) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: JSON.stringify(body) } }] }),
  } as Response;
}

function rawResponse(content: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content } }] }),
  } as Response;
}

function httpErrorResponse(status: number) {
  return { ok: false, status, json: async () => ({}) } as Response;
}

/** AbortController가 끊을 때까지 끝나지 않는 가짜 fetch(시간 초과 시뮬레이션). */
function hangingFetch() {
  return (..._args: Parameters<typeof fetch>) =>
    new Promise<Response>((_resolve, reject) => {
      const init = _args[1];
      init?.signal?.addEventListener("abort", () => {
        reject(new DOMException("The operation was aborted.", "AbortError"));
      });
    });
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const NORMAL_CONTENT = "오늘은 발표를 잘 마쳐서 마음이 가벼웠다";

describe("analyzeDiaryEntry", () => {
  it("1차 모델이 정상이면 1차 결과를 그대로 쓴다", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      okResponse({ emotion: "joy", empathyMessage: "정말 다행이에요.", isCrisis: false }),
    );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result).toEqual({
      status: "ok",
      emotion: "joy",
      empathyMessage: "정말 다행이에요.",
      isCrisis: false,
      aiModel: PRIMARY_MODEL,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("1차 모델이 시간 초과면 2차 모델 결과를 쓴다", async () => {
    vi.mocked(fetch)
      .mockImplementationOnce(hangingFetch())
      .mockResolvedValueOnce(
        okResponse({ emotion: "calm", empathyMessage: "고생하셨어요.", isCrisis: false }),
      );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result.status).toBe("ok");
    expect(result.aiModel).toBe(SECONDARY_MODEL);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("1차 모델이 500이면 2차 모델 결과를 쓴다", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(httpErrorResponse(500))
      .mockResolvedValueOnce(
        okResponse({ emotion: "calm", empathyMessage: "고생하셨어요.", isCrisis: false }),
      );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result.status).toBe("ok");
    expect(result.aiModel).toBe(SECONDARY_MODEL);
  });

  it("1차 모델이 429면 2차 모델 결과를 쓴다", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(httpErrorResponse(429))
      .mockResolvedValueOnce(
        okResponse({ emotion: "calm", empathyMessage: "고생하셨어요.", isCrisis: false }),
      );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result.status).toBe("ok");
    expect(result.aiModel).toBe(SECONDARY_MODEL);
  });

  it("1차 모델이 빈 응답이면 2차 모델 결과를 쓴다", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(rawResponse(""))
      .mockResolvedValueOnce(
        okResponse({ emotion: "calm", empathyMessage: "고생하셨어요.", isCrisis: false }),
      );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result.status).toBe("ok");
    expect(result.aiModel).toBe(SECONDARY_MODEL);
  });

  it("1차 모델이 잘못된 JSON이면 2차 모델 결과를 쓴다", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(rawResponse("이건 JSON이 아닙니다"))
      .mockResolvedValueOnce(
        okResponse({ emotion: "calm", empathyMessage: "고생하셨어요.", isCrisis: false }),
      );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result.status).toBe("ok");
    expect(result.aiModel).toBe(SECONDARY_MODEL);
  });

  it("1차 모델의 감정 값이 목록 밖이면 2차 모델 결과를 쓴다", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        rawResponse(JSON.stringify({ emotion: "excited", empathyMessage: "음", isCrisis: false })),
      )
      .mockResolvedValueOnce(
        okResponse({ emotion: "calm", empathyMessage: "고생하셨어요.", isCrisis: false }),
      );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result.status).toBe("ok");
    expect(result.aiModel).toBe(SECONDARY_MODEL);
  });

  it("둘 다 실패하면 예외 없이 status failed와 기본 위로 문구를 돌려준다", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(httpErrorResponse(500))
      .mockResolvedValueOnce(httpErrorResponse(500));

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result).toEqual({
      status: "failed",
      emotion: null,
      empathyMessage: DEFAULT_EMPATHY_MESSAGE,
      isCrisis: false,
      aiModel: null,
    });
  });

  it("위기 키워드가 있으면 AI가 모두 실패해도 isCrisis가 true다", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(httpErrorResponse(500))
      .mockResolvedValueOnce(httpErrorResponse(500));

    const result = await analyzeDiaryEntry("이제 그만 죽고싶어"); // 띄어쓰기 변형

    expect(result.status).toBe("failed");
    expect(result.isCrisis).toBe(true);
  });

  it("키워드에는 안 걸려도 AI가 위기로 판단하면 isCrisis가 true다", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      okResponse({ emotion: "sadness", empathyMessage: "곁에 있어요.", isCrisis: true }),
    );

    const result = await analyzeDiaryEntry(NORMAL_CONTENT);

    expect(result.isCrisis).toBe(true);
  });

  it("과장 표현은 키워드 규칙에서 위기로 잡지 않는다", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      okResponse({ emotion: "tired", empathyMessage: "많이 피곤하셨겠어요.", isCrisis: false }),
    );

    const result = await analyzeDiaryEntry("오늘 하루 너무 피곤해 죽겠어");

    expect(result.isCrisis).toBe(false);
  });
});
