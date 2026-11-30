export default function Home() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <h1 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
          오늘 하루, 한 줄로 남겨 보세요
        </h1>
        <p className="text-base leading-relaxed text-ink-soft sm:text-lg">
          AI 공감 다이어리는 하루 동안 있었던 일을 짧게 적으면, AI가 감정을
          살피고 판단이나 훈계 없이 따뜻한 공감의 말을 건네는 공간입니다.
        </p>
      </div>
      <button
        type="button"
        className="inline-flex w-fit items-center justify-center rounded-control bg-accent-strong px-6 py-3 text-base font-medium text-accent-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
      >
        구글 계정으로 로그인
      </button>
    </div>
  );
}
