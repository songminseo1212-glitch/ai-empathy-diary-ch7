// 2026-11-30 21:59 KST
// Vitest 동작 확인용 테스트. 공용 타입과 짝을 이루는 고정값이 docs/API.md와 일치하는지 본다.

import { describe, expect, it } from "vitest";
import { EMOTION_IDS, EMOTION_LABELS } from "./emotion";
import { CRISIS_CONTACTS } from "./crisis";

describe("EMOTION_LABELS", () => {
  it("감정 식별자 6개 모두에 한국어 이름이 있다", () => {
    expect(EMOTION_IDS).toHaveLength(6);
    for (const id of EMOTION_IDS) {
      expect(EMOTION_LABELS[id]).toBeTruthy();
    }
  });
});

describe("CRISIS_CONTACTS", () => {
  it("고정 상담 연락처 4개를 그대로 돌려준다", () => {
    expect(CRISIS_CONTACTS).toHaveLength(4);
    expect(CRISIS_CONTACTS.map((c) => c.phone)).toEqual([
      "109",
      "1577-0199",
      "1388",
      "119",
    ]);
  });
});
