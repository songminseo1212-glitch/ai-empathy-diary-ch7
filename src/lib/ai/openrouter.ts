// 2026-11-30 22:10 KST
// OpenRouter chat completions API를 SDK 없이 fetch로 호출한다.

import { OPENROUTER_API_URL } from "./constants";

export type CallOutcome =
  | { kind: "ok"; text: string }
  | { kind: "timeout" }
  | { kind: "http_error"; status: number }
  | { kind: "rate_limited" }
  | { kind: "empty" }
  | { kind: "network_error" };

interface CallOptions {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  timeoutMs: number;
  apiKey: string;
}

function extractMessageText(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const choices = (body as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const message = (choices[0] as { message?: unknown } | undefined)?.message;
  if (typeof message !== "object" || message === null) return null;
  const content = (message as { content?: unknown }).content;
  return typeof content === "string" ? content : null;
}

/** 1회 모델 호출. 네트워크, 시간 초과, HTTP 오류를 던지지 않고 결과 값으로 돌려준다. */
export async function callOpenRouterModel(options: CallOptions): Promise<CallOutcome> {
  const { model, systemPrompt, userPrompt, timeoutMs, apiKey } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.4,
      }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      return { kind: "rate_limited" };
    }
    if (!response.ok) {
      return { kind: "http_error", status: response.status };
    }

    const body: unknown = await response.json();
    const text = extractMessageText(body);
    if (!text || text.trim().length === 0) {
      return { kind: "empty" };
    }
    return { kind: "ok", text };
  } catch {
    if (controller.signal.aborted) {
      return { kind: "timeout" };
    }
    return { kind: "network_error" };
  } finally {
    clearTimeout(timer);
  }
}
