// 2026-11-30 22:12 KST
// 2단계(화면) 전용 가짜 데이터 모음. docs/API.md 4절의 엔드포인트 응답 모양을
// 그대로 흉내 낸다. 화면 컴포넌트는 이 함수들만 호출하고, 아래의 생성 규칙은
// 알 필요가 없다.
//
// 3단계에서 바꿀 지점: 이 파일을 지우고, 호출부(write/entries 화면)를
// `fetch("/api/diary", ...)` 같은 실제 API 호출로 바꾼다. 아래 "테스트용
// 트리거 문구"도 이 파일과 함께 사라진다.

import { EMOTION_IDS, type EmotionId } from "@/types/emotion";
import { CRISIS_CONTACTS } from "@/types/crisis";
import type { DiaryEntry } from "@/types/diary";
import type { CursorPage } from "@/types/api";

/** 두 모델이 모두 실패했을 때 보여줄 기본 위로 문구(PRD 6절). */
const DEFAULT_COMFORT_MESSAGE =
  "오늘 하루도 기록해 줘서 고마워요. 지금은 AI가 답을 쓰지 못했지만, 당신의 하루는 소중해요.";

/**
 * 테스트용 트리거 문구. 개발 중에만 쓰는 장치로, 3단계에서 이 파일을 지우면
 * 함께 사라진다.
 * - 일기 내용에 아래 낱말이 들어 있으면 위기 일기처럼 동작한다.
 * - "분석실패테스트"가 들어 있으면 두 모델이 모두 실패한 것처럼 동작한다.
 * - "서버오류테스트"가 들어 있으면 저장 자체가 실패한 것처럼 동작한다.
 * - 지난 기록 화면은 쿼리 파라미터 ?mock=empty, ?mock=error 로 빈 목록과
 *   오류 상태를 확인할 수 있다.
 */
const CRISIS_TRIGGER_WORDS = ["죽고싶", "사라지고싶", "자해", "극단적선택", "자살"];
const FAILURE_TRIGGER = "분석실패테스트";
const SERVER_ERROR_TRIGGER = "서버오류테스트";

const MODEL_PRIMARY = "nvidia/nemotron-3-ultra-550b-a55b:free";
const MODEL_SECONDARY = "nvidia/nemotron-3.5-super-vl:free";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isCrisisContent(content: string): boolean {
  return CRISIS_TRIGGER_WORDS.some((word) => content.includes(word));
}

const EMPATHY_MESSAGES: Record<EmotionId, string> = {
  joy: "좋은 일이 있었군요. 그 기쁨이 오래 마음에 남았으면 좋겠어요.",
  sadness: "마음이 많이 힘들었겠어요. 혼자 견디지 않아도 괜찮아요.",
  anger: "속상한 일이 있었나봐요. 그런 마음이 들 만해요.",
  anxiety: "걱정이 많은 하루였나봐요. 잠깐 숨을 돌려도 괜찮아요.",
  calm: "평온한 하루를 보내셨네요. 그 느낌을 기억해 두세요.",
  tired: "많이 지치셨겠어요. 오늘은 충분히 쉬어도 괜찮아요.",
};

/** 실제 분석이 아니라, 글자 수를 기준으로 감정을 순환시키는 가짜 규칙. */
function pickEmotion(content: string): EmotionId {
  const index = content.length % EMOTION_IDS.length;
  return EMOTION_IDS[index];
}

function buildOkEntry(id: string, content: string, createdAt: string, aiModel: string): DiaryEntry {
  const crisis = isCrisisContent(content);
  const emotion = pickEmotion(content);
  return {
    id,
    content,
    emotion,
    empathyMessage: EMPATHY_MESSAGES[emotion],
    isCrisis: crisis,
    crisisContacts: crisis ? [...CRISIS_CONTACTS] : null,
    analysisStatus: "ok",
    aiModel,
    createdAt,
  };
}

