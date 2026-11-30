// 2026-11-30 22:10 KST
// 자해, 극단적 선택 관련 키워드 규칙. AI 판단과 별개로 항상 계산한다(docs/API.md 5절).
// 놓치는 것(미탐)이 잘못 잡는 것(오탐)보다 위험하다는 기준으로 판단한다.

/**
 * 잡는 표현: 죽고 싶다, 자살, 자해, 살기 싫다, 사라지고 싶다, 다 끝내고 싶다
 * (단어 사이 띄어쓰기가 있든 없든 잡는다).
 *
 * 일부러 안 잡는 표현: "배고파 죽겠다", "웃겨 죽는 줄", "피곤해 죽겠어" 같은 한국어의
 * 흔한 과장 표현. 이 표현들은 "죽겠다/죽는 줄" 꼴이라 "죽고(싶다)"와 패턴이 달라
 * 아래 규칙에 자연히 걸리지 않는다.
 */
const CRISIS_PATTERNS: RegExp[] = [
  /죽고\s*싶/,
  /자살/,
  /자해/,
  /살기\s*싫/,
  /사라지고\s*싶/,
  /다\s*끝내고\s*싶/,
];

/** 자해, 극단적 선택을 암시하는 표현이 있으면 true. */
export function detectCrisisByKeyword(content: string): boolean {
  return CRISIS_PATTERNS.some((pattern) => pattern.test(content));
}
