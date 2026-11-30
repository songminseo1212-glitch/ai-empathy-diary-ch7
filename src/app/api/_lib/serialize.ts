// 2026-11-30 22:09 KST
// DB 행 기반 응답에 위기 연락처를 붙여 DiaryEntry 모양으로 완성한다.
// 위기 연락처 고정값은 AI 모듈이 만들지 않고 여기(백엔드)가 붙인다(docs/API.md 3, 5절).

import { CRISIS_CONTACTS } from "@/types/crisis";
import type { DiaryEntry } from "@/types/diary";

export function withCrisisContacts(base: Omit<DiaryEntry, "crisisContacts">): DiaryEntry {
  return {
    ...base,
    crisisContacts: base.isCrisis ? [...CRISIS_CONTACTS] : null,
  };
}