function buildFailedEntry(id: string, content: string, createdAt: string): DiaryEntry {
  const crisis = isCrisisContent(content);
  return {
    id,
    content,
    emotion: null,
    empathyMessage: DEFAULT_COMFORT_MESSAGE,
    isCrisis: crisis,
    crisisContacts: crisis ? [...CRISIS_CONTACTS] : null,
    analysisStatus: "failed",
    aiModel: null,
    createdAt,
  };
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

/** 지난 기록 화면에서 "더 보기"를 시험해 볼 수 있도록 20개보다 많은 씨드 데이터를 둔다. */
function buildSeedEntries(): DiaryEntry[] {
  const seedContents = [
    "오늘은 발표를 잘 마쳐서 마음이 가벼웠다",
    "친구와 오랜만에 통화해서 반가웠다",
    "회사에서 실수를 해서 하루 종일 속상했다",
    "퇴근길에 본 하늘이 예뻐서 잠깐 멈춰 섰다",
    "시험 결과가 걱정돼서 잠을 설쳤다",
    "아무 일도 없이 평온하게 하루를 보냈다",
    "밤늦게까지 일하느라 몸이 많이 지쳤다",
    "오랜만에 가족과 저녁을 먹어서 따뜻했다",
    "동료와 의견이 달라서 하루 종일 답답했다",
    "산책을 하면서 생각을 정리했다",
    "이유 없이 눈물이 나서 조용히 울었다",
    "작은 일에도 쉽게 짜증이 났다",
    "새로운 취미를 시작해서 설렜다",
    "하루 종일 아무것도 하기 싫었다",
    "오늘은 모든 일이 순조롭게 풀렸다",
    "연락이 없는 친구가 자꾸 생각났다",
    "일이 밀려서 야근을 했다",
    "날씨가 좋아서 기분이 한결 나아졌다",
    "자잘한 걱정이 쌓여서 머리가 복잡했다",
    "오늘 하루도 그냥 흘러갔다",
    "모처럼 느긋하게 아침을 보냈다",
    "버스를 놓쳐서 짜증이 났다",
    "작은 성취가 있어서 뿌듯했다",
    "별다른 감정 없이 담담하게 지냈다",
    "오래 미뤄둔 일을 끝내서 후련했다",
  ];

  return seedContents.map((content, index) => {
    const id = `seed-${index}`;
    const createdAt = hoursAgoIso(index * 7 + 1);
    if (index === 10) {
      // 분석에 실패한 기록이 하나는 섞여 있도록 한다.
      return buildFailedEntry(id, content, createdAt);
    }
    const aiModel = index % 5 === 0 ? MODEL_SECONDARY : MODEL_PRIMARY;
    return buildOkEntry(id, content, createdAt, aiModel);
  });
}

// 브라우저 탭 하나의 세션 동안 유지되는 가짜 저장소. 새로고침하면 씨드로
// 되돌아간다(실제 DB가 아니므로 영속성이 필요 없다).
const mockEntries: DiaryEntry[] = buildSeedEntries();

let nextSeq = 1;
function generateId(): string {
  nextSeq += 1;
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `generated-${nextSeq}`;
}

/** POST /api/diary 를 흉내 낸다. */
export async function createDiaryEntry(content: string): Promise<DiaryEntry> {
  await delay(2200 + Math.random() * 1500);

  if (content.includes(SERVER_ERROR_TRIGGER)) {
    throw new Error("INTERNAL_ERROR");
  }

  const createdAt = new Date().toISOString();
  const entry = content.includes(FAILURE_TRIGGER)
    ? buildFailedEntry(generateId(), content, createdAt)
    : buildOkEntry(generateId(), content, createdAt, MODEL_PRIMARY);

  mockEntries.unshift(entry);
  return entry;
}

/** POST /api/diary/:id/reanalyze 를 흉내 낸다. */
export async function reanalyzeDiaryEntry(id: string): Promise<DiaryEntry> {
  await delay(1800);
  const index = mockEntries.findIndex((entry) => entry.id === id);
  if (index === -1) {
    throw new Error("NOT_FOUND");
  }
  const existing = mockEntries[index];
  // 재분석의 isCrisis는 기존 값과 새 결과를 OR로 계산한다(docs/API.md 4.5).
  const updated = buildOkEntry(existing.id, existing.content, existing.createdAt, MODEL_SECONDARY);
  updated.isCrisis = existing.isCrisis || updated.isCrisis;
  updated.crisisContacts = updated.isCrisis ? [...CRISIS_CONTACTS] : null;
  mockEntries[index] = updated;
  return updated;
}

/** DELETE /api/diary/:id 를 흉내 낸다. */
export async function deleteDiaryEntry(id: string): Promise<void> {
  await delay(900);
  const index = mockEntries.findIndex((entry) => entry.id === id);
  if (index === -1) {
    throw new Error("NOT_FOUND");
  }
  mockEntries.splice(index, 1);
}

/** GET /api/diary 를 흉내 낸다. */
export async function listDiaryEntries(params: {
  cursor?: string | null;
  limit?: number;
  /** 개발 중에만 쓰는 장치. 지난 기록 화면의 ?mock= 쿼리 파라미터로 전달된다. */
  mockMode?: "empty" | "error" | null;
}): Promise<CursorPage<DiaryEntry>> {
  await delay(900);

  if (params.mockMode === "error") {
    throw new Error("INTERNAL_ERROR");
  }
  if (params.mockMode === "empty") {
    return { items: [], nextCursor: null };
  }

  const limit = params.limit ?? 20;
  const sorted = [...mockEntries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  let startIndex = 0;
  if (params.cursor) {
    const cursorIndex = sorted.findIndex((entry) => entry.id === params.cursor);
    startIndex = cursorIndex === -1 ? 0 : cursorIndex + 1;
  }

  const items = sorted.slice(startIndex, startIndex + limit);
  const hasMore = startIndex + limit < sorted.length;
  const nextCursor = hasMore ? items[items.length - 1]?.id ?? null : null;

  return { items, nextCursor };
}
