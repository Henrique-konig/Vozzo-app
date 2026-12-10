import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { env } from "./env";
import { usernameBase } from "./domain/username";

const google =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
    : {};
const github =
  env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
    ? { github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } }
    : {};

export const e2eAuth = process.env.E2E_AUTH === "true" && process.env.VERCEL !== "1";
export const enabledProviders = [...Object.keys(google), ...Object.keys(github)] as ("google" | "github")[];

async function uniqueUsername(source: string) {
  const base = usernameBase(source);
  for (let i = 0; i < 5; i++) {
    const candidate = i === 0 ? base : `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
    if (!(await db.user.findUnique({ where: { username: candidate }, select: { id: true } }))) return candidate;
  }
  return `${base}_${Date.now().toString(36)}`.slice(0, 20);
}

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(db, { provider: "postgresql" }),
  socialProviders: { ...google, ...github },
  // Only for local/CI end-to-end tests. Never set E2E_AUTH in production (MVP = OAuth only).
  emailAndPassword: { enabled: process.env.E2E_AUTH === "true" && process.env.VERCEL !== "1" },
  session: { cookieCache: { enabled: true, maxAge: 5 * 60 } }, // fewer DB hits (Neon compute)
  // Off only for the local e2e suite, which signs up a dozen users from one IP in a minute.
  rateLimit: { enabled: !e2eAuth, window: 60, max: 30 },
  user: {
    additionalFields: {
      username: { type: "string", required: false, input: false },
      timezone: { type: "string", required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: { ...user, username: await uniqueUsername(user.name || user.email) },
        }),
      },
    },
  },
  plugins: [nextCookies()],
});

/** Session for this request (deduped per render). */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Data access layer: returns the user id or redirects to login. */
export async function requireUserId(): Promise<string> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session.user.id;
}
