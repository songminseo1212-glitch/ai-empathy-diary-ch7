// 2026-11-30 22:10 KST
// 모델 응답 파싱, 검증 테스트.

import { describe, expect, it } from "vitest";
import { parseModelOutput } from "./schema";

const VALID_OUTPUT = { emotion: "joy", empathyMessage: "오늘 하루도 애쓰셨어요.", isCrisis: false };

describe("parseModelOutput", () => {
  it("정상 JSON을 그대로 파싱한다", () => {
    expect(parseModelOutput(JSON.stringify(VALID_OUTPUT))).toEqual(VALID_OUTPUT);
  });

  it("코드 블록 표시로 감싼 JSON도 파싱한다", () => {
    const raw = "```json\n" + JSON.stringify(VALID_OUTPUT) + "\n```";
    expect(parseModelOutput(raw)).toEqual(VALID_OUTPUT);
  });

  it("앞뒤에 설명 글이 붙은 JSON도 파싱한다", () => {
    const raw = `분석 결과는 다음과 같습니다:\n${JSON.stringify(VALID_OUTPUT)}\n이상입니다.`;
    expect(parseModelOutput(raw)).toEqual(VALID_OUTPUT);
  });

  it("잘못된 JSON이면 null이다", () => {
    expect(parseModelOutput("이건 JSON이 아닙니다")).toBeNull();
  });

  it("감정 값이 6개 목록 밖이면 null이다", () => {
    const raw = JSON.stringify({ ...VALID_OUTPUT, emotion: "excited" });
    expect(parseModelOutput(raw)).toBeNull();
  });

  it("빈 문자열이면 null이다", () => {
    expect(parseModelOutput("")).toBeNull();
  });

  it("필수 필드가 빠지면 null이다", () => {
    expect(parseModelOutput(JSON.stringify({ emotion: "joy" }))).toBeNull();
  });
});
