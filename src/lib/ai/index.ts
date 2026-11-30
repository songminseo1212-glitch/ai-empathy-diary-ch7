// 2026-11-30 22:05 KST
// OpenRouter 1차, 2차 모델로 감정 분석과 공감 메시지를 만든다. docs/API.md 5절 계약대로 동작한다.
// 백엔드는 이 경로(@/lib/ai)에서만 가져다 쓴다.

import type { AnalysisResult } from "@/types/ai";
import { detectCrisisByKeyword } from "./crisis-keywords";
import {
  DEFAULT_EMPATHY_MESSAGE,
  PRIMARY_MODEL,
  PRIMARY_TIMEOUT_MS,
  SECONDARY_MODEL,
  SECONDARY_TIMEOUT_MS,
} from "./constants";
import { callOpenRouterModel } from "./openrouter";
import { buildUserPrompt, SYSTEM_PROMPT } from "./prompt";
import { parseModelOutput } from "./schema";

/** 일기 내용과 API 키는 남기지 않는다. 모델 이름, 오류 종류, 상태 코드만 남긴다. */
function logFailure(model: string, kind: string, status?: number): void {
  console.error(`[ai] ${model} 호출 실패: ${kind}${status !== undefined ? `(${status})` : ""}`);
}

async function tryModel(
  model: string,
  userPrompt: string,
  timeoutMs: number,
  apiKey: string,
): Promise<AnalysisResult | null> {
  const outcome = await callOpenRouterModel({
    model,
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    timeoutMs,
    apiKey,
  });

  if (outcome.kind !== "ok") {
    logFailure(model, outcome.kind, outcome.kind === "http_error" ? outcome.status : undefined);
    return null;
  }

  const parsed = parseModelOutput(outcome.text);
  if (!parsed) {
    logFailure(model, "invalid_format");
    return null;
  }

  return {
    status: "ok",
    emotion: parsed.emotion,
    empathyMessage: parsed.empathyMessage,
    isCrisis: parsed.isCrisis,
    aiModel: model,
  };
}

export async function analyzeDiaryEntry(content: string): Promise<AnalysisResult> {
  const keywordCrisis = detectCrisisByKeyword(content);
  const apiKey = process.env.OPENROUTER_API_KEY ?? "";
  const userPrompt = buildUserPrompt(content);

  const primaryResult = await tryModel(PRIMARY_MODEL, userPrompt, PRIMARY_TIMEOUT_MS, apiKey);
  const result =
    primaryResult ?? (await tryModel(SECONDARY_MODEL, userPrompt, SECONDARY_TIMEOUT_MS, apiKey));

  if (result) {
    return { ...result, isCrisis: result.isCrisis || keywordCrisis };
  }

  return {
    status: "failed",
    emotion: null,
    empathyMessage: DEFAULT_EMPATHY_MESSAGE,
    isCrisis: keywordCrisis,
    aiModel: null,
  };
}
