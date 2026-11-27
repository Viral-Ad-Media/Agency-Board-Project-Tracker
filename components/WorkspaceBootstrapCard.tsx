"use client";

import { ArrowRight, LayoutGrid, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "../lib/supabase/client";
import { bootstrapWorkspace } from "../lib/workspace";

type WorkspaceBootstrapCardProps = {
  defaultName?: string;
  userEmail?: string;
};

export function WorkspaceBootstrapCard({
  defaultName = "",
  userEmail = "",
}: WorkspaceBootstrapCardProps) {
  const router = useRouter();
  const [workspaceName, setWorkspaceName] = useState(defaultName);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      await bootstrapWorkspace(supabase, workspaceName.trim() || "My Agency");
      router.refresh();
    } catch (err) {
      setIsSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't create your workspace.");
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            <LayoutGrid size={16} strokeWidth={2.4} />
          </span>
          <span className="brand-name">Agency Board</span>
        </div>

        <div className="auth-card">
          <h1 className="auth-title">Finish setting up your workspace</h1>
          <p className="auth-subtitle">
            {userEmail ? (
              <>
                Signed in as <strong>{userEmail}</strong>. Name your agency workspace to generate
                your starter board, or open an invite link from a teammate.
              </>
            ) : (
              "Name your agency workspace to generate your starter workflow columns."
            )}
          </p>

          <form className="form-grid" onSubmit={handleCreate}>
            <label className="form-field">
              <span className="form-label">Workspace Name</span>
              <input
                className="form-input"
                type="text"
                placeholder="e.g. Northstar Studio"
                maxLength={120}
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                required
                autoFocus
              />
            </label>

            {error ? (
              <p className="auth-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="form-actions">
              <button
                type="button"
                className="btn-secondary auth-btn-link"
                onClick={handleSignOut}
                disabled={isSubmitting}
              >
                <LogOut size={14} aria-hidden="true" />
                Sign out
              </button>
              <button type="submit" className="btn-primary auth-btn-link" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Launch Workspace"}
                {!isSubmitting ? <ArrowRight size={14} aria-hidden="true" /> : null}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
