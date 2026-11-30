// 2026-11-30 21:58 KST
// 위기 상황 상담 연락처. docs/API.md 3절과 일치해야 한다.
// AI가 만들지 않고 코드에 고정된 값만 쓴다(PRD 7, 8절).

export interface CrisisContact {
  label: string;
  phone: string;
}

/** 위기로 판정된 일기에 항상 함께 보여 주는 고정 연락처 목록. */
export const CRISIS_CONTACTS: readonly CrisisContact[] = [
  { label: "자살예방상담전화", phone: "109" },
  { label: "정신건강위기상담전화", phone: "1577-0199" },
  { label: "청소년상담전화", phone: "1388" },
  { label: "긴급신고", phone: "119" },
];
