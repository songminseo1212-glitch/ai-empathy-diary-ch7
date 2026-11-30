// 2026-11-30 22:12 KST
// 위기로 판정된 일기에서 공감 메시지 바로 아래 이어서 보여주는 상담 연락처
// 안내 영역. 팝업이 아니라 같은 화면에 포함된다(PRD 3.5, 6절, docs/API.md 3절).
// 연락처 값은 항상 src/types/crisis.ts의 CRISIS_CONTACTS를 그대로 받아 쓴다.

import type { CrisisContact } from "@/types/crisis";

export function CrisisContacts({
  contacts,
  className = "",
}: {
  contacts: CrisisContact[];
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="상담 연락처 안내"
      className={`rounded-card border border-crisis-border bg-crisis-bg p-4 ${className}`}
    >
      <p className="text-base font-medium text-crisis-text">
        혼자 힘들어하지 않아도 괜찮아요. 아래 번호로 언제든 편하게 연락해 보세요.
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {contacts.map((contact) => (
          <li key={contact.phone}>
            <a
              href={`tel:${contact.phone}`}
              className="inline-flex items-center gap-2 text-base font-medium text-crisis-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
            >
              {contact.label} {contact.phone}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
