"use client";

import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/auth-client";
import { sanitizeNextPath } from "../../lib/security";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = sanitizeNextPath(searchParams.get("next"), "/");
  const callbackError = searchParams.get("error") ?? "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(callbackError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Enter both your email address and password.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    const { error: signInError } = await authClient.signIn.email({
      email: cleanEmail,
      password,
    });

    if (signInError) {
      setIsSubmitting(false);
      setError(signInError.message || "Invalid email or password.");
      return;
    }

    router.push(next);
    router.refresh();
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

      <label className="form-field">
        <span className="form-label">Password</span>
        <span className="password-input-wrap">
          <input
            className="form-input password-input"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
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

      <Link className="auth-forgot" href="/forgot-password">
        Forgot password?
      </Link>

      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form-actions">
        <button className="btn-primary auth-btn-link" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign In"}
          {!isSubmitting ? <ArrowRight size={14} aria-hidden="true" /> : null}
        </button>
      </div>
    </form>
  );
}
