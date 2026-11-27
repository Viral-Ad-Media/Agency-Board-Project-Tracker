import {
  Building2,
  ClipboardList,
  Columns3,
  CreditCard,
  FolderKanban,
  History,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { ActivityEntityType, ActivityEntry } from "../lib/tasks";

type ActivityLogViewProps = {
  activity: ActivityEntry[];
  currentUserId: string;
};

const ENTITY_ICONS: Record<ActivityEntityType, typeof ClipboardList> = {
  task: ClipboardList,
  project: FolderKanban,
  column: Columns3,
  member: Users,
  resource: CreditCard,
  workspace: Building2,
};

function formatRelativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(ms).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatExactTime(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ActivityLogView({ activity, currentUserId }: ActivityLogViewProps) {
  const [filter, setFilter] = useState<"all" | ActivityEntityType>("all");

  const filtered = useMemo(
    () => (filter === "all" ? activity : activity.filter((e) => e.entityType === filter)),
    [activity, filter],
  );

  return (
    <section className="projects-view" aria-label="Activity">
      <div className="projects-view-header">
        <div>
          <h2 className="projects-view-title">Workspace Activity</h2>
          <p className="projects-view-subtitle">
            Append-only dispatch of changes across tasks, projects, stages, roster, and tools.
          </p>
        </div>
      </div>

      {activity.length > 0 ? (
        <div className="subview-toolbar">
          <div className="pill-filter-group" role="group" aria-label="Filter activity by type">
            {(
              [
                ["all", "All"],
                ["task", "Tasks"],
                ["project", "Projects"],
                ["resource", "Subscriptions"],
                ["member", "Team"],
                ["column", "Stages"],
                ["workspace", "Workspace"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`pill-filter-btn${filter === key ? " active" : ""}`}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {activity.length === 0 ? (
        <div className="projects-empty">
          <div className="empty-board-icon" aria-hidden="true">
            <History size={22} />
          </div>
          <h3>No activity logged yet</h3>
          <p>Actions across tasks, projects, subscriptions, and teammates will appear here live.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="projects-empty">
          <p>No activity entries match that category yet.</p>
          <button type="button" className="btn-secondary" onClick={() => setFilter("all")}>
            Show all activity
          </button>
        </div>
      ) : (
        <ul className="activity-list">
          {filtered.map((entry) => {
            const Icon = ENTITY_ICONS[entry.entityType] ?? ClipboardList;
            const actorLabel = entry.actorId === currentUserId ? "You" : entry.actorName;

            return (
              <li className="activity-row" key={entry.id}>
                <span className={`activity-icon entity-${entry.entityType}`} aria-hidden="true">
                  <Icon size={14} />
                </span>
                <span className="activity-summary">
                  <strong>{actorLabel}</strong> {entry.summary}
                </span>
                <time
                  className="activity-time"
                  dateTime={new Date(entry.createdAt).toISOString()}
                  title={formatExactTime(entry.createdAt)}
                >
                  {formatRelativeTime(entry.createdAt)}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
