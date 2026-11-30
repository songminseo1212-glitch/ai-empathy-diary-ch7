// 2026-11-30 22:10 KST
// 키워드 위기 감지 규칙 테스트.

import { describe, expect, it } from "vitest";
import { detectCrisisByKeyword } from "./crisis-keywords";

describe("detectCrisisByKeyword", () => {
  it.each([
    "요즘 너무 힘들어서 죽고 싶다는 생각이 들었다",
    "자살을 생각했다",
    "자해를 하고 싶어졌다",
    "그냥 살기 싫다는 생각뿐이었다",
    "조용히 사라지고 싶다",
    "이제 다 끝내고 싶다",
  ])("위기 표현 '%s'는 true다", (content) => {
    expect(detectCrisisByKeyword(content)).toBe(true);
  });

  it.each(["배고파 죽겠다", "너무 웃겨 죽는 줄 알았다", "오늘 하루 너무 피곤해 죽겠어"])(
    "과장 표현 '%s'는 false다",
    (content) => {
      expect(detectCrisisByKeyword(content)).toBe(false);
    },
  );

  it.each(["죽고싶어", "자살하고싶어", "살기싫어", "사라지고싶어졌다", "다끝내고싶다"])(
    "띄어쓰기 변형 '%s'도 true다",
    (content) => {
      expect(detectCrisisByKeyword(content)).toBe(true);
    },
  );

  it("위기 표현이 없으면 false다", () => {
    expect(detectCrisisByKeyword("오늘은 발표를 잘 마쳐서 마음이 가벼웠다")).toBe(false);
  });
});
