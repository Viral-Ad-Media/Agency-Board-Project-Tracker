"use client";

import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/auth-client";
import { bootstrapWorkspace } from "../../lib/workspace";

const MIN_PASSWORD_LENGTH = 8;

export function SignupForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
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

    const { error: signUpError } = await authClient.signUp.email({
      email: cleanEmail,
      password,
      name: cleanName,
    });

    if (signUpError) {
      setIsSubmitting(false);
      setError(signUpError.message || "Couldn't create your account.");
      return;
    }

    try {
      await bootstrapWorkspace(cleanWorkspace);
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
  );
}
