import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { getServerSession } from "../../../lib/auth";
import { isDatabaseConfigured } from "../../../lib/db";
import { getInviteInfoByToken } from "../../../lib/workspace-server";
import { InviteAcceptPanel } from "./InviteAcceptPanel";

export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!isDatabaseConfigured()) {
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
            <h1 className="auth-title">Database isn&apos;t configured yet</h1>
            <p className="auth-subtitle">This workspace can&apos;t accept invites until it is.</p>
          </div>
        </div>
      </main>
    );
  }

  const session = await getServerSession();
  const user = session?.user ?? null;

  let invite: Awaited<ReturnType<typeof getInviteInfoByToken>> = null;
  let loadError = "";

  if (UUID_PATTERN.test(token)) {
    try {
      invite = await getInviteInfoByToken(token);
    } catch (error) {
      loadError = error instanceof Error ? error.message : "Something went wrong.";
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
          {invite ? (
            <>
              <p className="mk-eyebrow" style={{ marginBottom: 8 }}>
                Workspace Invitation
              </p>
              <h1 className="auth-title">Join {invite.workspaceName}</h1>
              <p className="auth-subtitle">
                {invite.status === "active"
                  ? "This invitation has already been accepted."
                  : `You've been invited to collaborate as ${invite.email}.`}
              </p>
              {invite.status === "invited" ? (
                <InviteAcceptPanel
                  token={token}
                  email={invite.email}
                  isLoggedIn={Boolean(user)}
                  currentUserEmail={user?.email ?? ""}
                />
              ) : (
                <div className="form-actions" style={{ marginTop: 24 }}>
                  <Link href="/login" className="btn-primary auth-btn-link">
                    Go to Sign In
                  </Link>
                </div>
              )}
            </>
          ) : (
            <>
              <h1 className="auth-title">Invite not found</h1>
              <p className="auth-subtitle">
                {loadError || "This invite link is invalid, already used, or expired."}
              </p>
              <div className="form-actions" style={{ marginTop: 24 }}>
                <Link href="/" className="btn-secondary auth-btn-link">
                  Back to Home
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
