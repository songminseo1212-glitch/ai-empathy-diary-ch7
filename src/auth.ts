// 2026-11-30 22:09 KST
// Auth.js(v5, next-auth@5.0.0-beta.32) 설정. 구글 로그인만 쓰고 JWT 세션 방식이라
// 어댑터와 Auth.js용 표가 없다. clientId, clientSecret은 AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET
// 환경 변수에서 자동으로 읽힌다(next-auth의 AUTH_{PROVIDER}_{ID|SECRET} 자동 추론 규칙).
//
// userId(구글 계정 고유 ID)를 얻는 근거:
// - node_modules/@auth/core/lib/utils/providers.js의 defaultProfile이
//   구글 OIDC 프로필의 sub를 user.id로 쓴다(어댑터가 없으면 이 값이 그대로 쓰인다).
// - node_modules/@auth/core/lib/actions/callback/index.js가 그 user.id를
//   JWT의 sub 클레임(defaultToken.sub)으로 담는다.
// - 다만 기본 session 콜백은 session.user에 name, email, image만 돌려주고 id를
//   넣지 않는다(node_modules/@auth/core/lib/actions/session.js). 그래서 아래
//   session 콜백에서 token.sub를 session.user.id로 명시적으로 옮겨 담는다.
//   (src/lib/auth/session.ts가 이 값을 꺼내 쓴다.)

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const {
  handlers: { GET, POST },
  auth,
  signIn,
  signOut,
} = NextAuth({
  providers: [Google],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, profile }) {
      if (profile?.sub) {
        token.sub = profile.sub;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});
