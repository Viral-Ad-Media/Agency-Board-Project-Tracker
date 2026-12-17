import { LayoutGrid } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Choose a new password",
  // The URL carries a single-use token; keep it out of search indexes.
  robots: { index: false, follow: false },
};

type ResetPasswordPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = firstValue(params.token);
  // Better Auth's /api/auth/reset-password/:token link redirects here with
  // ?token=… when the token is valid, or ?error=INVALID_TOKEN when it isn't.
  const linkIsUsable = Boolean(token) && !firstValue(params.error);

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <Link href="/" className="auth-brand" aria-label="Agency Board home">
          <span className="brand-mark" aria-hidden="true">
            <LayoutGrid size={16} strokeWidth={2.4} />
          </span>
          <span className="brand-name">Agency Board</span>
        </Link>

        <div className="auth-card">
          {linkIsUsable ? (
            <>
              <h1 className="auth-title">Choose a new password</h1>
              <p className="auth-subtitle">
                Use at least 8 characters. You&apos;ll be signed out on every device and can sign
                in again with the new password.
              </p>
              <ResetPasswordForm token={token} />
            </>
          ) : (
            <>
              <h1 className="auth-title">This link has expired</h1>
              <p className="auth-subtitle">
                Reset links work for one hour and only once. Request a new one and use the latest
                email.
              </p>
              <div className="form-actions">
                <Link className="btn-primary auth-btn-link" href="/forgot-password">
                  Send a New Link
                </Link>
              </div>
            </>
          )}

          <p className="auth-switch">
            <Link href="/login">Back to sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
