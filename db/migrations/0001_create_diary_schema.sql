-- 2026-11-30 22:09 KST
-- diary 스키마와 diary.entries 표를 만든다(docs/API.md 6절 초안 기준).
-- 두 번 실행해도 안전하다(IF NOT EXISTS). 다른 스키마를 수정하거나 지우는 문장은 두지 않는다.

CREATE SCHEMA IF NOT EXISTS diary;

CREATE TABLE IF NOT EXISTS diary.entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  content varchar(200) NOT NULL,
  emotion varchar(20),
  empathy_message text NOT NULL,
  is_crisis boolean NOT NULL DEFAULT false,
  analysis_status varchar(10) NOT NULL DEFAULT 'ok',
  ai_model varchar(100),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 본인 일기 목록 조회(user_id 조건)용 인덱스.
CREATE INDEX IF NOT EXISTS entries_user_id_idx
  ON diary.entries (user_id);

-- 최신순 정렬(created_at)용 인덱스.
CREATE INDEX IF NOT EXISTS entries_created_at_idx
  ON diary.entries (created_at);

-- 목록 조회 쿼리(user_id = $1 ORDER BY created_at DESC, id DESC)를 그대로 받쳐주는 복합 인덱스.
CREATE INDEX IF NOT EXISTS entries_user_id_created_at_id_idx
  ON diary.entries (user_id, created_at DESC, id DESC);
