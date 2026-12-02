import "server-only";
import type { NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { decode } from "next-auth/jwt";
import { cookies } from "next/headers";

export const authEnabled = Boolean(process.env.GITHUB_ID && process.env.GITHUB_SECRET);

export const authOptions: NextAuthOptions = {
  providers: authEnabled
    ? [
        GitHubProvider({
          clientId: process.env.GITHUB_ID!,
          clientSecret: process.env.GITHUB_SECRET!,
          authorization: { params: { scope: process.env.GITHUB_OAUTH_SCOPES || "read:user" } },
        }),
      ]
    : [],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.access_token) token.accessToken = account.access_token;
      if (profile && "login" in profile) token.login = String(profile.login);
      return token;
    },
    async session({ session, token }) {
      // Expose the login only. The access token never leaves the server.
      if (session.user) session.user.login = typeof token.login === "string" ? token.login : undefined;
      return session;
    },
  },
};

export interface Viewer {
  login: string;
  accessToken: string;
}

const COOKIE_NAMES = ["__Secure-next-auth.session-token", "next-auth.session-token"];

/**
 * Reads the signed-in GitHub user *and* their OAuth token on the server by decoding
 * the NextAuth JWT cookie directly (handles chunked cookies). Returns null if signed out.
 */
export async function getViewer(): Promise<Viewer | null> {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || !authEnabled) return null;
  const store = await cookies();

  for (const name of COOKIE_NAMES) {
    let raw = store.get(name)?.value;
    if (!raw) {
      const chunks = store
        .getAll()
        .filter((c) => c.name.startsWith(`${name}.`))
        .sort((a, b) => Number(a.name.split(".").pop()) - Number(b.name.split(".").pop()));
      if (chunks.length) raw = chunks.map((c) => c.value).join("");
    }
    if (!raw) continue;
    try {
      const token = await decode({ token: raw, secret });
      if (token && typeof token.login === "string" && typeof token.accessToken === "string") {
        return { login: token.login, accessToken: token.accessToken };
      }
    } catch {
      // stale / foreign cookie: treat as signed out
    }
  }
  return null;
}
