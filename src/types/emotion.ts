// 2026-11-30 21:58 KST
// 감정 분류. docs/API.md 2절과 일치해야 한다.

export const EMOTION_IDS = [
  "joy",
  "sadness",
  "anger",
  "anxiety",
  "calm",
  "tired",
] as const;

export type EmotionId = (typeof EMOTION_IDS)[number];

/** 코드에서 쓰는 영문 식별자와 화면에 보여 줄 한국어 이름을 짝지은 표. */
export const EMOTION_LABELS: Record<EmotionId, string> = {
  joy: "기쁨",
  sadness: "슬픔",
  anger: "분노",
  anxiety: "불안",
  calm: "평온",
  tired: "지침",
};
