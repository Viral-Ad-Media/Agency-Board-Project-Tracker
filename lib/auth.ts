import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { authSchema, getDb, isDatabaseConfigured } from "./db";
import { passwordResetEmail, sendEmail } from "./email";

const RESET_PASSWORD_TOKEN_TTL_SECONDS = 60 * 60;

function resolveBaseUrl(): string {
  const raw =
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.RENDER_EXTERNAL_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function resolveTrustedOrigins(baseUrl: string): string[] {
  const candidates = [
    baseUrl,
    process.env.BETTER_AUTH_URL?.trim(),
    process.env.RENDER_EXTERNAL_URL?.trim(),
  ].filter((value): value is string => Boolean(value));

  return Array.from(new Set(candidates.map((url) => url.replace(/\/+$/, ""))));
}

function createAuthInstance() {
  const baseURL = resolveBaseUrl();
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("BETTER_AUTH_SECRET must be set in production.");
  }

  return betterAuth({
    baseURL,
    secret: secret || "dev-only-better-auth-secret-change-in-production-32chars",
    trustedOrigins: resolveTrustedOrigins(baseURL),
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: authSchema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
      resetPasswordTokenExpiresIn: RESET_PASSWORD_TOKEN_TTL_SECONDS,
      // A reset signs the account out everywhere, including whoever knew the
      // old password.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        // Deliberately not awaited. Better Auth awaits this callback, so waiting
        // on the email API would make known addresses answer slower than unknown
        // ones, and a delivery failure would surface as an error only for real
        // accounts. Either would reveal who has an account. Failures are logged
        // for the operator instead.
        void sendEmail({
          to: user.email,
          ...passwordResetEmail({
            name: user.name,
            url,
            expiresInMinutes: RESET_PASSWORD_TOKEN_TTL_SECONDS / 60,
          }),
        }).catch((error: unknown) => {
          console.error("Password reset email failed:", error);
        });
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    advanced: {
      useSecureCookies: baseURL.startsWith("https://"),
    },
    plugins: [nextCookies()],
  });
}

export type AuthInstance = ReturnType<typeof createAuthInstance>;

type GlobalAuthCache = typeof globalThis & {
  __agencyBoardAuth?: AuthInstance;
};

const globalCache = globalThis as GlobalAuthCache;

export function getAuth(): AuthInstance {
  if (!globalCache.__agencyBoardAuth) {
    globalCache.__agencyBoardAuth = createAuthInstance();
  }
  return globalCache.__agencyBoardAuth;
}

export async function getServerSession() {
  if (!isDatabaseConfigured()) return null;

  return getAuth().api.getSession({
    headers: await headers(),
  });
}
