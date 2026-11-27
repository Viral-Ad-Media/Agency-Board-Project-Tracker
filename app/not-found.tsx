import { ArrowLeft, LayoutGrid } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <Link href="/" className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            <LayoutGrid size={16} strokeWidth={2.4} />
          </span>
          <span className="brand-name">Agency Board</span>
        </Link>

        <div className="auth-card">
          <p className="mk-eyebrow" style={{ marginBottom: 8 }}>
            404 · Page not found
          </p>
          <h1 className="auth-title">That route doesn&apos;t exist</h1>
          <p className="auth-subtitle">
            The link may have moved, expired, or been mistyped. Head back to your workspace or the
            home page.
          </p>

          <div className="form-actions" style={{ marginTop: 24 }}>
            <Link href="/" className="btn-primary auth-btn-link">
              <ArrowLeft size={14} aria-hidden="true" />
              Back to Agency Board
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
