"use client";

import { ArrowRight, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/auth-client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Enter the email address you sign in with.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    const { error: requestError } = await authClient.requestPasswordReset({
      email: cleanEmail,
      redirectTo: "/reset-password",
    });

    setIsSubmitting(false);

    if (requestError) {
      setError(
        requestError.status === 429
          ? "Too many reset requests. Wait a minute and try again."
          : requestError.message || "Couldn't send the reset email. Try again.",
      );
      return;
    }

    setSentTo(cleanEmail);
  }

  if (sentTo) {
    return (
      <div className="auth-notice" role="status">
        <MailCheck size={18} className="auth-notice-icon" aria-hidden="true" />
        <div>
          <strong>Check your inbox</strong>
          If an account exists for {sentTo}, a reset link is on its way. It works for one hour
          and only once. Nothing there after a few minutes? Check spam, or{" "}
          <button
            type="button"
            className="auth-inline-btn"
            onClick={() => {
              setSentTo("");
              setEmail(sentTo);
            }}
          >
            send it again
          </button>
          .
        </div>
      </div>
    );
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <label className="form-field">
        <span className="form-label">Work Email</span>
        <input
          className="form-input"
          type="email"
          autoComplete="email"
          placeholder="you@agency.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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
        <button className="btn-primary auth-btn-link" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Sending..." : "Send Reset Link"}
          {!isSubmitting ? <ArrowRight size={14} aria-hidden="true" /> : null}
        </button>
      </div>
    </form>
  );
}
