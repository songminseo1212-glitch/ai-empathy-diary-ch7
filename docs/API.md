<!-- 2026-11-30 21:55 KST -->

# API 계약서

1단계(뼈대)에서 정한 API 계약서다. `docs/PRD.md`의 확정값을 따른다. 2단계에서 백엔드, AI 연동, 화면 세 작업은 이 문서를 기준으로 동시에 진행한다.

이 문서가 정한 타입은 `src/types/`에 그대로 구현되어 있다. 문서와 타입이 달라지면 양쪽을 함께 고친다.

## 목차

1. 공통 규칙
2. 감정 분류
3. 위기 연락처
4. 엔드포인트
5. AI 모듈 함수 계약
6. DB 표 구조 초안

## 1. 공통 규칙

- 모든 요청, 응답 본문은 JSON이다.
- 인증은 세션(쿠키) 기반이다. 로그인하지 않은 상태로 아래 엔드포인트를 호출하면 항상 401을 돌려준다.
- 모든 일기 조회, 저장, 삭제, 재분석 쿼리는 `user_id = 세션 사용자` 조건을 반드시 포함한다. 다른 사용자의 일기 ID로 요청하면 **404**를 돌려준다(존재 여부를 알려주지 않는다). ID 형식 자체가 잘못된 경우(UUID 형식이 아님)는 **400**이다.
- 일기 쓰기 요청은 AI 분석이 끝날 때까지 기다린 뒤 분석 결과까지 포함한 응답을 한 번에 돌려준다(동기 방식). 화면은 응답을 기다리는 동안 로딩 안내를 보여 준다. 1차 모델 대기(최대 15초), 2차 모델 대기, DB 저장이 모두 끝나야 응답하므로, 해당 라우트에는 Vercel `maxDuration`을 넉넉히 설정해야 한다(PRD 5.5, 5.6).
- 성공 응답의 날짜, 시간 값은 ISO 8601 문자열(UTC)로 준다(`createdAt` 등).
- 오류 응답은 아래 형식으로 통일한다.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "일기 내용은 200자를 넘을 수 없습니다."
  }
}
```

| code | HTTP 상태 | 의미 |
|---|---|---|
| `UNAUTHORIZED` | 401 | 로그인하지 않은 상태 |
| `VALIDATION_ERROR` | 400 | 입력값이 비었거나, 글자 수를 넘었거나, 쿼리 파라미터나 ID 형식이 잘못됨 |
| `NOT_FOUND` | 404 | 일기가 없거나 다른 사용자의 일기임 |
| `INTERNAL_ERROR` | 500 | 서버, DB, AI 모듈에서 처리하지 못한 오류 |

## 2. 감정 분류

AI가 분석하는 감정은 6개로 고정한다(PRD 6절). 코드에서 쓰는 영문 식별자와 화면에 보여 줄 한국어 이름을 짝지어 정의한다(`src/types/emotion.ts`의 `EMOTION_LABELS`).

| 식별자(`EmotionId`) | 화면 표시 이름 |
|---|---|
| `joy` | 기쁨 |
| `sadness` | 슬픔 |
| `anger` | 분노 |
| `anxiety` | 불안 |
| `calm` | 평온 |
| `tired` | 지침 |

AI 분석이 실패한 일기는 `emotion`이 `null`이다.

## 3. 위기 연락처

위기로 판정된 일기에 항상 함께 보여 줄 상담 연락처다(PRD 7, 8절). AI가 만들지 않고 코드에 고정된 값을 쓴다.

**고정값이 정의되는 위치: `src/types/crisis.ts`의 `CRISIS_CONTACTS` 상수.** AI 모듈, 백엔드, 화면 모두 이 상수를 그대로 가져다 쓴다(각자 다시 적지 않는다).

| label | phone |
|---|---|
| 자살예방상담전화 | 109 |
| 정신건강위기상담전화 | 1577-0199 |
| 청소년상담전화 | 1388 |
| 긴급신고 | 119 |

화면에서 `tel:` 링크를 만들 때는 `phone` 값을 그대로 쓴다(하이픈이 있어도 `tel:` 링크에서 정상 동작한다).

## 4. 엔드포인트

### 4.1 일기 쓰기

```
POST /api/diary
```

**요청**

```json
{ "content": "오늘은 발표를 잘 마쳐서 마음이 가벼웠다" }
```

- `content`: 1자 이상 200자 이하(공백 포함), 공백만 있는 문자열은 허용하지 않는다.

**성공 응답(201)**

```json
{
  "id": "0f2a9c3e-6b7b-4d2a-9d8e-7e2a6a0b1c23",
  "content": "오늘은 발표를 잘 마쳐서 마음이 가벼웠다",
  "emotion": "joy",
  "empathyMessage": "발표를 무사히 마쳤다니 정말 다행이에요. 마음이 가벼워진 그 순간을 오래 기억해 주세요.",
  "isCrisis": false,
  "crisisContacts": null,
  "analysisStatus": "ok",
  "aiModel": "nvidia/nemotron-3-ultra-550b-a55b:free",
  "createdAt": "2026-11-30T12:00:00.000Z"
}
```

- 두 모델이 모두 실패해도 이 엔드포인트는 201로 응답한다(일기는 저장됨). 이때 `emotion: null`, `empathyMessage`는 기본 위로 문구, `analysisStatus: "ok"`가 아닌 `"failed"`, `aiModel: null`이다. `isCrisis`는 키워드 규칙만으로 계산된 값이다(AI 실패와 무관하게 유지).
- 위기로 판정되면(`isCrisis: true`) `crisisContacts`에 3절의 고정 배열이 그대로 들어간다. 위기가 아니면 `crisisContacts: null`이다.

**오류 응답**

| 상황 | 상태 | code |
|---|---|---|
| 로그인하지 않음 | 401 | `UNAUTHORIZED` |
| 빈 문자열, 공백만 있음, 200자 초과 | 400 | `VALIDATION_ERROR` |
| DB 저장 실패 등 | 500 | `INTERNAL_ERROR` |

### 4.2 목록 조회(최신순, 커서 페이지 나누기)

```
GET /api/diary?limit=20&cursor=0f2a9c3e-6b7b-4d2a-9d8e-7e2a6a0b1c23
```

- `limit`: 1~50, 생략하면 20.
- `cursor`: 생략하면 첫 페이지. 이전 응답의 `nextCursor` 값을 그대로 넣으면 다음 페이지를 받는다.
- 정렬은 `created_at DESC, id DESC`이고, 본인이 쓴 일기만 나온다.

**성공 응답(200)**

```json
{
  "items": [
    {
      "id": "0f2a9c3e-6b7b-4d2a-9d8e-7e2a6a0b1c23",
      "content": "오늘은 발표를 잘 마쳐서 마음이 가벼웠다",
      "emotion": "joy",
      "empathyMessage": "발표를 무사히 마쳤다니 정말 다행이에요.",
      "isCrisis": false,
      "crisisContacts": null,
      "analysisStatus": "ok",
      "aiModel": "nvidia/nemotron-3-ultra-550b-a55b:free",
      "createdAt": "2026-11-30T12:00:00.000Z"
    }
  ],
  "nextCursor": null
}
```

- 더 가져올 다음 페이지가 없으면 `nextCursor: null`이다.
- 기록이 하나도 없으면 `items: []`, `nextCursor: null`을 돌려준다(화면이 빈 상태 안내를 보여 준다).

**오류 응답**

| 상황 | 상태 | code |
|---|---|---|
| 로그인하지 않음 | 401 | `UNAUTHORIZED` |
| `limit`, `cursor` 형식이 잘못됨 | 400 | `VALIDATION_ERROR` |
| 서버 오류 | 500 | `INTERNAL_ERROR` |

### 4.3 단건 조회

```
GET /api/diary/:id
```

**성공 응답(200)**: 4.1과 같은 `DiaryEntry` 모양.

**오류 응답**

| 상황 | 상태 | code |
|---|---|---|
| 로그인하지 않음 | 401 | `UNAUTHORIZED` |
| `id`가 UUID 형식이 아님 | 400 | `VALIDATION_ERROR` |
| 일기가 없음, 또는 다른 사용자의 일기임 | 404 | `NOT_FOUND` |
| 서버 오류 | 500 | `INTERNAL_ERROR` |

### 4.4 삭제

```
DELETE /api/diary/:id
```

- 수정 기능은 없다(PRD 6절, 삭제만 제공).

**성공 응답(204)**: 본문 없음.

**오류 응답**

| 상황 | 상태 | code |
|---|---|---|
| 로그인하지 않음 | 401 | `UNAUTHORIZED` |
| `id`가 UUID 형식이 아님 | 400 | `VALIDATION_ERROR` |
| 일기가 없음, 또는 다른 사용자의 일기임 | 404 | `NOT_FOUND` |
| 서버 오류 | 500 | `INTERNAL_ERROR` |

### 4.5 다시 분석

```
POST /api/diary/:id/reanalyze
```

- 두 모델이 모두 실패해서 `analysisStatus: "failed"`로 저장된 일기를 나중에 다시 분석할 때 쓴다. 이미 `"ok"`인 일기에 호출해도 막지 않고 다시 분석해 최신 결과로 덮어쓴다(요청, 거부 로직을 추가로 두지 않는다).
- 요청 본문은 없다.
- 재분석 결과의 `isCrisis`는 **기존 값과 새 분석 결과를 OR로 계산**한다. 한 번 위기로 판정되면 재분석으로 위기 표시가 사라지지 않는다.

**성공 응답(200)**: 4.1과 같은 `DiaryEntry` 모양(갱신된 값).

**오류 응답**

| 상황 | 상태 | code |
|---|---|---|
| 로그인하지 않음 | 401 | `UNAUTHORIZED` |
| `id`가 UUID 형식이 아님 | 400 | `VALIDATION_ERROR` |
| 일기가 없음, 또는 다른 사용자의 일기임 | 404 | `NOT_FOUND` |
| AI 모듈, DB 오류 | 500 | `INTERNAL_ERROR` |

## 5. AI 모듈 함수 계약

AI 연동(`ai-integration-specialist`)이 `src/lib/ai/`에서 구현해 내보내고, 백엔드가 호출한다(실제 구현은 2단계 일. 이번 단계는 타입만 정한다, `src/types/ai.ts`).

```ts
// AI 연동이 구현해서 내보내는 함수
function analyzeDiaryEntry(content: string): Promise<AnalysisResult>
```

- **입력**: `content`(백엔드가 이미 검증을 마친, 1자 이상 200자 이하 문자열). AI 모듈은 글자 수나 빈 문자열 검증을 다시 하지 않는다.
- **반환 타입**(`AnalysisResult`, `src/types/ai.ts`):

```ts
interface AnalysisResult {
  status: "ok" | "failed";
  emotion: EmotionId | null;      // status가 "failed"면 null
  empathyMessage: string;         // AI 메시지 또는 기본 위로 문구. 항상 값이 있다
  isCrisis: boolean;              // 키워드 규칙 OR AI 판단
  aiModel: string | null;         // 실제로 응답한 모델 id. status가 "failed"면 null
}
```

- **실패 처리 방식(확정)**: 1차, 2차 모델이 모두 실패해도 `analyzeDiaryEntry`는 **예외를 던지지 않는다.** 항상 `AnalysisResult`를 반환하되 `status: "failed"`, `emotion: null`, `aiModel: null`, `empathyMessage`는 미리 정한 기본 위로 문구로 채운다. 백엔드는 이 반환값을 그대로 저장하면 되고, 별도의 `try/catch` 분기로 저장 여부를 바꾸지 않는다.
- `isCrisis`는 키워드 규칙(코드로 둔 자해, 극단적 선택 관련 표현 목록)과 AI의 위기 판단 중 **하나라도** `true`면 `true`다. AI 호출 자체가 실패해도 키워드 규칙은 항상 계산되므로 `isCrisis`가 키워드에 걸리면 `status: "failed"`여도 `true`가 된다.
- 위기 연락처 고정값은 AI 모듈이 만들지 않는다. 3절에서 정한 `src/types/crisis.ts`의 `CRISIS_CONTACTS`를 백엔드가 응답 조립 시 붙인다.
- 일기 내용, `OPENROUTER_API_KEY` 값은 로그에 남기지 않는다(PRD 5.1).

## 6. DB 표 구조 초안

실제 마이그레이션은 이번 단계에서 만들지 않는다(2단계 백엔드 일). 아래는 2단계에서 쓸 초안이다.

**`diary.entries`**

| 열 이름 | 타입 | 설명 |
|---|---|---|
| `id` | `uuid` (기본값 `gen_random_uuid()`) | 기본키 |
| `user_id` | `text` | 구글 계정 고유 ID(세션 사용자). 인덱스 필요 |
| `content` | `varchar(200)` | 일기 내용 |
| `emotion` | `varchar(20)`, null 허용 | 2절 `EmotionId` 중 하나, 분석 실패 시 null |
| `empathy_message` | `text` | AI 공감 메시지 또는 기본 위로 문구 |
| `is_crisis` | `boolean`, 기본값 `false` | 위기 판정 여부 |
| `analysis_status` | `varchar(10)`, 기본값 `'ok'` | `'ok'` \| `'failed'` |
| `ai_model` | `varchar(100)`, null 허용 | 실제로 응답한 모델 id |
| `created_at` | `timestamptz`, 기본값 `now()` | 작성 시각. 인덱스 필요 |

- `user_id`, `created_at`에 인덱스를 둔다(PLAN.md 2-A).
- 스키마는 `diary`로 고정하고(`CREATE SCHEMA IF NOT EXISTS diary;`), 다른 스키마를 건드리는 문장(`DROP`, `ALTER`, `public.` 참조 등)은 두지 않는다.
