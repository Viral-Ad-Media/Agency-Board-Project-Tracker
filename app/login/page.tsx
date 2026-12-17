import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getServerSession } from "../../lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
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
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">Sign in to open your agency&apos;s board and projects.</p>

          <Suspense fallback={<div className="auth-loading-skeleton" aria-hidden="true" />}>
            <LoginForm />
          </Suspense>

          <p className="auth-switch">
            New to Agency Board? <Link href="/signup">Create a workspace</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
