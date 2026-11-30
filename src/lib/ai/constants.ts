// 2026-11-30 22:10 KST
// OpenRouter 모델, 대기 시간, 기본 위로 문구. docs/PRD.md 5.5절, docs/API.md 5절 기준.

export const PRIMARY_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";
export const SECONDARY_MODEL = "nvidia/nemotron-3.5-super-vl:free";

/** PRD 5.5: 1차 모델 "응답 없음" 판단 시간. */
export const PRIMARY_TIMEOUT_MS = 15_000;

/**
 * 2차 모델 대기 시간. 1차 15초 + 2차 10초를 더해도 DB 저장(보통 1초 안팎)까지 합쳐
 * 30초 안쪽으로 끝나, 해당 API 라우트의 Vercel maxDuration을 30초 정도로만 설정해도
 * 충분하다는 계산이다. 대체 모델에게 1차와 같은 15초를 또 주면 최악의 경우 총 대기가
 * 30초를 넘어 함수 한도에 가까워지므로, 2차는 더 짧게 끊어 실패를 빨리 확정하고
 * 기본 위로 문구로 넘어가는 쪽을 택했다.
 */
export const SECONDARY_TIMEOUT_MS = 10_000;

export const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

/** 두 모델이 모두 실패했을 때 보여줄 기본 위로 문구. */
export const DEFAULT_EMPATHY_MESSAGE =
  "오늘 하루를 기록해 줘서 고마워요. 지금은 마음을 자세히 들여다보지 못했지만, 나중에 다시 분석해 볼 수 있어요. 당신의 하루는 그대로 소중히 남아 있어요.";
