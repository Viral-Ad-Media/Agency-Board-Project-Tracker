"use client";

import { ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/auth-client";

const MIN_PASSWORD_LENGTH = 8;

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    const { error: resetError } = await authClient.resetPassword({
      newPassword: password,
      token,
    });

    setIsSubmitting(false);

    if (resetError) {
      setError(
        resetError.code === "INVALID_TOKEN"
          ? "This link has expired or was already used. Request a new one."
          : resetError.message || "Couldn't update your password. Try again.",
      );
      return;
    }

    setPassword("");
    setConfirm("");
    setIsDone(true);
    // Drop the spent token from the address bar and browser history.
    window.history.replaceState(null, "", "/reset-password?done=1");
  }

  if (isDone) {
    return (
      <>
        <div className="auth-notice" role="status">
          <CheckCircle2 size={18} className="auth-notice-icon" aria-hidden="true" />
          <div>
            <strong>Password updated</strong>
            You&apos;ve been signed out everywhere. Sign in with your new password.
          </div>
        </div>
        <div className="form-actions">
          <Link className="btn-primary auth-btn-link" href="/login">
            Sign In
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </>
    );
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <label className="form-field">
        <span className="form-label">New Password</span>
        <span className="password-input-wrap">
          <input
            className="form-input password-input"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={MIN_PASSWORD_LENGTH}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoFocus
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide passwords" : "Show passwords"}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </span>
      </label>

      <label className="form-field">
        <span className="form-label">Confirm New Password</span>
        <input
          className="form-input"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Type it again"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
        />
      </label>

      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form-actions">
        <button className="btn-primary auth-btn-link" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save New Password"}
          {!isSubmitting ? <ArrowRight size={14} aria-hidden="true" /> : null}
        </button>
      </div>
    </form>
  );
}
