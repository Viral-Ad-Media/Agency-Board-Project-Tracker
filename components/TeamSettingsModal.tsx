import { Check, Copy, Plus, Trash2, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Modal } from "./Modal";
import { Tooltip } from "./Tooltip";
import { getAvatarColor, getInitials } from "../lib/tasks";
import { toTeamMemberDefs, type WorkspaceMember } from "../lib/workspace";

type TeamSettingsModalProps = {
  isOpen: boolean;
  members: WorkspaceMember[];
  memberCounts: Record<string, number>;
  isOwner: boolean;
  onClose: () => void;
  onRemove: (memberId: string) => void;
  onInvite: (email: string, name: string) => Promise<string>;
};

export function TeamSettingsModal({
  isOpen,
  members,
  memberCounts,
  isOwner,
  onClose,
  onRemove,
  onInvite,
}: TeamSettingsModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [lastInviteToken, setLastInviteToken] = useState<string | null>(null);

  const defs = useMemo(() => toTeamMemberDefs(members), [members]);

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail) return;

    setError("");
    setIsSubmitting(true);

    try {
      const token = await onInvite(trimmedEmail, trimmedName);
      setLastInviteToken(token);
      setName("");
      setEmail("");
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : "Couldn't send that invite.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function copyInviteLink(token: string) {
    const link = `${window.location.origin}/invite/${token}`;
    navigator.clipboard
      .writeText(link)
      .then(() => {
        setCopiedToken(token);
        window.setTimeout(
          () => setCopiedToken((current) => (current === token ? null : current)),
          2000,
        );
      })
      .catch(() => {
        window.prompt("Copy this invite link:", link);
      });
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} ariaLabel="Team Members">
      <div className="modal settings-modal">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Workspace Team</h2>
            <p className="modal-subtitle">
              Invite teammates by work email. Each member gets an isolated login and can be assigned
              to tasks, subtasks, and subscriptions.
            </p>
          </div>
          <Tooltip label="Close">
            <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </Tooltip>
        </div>

        <ul className="settings-list">
          {members.map((member) => {
            const count = memberCounts[member.id] ?? 0;
            const canRemove = isOwner && member.role !== "owner" && count === 0;

            return (
              <li className="settings-row member-row" key={member.id}>
                <span
                  className="assignee-avatar member-row-avatar"
                  style={{ background: getAvatarColor(defs, member.id) }}
                  aria-hidden="true"
                >
                  {getInitials(member.name)}
                </span>

                <span className="member-row-info">
                  <span className="member-row-top">
                    <span className="member-row-name">{member.name}</span>
                    {member.role === "owner" ? (
                      <span className="settings-role-badge">Owner</span>
                    ) : null}
                    <span
                      className={`settings-status ${
                        member.status === "active"
                          ? "settings-status-active"
                          : "settings-status-invited"
                      }`}
                    >
                      {member.status === "active" ? "Active" : "Invited"}
                    </span>
                  </span>
                  <span className="member-row-email">{member.email}</span>
                </span>

                <Tooltip label={`${count} assigned item${count === 1 ? "" : "s"}`}>
                  <span className="settings-count">{count}</span>
                </Tooltip>

                {isOwner ? (
                  <Tooltip
                    label={
                      member.role === "owner"
                        ? "Workspace owner can't be removed"
                        : count > 0
                          ? "Unassign from tasks & subtasks first"
                          : `Remove ${member.name}`
                    }
                  >
                    <button
                      className="icon-btn icon-btn-danger"
                      type="button"
                      disabled={!canRemove}
                      onClick={() => onRemove(member.id)}
                      aria-label={`Remove ${member.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </Tooltip>
                ) : null}
              </li>
            );
          })}
        </ul>

        {isOwner ? (
          <>
            <form className="settings-add team-invite-form" onSubmit={handleInviteSubmit}>
              <input
                className="form-input"
                type="text"
                maxLength={120}
                placeholder="Teammate name..."
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
              <input
                className="form-input"
                type="email"
                placeholder="work@agency.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <button
                className="btn-secondary settings-add-btn"
                type="submit"
                disabled={isSubmitting}
              >
                <Plus size={14} aria-hidden="true" />
                {isSubmitting ? "Creating..." : "Invite"}
              </button>
            </form>

            {error ? (
              <p className="auth-error" role="alert" style={{ marginBottom: 12 }}>
                {error}
              </p>
            ) : null}

            {lastInviteToken ? (
              <div className="settings-invite-link" role="status">
                <div className="settings-invite-copy">
                  <span className="settings-invite-label">Shareable invite link ready</span>
                  <code>{`${typeof window !== "undefined" ? window.location.origin : ""}/invite/${lastInviteToken}`}</code>
                </div>
                <button
                  className="btn-secondary settings-copy-btn"
                  type="button"
                  onClick={() => copyInviteLink(lastInviteToken)}
                >
                  {copiedToken === lastInviteToken ? (
                    <>
                      <Check size={13} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      Copy link
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </>
        ) : null}

        <div className="form-actions">
          <button className="btn-primary" type="button" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
