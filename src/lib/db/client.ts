// 2026-11-30 22:09 KST
// Supabase Transaction pooler(포트 6543) 연결. Transaction 모드는 prepared statement를
// 지원하지 않으므로 prepare: false로 둔다. 서버리스 환경을 고려해 연결 수도 작게 잡는다.
// DATABASE_URL 값은 로그에 남기지 않는다.

import postgres from "postgres";

function createClient() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL 환경 변수가 설정되어 있지 않습니다.");
  }
  return postgres(databaseUrl, {
    prepare: false,
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10,
  });
}

// Next.js 개발 서버의 모듈 재평가(HMR)로 클라이언트가 여러 번 만들어지는 것을 막기 위해
// globalThis에 캐싱해 재사용한다.
const globalForSql = globalThis as unknown as {
  __diarySql?: ReturnType<typeof createClient>;
};

// 실제 쿼리를 보내기 전까지는 연결을 만들지 않는다
// (DATABASE_URL이 없는 환경에서 이 모듈을 import만 해도 터지지 않도록).
export function getSql() {
  return globalForSql.__diarySql ?? (globalForSql.__diarySql = createClient());
}
