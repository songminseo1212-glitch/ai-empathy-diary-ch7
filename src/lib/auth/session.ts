// 2026-11-30 22:09 KST
// 세션에서 userId(구글 계정 고유 ID)를 꺼내는 함수. 근거는 src/auth.ts 주석 참고.

import { auth } from "@/auth";

export async function getSessionUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
