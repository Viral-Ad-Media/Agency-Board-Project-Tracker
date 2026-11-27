import { AlertTriangle, CheckCircle2, Clock, Layers, Plus } from "lucide-react";

export type StatusTriageFilter = "all" | "overdue" | "dueSoon" | "completed";

type SummaryStats = {
  total: number;
  overdue: number;
  dueSoon: number;
  completed: number;
};

type SummaryBarProps = {
  stats: SummaryStats;
  activeStatusFilter: StatusTriageFilter;
  onStatusFilterChange: (filter: StatusTriageFilter) => void;
  onAddTask: () => void;
};

export function SummaryBar({
  stats,
  activeStatusFilter,
  onStatusFilterChange,
  onAddTask,
}: SummaryBarProps) {
  const completionPct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  function toggleFilter(target: StatusTriageFilter) {
    if (target === "all") {
      onStatusFilterChange("all");
      return;
    }
    onStatusFilterChange(activeStatusFilter === target ? "all" : target);
  }

  return (
    <section className="summary-bar" aria-label="Board triage summary" data-tour-id="summary-bar">
      <div className="summary-pills" role="group" aria-label="Quick status filters">
        <button
          type="button"
          className={`summary-stat total${activeStatusFilter === "all" ? " active" : ""}`}
          aria-pressed={activeStatusFilter === "all"}
          onClick={() => toggleFilter("all")}
        >
          <Layers size={13} className="summary-stat-icon" aria-hidden="true" />
          <span className="summary-stat-value">{stats.total}</span>
          <span className="summary-stat-label">All Tasks</span>
        </button>

        <button
          type="button"
          className={`summary-stat overdue${activeStatusFilter === "overdue" ? " active" : ""}${stats.overdue > 0 ? " has-alert" : ""}`}
          aria-pressed={activeStatusFilter === "overdue"}
          onClick={() => toggleFilter("overdue")}
        >
          <AlertTriangle size={13} className="summary-stat-icon" aria-hidden="true" />
          <span className="summary-stat-value">{stats.overdue}</span>
          <span className="summary-stat-label">Overdue</span>
        </button>

        <button
          type="button"
          className={`summary-stat duesoon${activeStatusFilter === "dueSoon" ? " active" : ""}`}
          aria-pressed={activeStatusFilter === "dueSoon"}
          onClick={() => toggleFilter("dueSoon")}
        >
          <Clock size={13} className="summary-stat-icon" aria-hidden="true" />
          <span className="summary-stat-value">{stats.dueSoon}</span>
          <span className="summary-stat-label">Due Soon</span>
        </button>

        <button
          type="button"
          className={`summary-stat live${activeStatusFilter === "completed" ? " active" : ""}`}
          aria-pressed={activeStatusFilter === "completed"}
          onClick={() => toggleFilter("completed")}
        >
          <CheckCircle2 size={13} className="summary-stat-icon" aria-hidden="true" />
          <span className="summary-stat-value">{stats.completed}</span>
          <span className="summary-stat-label">Shipped</span>
        </button>
      </div>

      {stats.total > 0 ? (
        <div className="summary-progress" aria-label={`${completionPct}% of tasks shipped`}>
          <div className="summary-progress-track" aria-hidden="true">
            <div className="summary-progress-fill" style={{ width: `${completionPct}%` }} />
          </div>
          <span className="summary-progress-text">{completionPct}% complete</span>
        </div>
      ) : null}

      <div className="summary-spacer" />

      <button
        className="btn-add-task"
        type="button"
        data-tour-id="add-task-btn"
        onClick={onAddTask}
      >
        <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
        <span>New Task</span>
        <kbd className="btn-kbd" aria-hidden="true">
          N
        </kbd>
      </button>
    </section>
  );
}
