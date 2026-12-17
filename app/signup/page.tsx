import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "../../lib/auth";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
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
          <h1 className="auth-title">Create your workspace</h1>
          <p className="auth-subtitle">
            Spin up an isolated agency workspace with kanban stages, project budgets, and tool
            tracking.
          </p>

          <SignupForm />

          <p className="auth-switch">
            Already have a workspace? <Link href="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
