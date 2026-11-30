// 2026-11-30 22:12 KST
// 화면에서 날짜, 시간을 한국 시각(KST)으로 보여주기 위한 포맷 함수.

/** ISO 8601(UTC) 문자열을 한국 시각 기준 "2026년 11월 30일 오후 9:00" 형태로 바꾼다. */
export function formatKstDateTime(isoUtc: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(isoUtc));
}
