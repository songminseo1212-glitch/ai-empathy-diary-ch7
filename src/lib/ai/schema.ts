// 2026-11-30 22:10 KST
// 모델이 돌려준 텍스트를 JSON으로 파싱하고 zod로 검증한다. 형식이 맞지 않으면 null을 돌려준다.

import { z } from "zod";
import { EMOTION_IDS, type EmotionId } from "@/types/emotion";

const modelOutputSchema = z.object({
  emotion: z.enum(EMOTION_IDS),
  empathyMessage: z.string().min(1),
  isCrisis: z.boolean(),
});

export interface ParsedModelOutput {
  emotion: EmotionId;
  empathyMessage: string;
  isCrisis: boolean;
}

/** 모델 응답 앞뒤의 설명 글, 코드 블록 표시(```json 등)를 떼고 JSON 부분만 남긴다. */
function extractJsonText(raw: string): string {
  const withoutFence = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = withoutFence.indexOf("{");
  const end = withoutFence.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    return withoutFence;
  }
  return withoutFence.slice(start, end + 1);
}

/** 형식이 맞지 않으면 null을 돌려준다(예외를 던지지 않는다). */
export function parseModelOutput(raw: string): ParsedModelOutput | null {
  if (raw.trim().length === 0) {
    return null;
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonText(raw));
  } catch {
    return null;
  }

  const result = modelOutputSchema.safeParse(parsedJson);
  return result.success ? result.data : null;
}
