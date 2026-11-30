<!-- 2026-11-30 21:50 KST -->

# src/styles/

담당: 화면(`frontend-developer`).

공통 디자인 값(색, 글꼴, 간격)과 전역 스타일을 둔다. 실제 값은 Tailwind 4의
`@theme` 블록으로 `src/app/globals.css`에 정의되어 있다. 이 문서는 그 값을
정한 이유와 색 조합별 명도 대비 계산 결과를 적는다.

## 색

따뜻하고 편안한 일기장 느낌을 위해 부드러운 종이색 배경과 따뜻한 갈색 계열
글자를 기본으로 하고, 위기 안내 영역만 차분하지만 눈에 띄는 색으로 구분한다.

| 토큰 | 값 | 용도 |
|---|---|---|
| `--color-paper` | `#FBF6EC` | 기본 배경(부드러운 종이색) |
| `--color-paper-soft` | `#F3EAD9` | 카드, 영역 구분용 배경 |
| `--color-ink` | `#4A3327` | 기본 본문 글자 |
| `--color-ink-soft` | `#6B5444` | 보조 설명 글자 |
| `--color-accent` | `#BA6B3D` | 장식용 포인트색(아이콘, 테두리, 18pt 굵은 글자 이상의 큰 제목에만) |
| `--color-accent-strong` | `#8C4A24` | 본문 크기 글자에도 쓸 수 있는 진한 포인트색(링크, 버튼 글자, 버튼 배경) |
| `--color-accent-foreground` | `#FFFFFF` | `--color-accent-strong` 배경 위의 글자 |
| `--color-border` | `#E3D4BC` | 장식용 테두리(글자색이 아니므로 AA 대비 기준 대상이 아님) |
| `--color-crisis-bg` | `#FBEAEA` | 위기 안내 영역 배경 |
| `--color-crisis-text` | `#8A1F1F` | 위기 안내 영역 글자 |
| `--color-crisis-border` | `#E2A9A3` | 위기 안내 영역 테두리(장식용) |

`--color-accent`(`#BA6B3D`)는 종이색 배경 위에서 일반 텍스트 기준(4.5:1)을
만족하지 못한다. 그래서 작은 본문 글자에는 쓰지 않고, 아이콘이나 테두리,
또는 큰 제목(18pt 굵게 이상, 큰 텍스트 기준 3:1)에만 쓴다. 본문 크기의
글자에 포인트색을 쓸 때는 `--color-accent-strong`을 쓴다.

### 명도 대비 계산표(WCAG 2.1 AA)

일반 텍스트는 4.5:1 이상, 큰 텍스트(18pt 굵게 또는 24pt 이상)는 3:1 이상이면
통과한다. 아래 값은 WCAG 상대 휘도 공식으로 계산했다.

| 배경 | 글자 | 대비 | 기준 | 결과 |
|---|---|---|---|---|
| `--color-paper` (`#FBF6EC`) | `--color-ink` (`#4A3327`) | 10.87:1 | 4.5:1 | 통과 |
| `--color-paper` (`#FBF6EC`) | `--color-ink-soft` (`#6B5444`) | 6.55:1 | 4.5:1 | 통과 |
| `--color-paper-soft` (`#F3EAD9`) | `--color-ink` (`#4A3327`) | 9.81:1 | 4.5:1 | 통과 |
| `--color-paper-soft` (`#F3EAD9`) | `--color-ink-soft` (`#6B5444`) | 5.91:1 | 4.5:1 | 통과 |
| `--color-paper` (`#FBF6EC`) | `--color-accent-strong` (`#8C4A24`) | 6.25:1 | 4.5:1 | 통과 |
| `--color-paper-soft` (`#F3EAD9`) | `--color-accent-strong` (`#8C4A24`) | 5.64:1 | 4.5:1 | 통과 |
| `--color-paper` (`#FBF6EC`) | `--color-accent` (`#BA6B3D`) | 3.71:1 | 3:1(큰 텍스트만) | 통과(큰 텍스트만, 본문 텍스트에는 쓰지 않음) |
| `--color-accent-strong` (`#8C4A24`, 버튼 배경) | `--color-accent-foreground` (`#FFFFFF`) | 6.73:1 | 4.5:1 | 통과 |
| `--color-crisis-bg` (`#FBEAEA`) | `--color-crisis-text` (`#8A1F1F`) | 7.86:1 | 4.5:1 | 통과 |
| `--color-paper` (`#FBF6EC`) | `--color-crisis-text` (`#8A1F1F`) | 8.49:1 | 4.5:1 | 통과 |
| `--color-paper-soft` (`#F3EAD9`) | `--color-crisis-text` (`#8A1F1F`) | 7.66:1 | 4.5:1 | 통과 |
| `--color-crisis-bg` (`#FBEAEA`) | `--color-ink-soft` (`#6B5444`) | 6.07:1 | 4.5:1 | 통과 |

## 글꼴

한국어 가독성을 기준으로 두 종류만 쓴다(`next/font/google`로 불러와 자체
호스팅한다).

- **본문(고딕)**: Noto Sans KR (`--font-sans`) — 본문 글자, 버튼, 안내 문구 등
  대부분의 UI 텍스트.
- **제목, 일기 문장 느낌(따뜻한 명조)**: Gowun Batang (`--font-serif`) — 앱
  이름, 화면 제목처럼 일기장 느낌을 강조할 자리에만 쓴다.

두 글꼴 모두 많이 쓰지 않도록 역할을 나눠 두 종류로 제한했다.

## 글자 크기 단계, 간격, 모서리 둥글기

- **글자 크기**: 별도 스케일을 새로 만들지 않고 Tailwind 4 기본 스케일을
  그대로 쓴다. 본문은 `text-base`(16px) 이상을 기준으로 하고, 보조 설명은
  `text-sm`(14px), 제목은 `text-xl`~`text-3xl`(20px~30px)을 쓴다.
- **간격**: Tailwind 4 기본 spacing 스케일(`p-4`, `gap-4`, `py-6`, `py-10`
  등)을 그대로 쓴다. 본문 영역은 좌우 `px-4`(휴대폰), `px-6`(태블릿 이상)
  여백을 두고, 위아래로는 `py-10` 정도의 넉넉한 여백을 둔다.
- **모서리 둥글기**: `--radius-card`(1.25rem, `rounded-card`)는 카드형
  영역에, `--radius-control`(0.75rem, `rounded-control`)은 버튼과 입력칸에
  쓴다.
