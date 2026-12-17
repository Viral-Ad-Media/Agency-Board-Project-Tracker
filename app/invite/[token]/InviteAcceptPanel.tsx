"use client";

import { ArrowRight, Eye, EyeOff, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "../../../lib/auth-client";
import { acceptInvite } from "../../../lib/workspace";

const MIN_PASSWORD_LENGTH = 8;

type InviteAcceptPanelProps = {
  token: string;
  email: string;
  isLoggedIn: boolean;
  currentUserEmail?: string;
};

export function InviteAcceptPanel({
  token,
  email,
  isLoggedIn,
  currentUserEmail = "",
}: InviteAcceptPanelProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailMismatch =
    isLoggedIn &&
    Boolean(currentUserEmail) &&
    currentUserEmail.toLowerCase() !== email.toLowerCase();

  async function finishAccept() {
    await acceptInvite(token);
    router.push("/");
    router.refresh();
  }

  async function handleSwitchAccount() {
    setError("");
    setIsSubmitting(true);
    await authClient.signOut();
    setIsSubmitting(false);
    router.refresh();
  }

  async function handleAcceptAsIs() {
    setError("");
    setIsSubmitting(true);
    try {
      await finishAccept();
    } catch (acceptError) {
      setIsSubmitting(false);
      setError(acceptError instanceof Error ? acceptError.message : "Something went wrong.");
    }
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "signup") {
      if (!name.trim()) {
        setError("Please enter your name.");
        return;
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        setError(`Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`);
        return;
      }
    } else if (!password) {
      setError("Please enter your password.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    if (mode === "login") {
      const { error: signInError } = await authClient.signIn.email({ email, password });
      if (signInError) {
        setIsSubmitting(false);
        setError(signInError.message || "Invalid email or password.");
        return;
      }
    } else {
      const { error: signUpError } = await authClient.signUp.email({
        email,
        password,
        name: name.trim(),
      });
      if (signUpError) {
        setIsSubmitting(false);
        setError(signUpError.message || "Couldn't create your account.");
        return;
      }
    }

    try {
      await finishAccept();
    } catch (acceptError) {
      setIsSubmitting(false);
      setError(acceptError instanceof Error ? acceptError.message : "Something went wrong.");
    }
  }

  if (isLoggedIn) {
    if (emailMismatch) {
      return (
        <div className="form-grid" style={{ marginTop: 20 }}>
          <div className="auth-notice" role="alert">
            <div>
              <strong>Signed in with a different email</strong>
              <p>
                You&apos;re signed in as <strong>{currentUserEmail}</strong>, while this invite is
                for <strong>{email}</strong>. Sign out first to accept as {email}.
              </p>
            </div>
          </div>
          <div className="form-actions">
            <button
              className="btn-primary auth-btn-link"
              type="button"
              onClick={handleSwitchAccount}
              disabled={isSubmitting}
            >
              <LogOut size={14} aria-hidden="true" />
              {isSubmitting ? "Signing out..." : `Sign out & continue as ${email}`}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="form-grid" style={{ marginTop: 20 }}>
        <div className="form-actions">
          <button
            className="btn-primary auth-btn-link"
            type="button"
            onClick={handleAcceptAsIs}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Joining..." : "Accept Invite & Open Workspace"}
            {!isSubmitting ? <ArrowRight size={14} aria-hidden="true" /> : null}
          </button>
        </div>
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div className="auth-mode-toggle" role="tablist" aria-label="Account mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={`auth-mode-btn${mode === "signup" ? " active" : ""}`}
          onClick={() => {
            setMode("signup");
            setError("");
          }}
        >
          New Account
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={`auth-mode-btn${mode === "login" ? " active" : ""}`}
          onClick={() => {
            setMode("login");
            setError("");
          }}
        >
          Existing Account
        </button>
      </div>

      <form className="form-grid" onSubmit={handleAuthSubmit}>
        {mode === "signup" ? (
          <label className="form-field">
            <span className="form-label">Your Name</span>
            <input
              className="form-input"
              type="text"
              autoComplete="name"
              placeholder="Jordan Lee"
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              autoFocus
            />
          </label>
        ) : null}

        <label className="form-field">
          <span className="form-label">Invited Email</span>
          <input className="form-input" type="email" value={email} disabled readOnly />
        </label>

        <label className="form-field">
          <span className="form-label">Password</span>
          <span className="password-input-wrap">
            <input
              className="form-input password-input"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={mode === "signup" ? MIN_PASSWORD_LENGTH : undefined}
              placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoFocus={mode === "login"}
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
            {isSubmitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In & Join"
                : "Create Account & Join"}
            {!isSubmitting ? <ArrowRight size={14} aria-hidden="true" /> : null}
          </button>
        </div>
      </form>
    </>
  );
}
