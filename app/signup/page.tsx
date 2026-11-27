"use client";

import { ArrowRight, CheckCircle2, Eye, EyeOff, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/client";
import { bootstrapWorkspace } from "../../lib/workspace";

const MIN_PASSWORD_LENGTH = 8;

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanWorkspace = workspaceName.trim() || "My Agency";
    const cleanEmail = email.trim();

    if (!cleanName || !cleanEmail) {
      setError("Please fill in your name and work email.");
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    setError("");
    setIsSubmitting(true);

    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          workspace_name: cleanWorkspace,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
      },
    });

    if (signUpError) {
      setIsSubmitting(false);
      setError(signUpError.message);
      return;
    }

    if (!data.session) {
      setIsSubmitting(false);
      setNeedsConfirmation(true);
      return;
    }

    try {
      await bootstrapWorkspace(supabase, cleanWorkspace);
      router.push("/");
      router.refresh();
    } catch (bootstrapError) {
      setIsSubmitting(false);
      setError(
        bootstrapError instanceof Error ? bootstrapError.message : "Something went wrong.",
      );
    }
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

          {needsConfirmation ? (
            <div className="auth-notice" role="status">
              <CheckCircle2 size={18} className="auth-notice-icon" aria-hidden="true" />
              <div>
                <strong>Verify your email to launch {workspaceName.trim() || "your workspace"}</strong>
                <p>
                  We sent a confirmation link to <strong>{email.trim()}</strong>. Click it and your
                  workspace will open automatically.
                </p>
              </div>
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
              <div className="form-row">
                <label className="form-field">
                  <span className="form-label">Your Name</span>
                  <input
                    className="form-input"
                    type="text"
                    autoComplete="name"
                    placeholder="Alex Rivera"
                    maxLength={120}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    autoFocus
                  />
                </label>

                <label className="form-field">
                  <span className="form-label">Agency / Workspace</span>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="Northstar Studio"
                    maxLength={120}
                    value={workspaceName}
                    onChange={(event) => setWorkspaceName(event.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="form-field">
                <span className="form-label">Work Email</span>
                <input
                  className="form-input"
                  type="email"
                  autoComplete="email"
                  placeholder="alex@northstar.studio"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label className="form-field">
                <span className="form-label">Password</span>
                <span className="password-input-wrap">
                  <input
                    className="form-input password-input"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={MIN_PASSWORD_LENGTH}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </span>
              </label>

              {error ? (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              ) : null}

              <div className="form-actions">
                <button className="btn-primary auth-btn-link" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Creating workspace..." : "Create Workspace"}
                  {!isSubmitting ? <ArrowRight size={14} aria-hidden="true" /> : null}
                </button>
              </div>
            </form>
          )}

          <p className="auth-switch">
            Already have a workspace? <Link href="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
