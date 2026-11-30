// 2026-11-30 22:09 KST
// db/migrations/의 .sql 파일을 이름 순서대로 적용하는 스크립트.
// 실행: node --env-file=.env db/migrations/apply.mjs
// DATABASE_URL 값이나 쿼리 결과 행은 출력하지 않는다(파일 이름만 출력한다).

import postgres from "postgres";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const migrationsDir = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL 환경 변수가 설정되어 있지 않습니다.");
  }

  const files = (await readdir(migrationsDir))
    .filter((name) => name.endsWith(".sql"))
    .sort();

  const sql = postgres(databaseUrl, { prepare: false, max: 1 });

  try {
    for (const file of files) {
      const content = await readFile(path.join(migrationsDir, file), "utf8");
      console.log(`[마이그레이션] 적용 중: ${file}`);
      await sql.unsafe(content);
      console.log(`[마이그레이션] 완료: ${file}`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("[마이그레이션] 실패:", err.message);
  process.exitCode = 1;
});
