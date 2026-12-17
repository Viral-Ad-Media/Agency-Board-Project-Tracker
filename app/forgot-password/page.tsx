import { LayoutGrid } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "../../lib/auth";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset your password",
};

export default async function ForgotPasswordPage() {
  const session = await getServerSession();
  if (session?.user) {
    redirect("/");
  }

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
          <h1 className="auth-title">Reset your password</h1>
          <p className="auth-subtitle">
            Enter the email you sign in with and we&apos;ll send you a link to choose a new
            password.
          </p>

          <ForgotPasswordForm />

          <p className="auth-switch">
            Remembered it? <Link href="/login">Back to sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
