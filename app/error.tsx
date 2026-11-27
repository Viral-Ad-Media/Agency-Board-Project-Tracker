"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="confirm-icon" style={{ margin: "0 0 16px" }} aria-hidden="true">
          <AlertTriangle size={22} />
        </div>
        <h1 className="auth-title">Something hit a snag</h1>
        <p className="auth-subtitle">
          We couldn&apos;t finish rendering this view. Your workspace data is safe — try reloading
          this section or return home.
        </p>

        <div className="form-actions" style={{ marginTop: 24 }}>
          <Link href="/" className="btn-secondary auth-btn-link">
            Home
          </Link>
          <button type="button" className="btn-primary auth-btn-link" onClick={reset}>
            <RotateCcw size={14} aria-hidden="true" />
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
