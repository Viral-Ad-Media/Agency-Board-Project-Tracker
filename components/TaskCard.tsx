import { Calendar, CheckSquare, FolderKanban, Paperclip } from "lucide-react";
import { memo, type DragEvent } from "react";
import { PipelineTrack } from "./PipelineTrack";
import {
  countCompleteStages,
  countCompleteSubtasks,
  daysUntilDeadline,
  formatDate,
  getAvatarColor,
  getInitials,
  getMemberName,
  getProjectName,
  isColumnComplete,
  isDueSoon,
  isOverdue,
  priorityClass,
  type BoardColumnDef,
  type Project,
  type Task,
  type TeamMemberDef,
} from "../lib/tasks";

const MAX_AVATAR_STACK = 3;

function formatDeadlinePill(task: Task, overdue: boolean, dueSoon: boolean): string {
  if (!task.deadline) return "No due date";
  const days = daysUntilDeadline(task);
  if (overdue && days !== null) {
    const absDays = Math.abs(days);
    return absDays === 1 ? "1d overdue" : `${absDays}d overdue`;
  }
  if (dueSoon && days !== null) {
    if (days === 0) return "Due today";
    if (days === 1) return "Tomorrow";
    return `In ${days}d`;
  }
  const formatted = formatDate(task.deadline);
  // Drop current year for compact card legibility
  const currentYear = String(new Date().getFullYear());
  return formatted.endsWith(` ${currentYear}`)
    ? formatted.slice(0, -(currentYear.length + 1))
    : formatted;
}

type TaskCardProps = {
  task: Task;
  columns: BoardColumnDef[];
  teamMembers: TeamMemberDef[];
  projects: Project[];
  isDragging: boolean;
  onOpenDetail: (taskId: string) => void;
  onToggleStage: (taskId: string, columnId: string) => void;
  onDragStart: (event: DragEvent<HTMLDivElement>, taskId: string) => void;
  onDragEnd: () => void;
};

export const TaskCard = memo(function TaskCard({
  task,
  columns,
  teamMembers,
  projects,
  isDragging,
  onOpenDetail,
  onToggleStage,
  onDragStart,
  onDragEnd,
}: TaskCardProps) {
  const overdue = isOverdue(task, columns);
  const dueSoon = !overdue && isDueSoon(task, columns);
  const completed = isColumnComplete(columns, task.column);
  const doneStages = countCompleteStages(task, columns);
  const doneSubtasks = countCompleteSubtasks(task);
  const projectName = task.projectId ? getProjectName(projects, task.projectId) : "";
  const visibleAssignees = task.assignees.slice(0, MAX_AVATAR_STACK);
  const overflowCount = task.assignees.length - visibleAssignees.length;

  return (
    <div
      className={`card${overdue ? " overdue" : ""}${completed ? " card-completed" : ""}${isDragging ? " dragging" : ""}`}
      data-id={task.id}
      draggable
      onDragStart={(event) => onDragStart(event, task.id)}
      onDragEnd={onDragEnd}
    >
      <button className="card-body" type="button" onClick={() => onOpenDetail(task.id)}>
        <span className="card-eyebrow-row">
          <span className="card-client">{task.client}</span>
          <span className={`priority-badge ${priorityClass(task.priority)}`}>
            <span className="priority-dot" aria-hidden="true" />
            {task.priority}
          </span>
        </span>

        <span className="card-name">{task.name}</span>

        {projectName ? (
          <span className="card-project-chip">
            <FolderKanban size={11} aria-hidden="true" />
            <span>{projectName}</span>
          </span>
        ) : null}

        <span className="card-meta">
          <span className="card-assignee">
            {visibleAssignees.length > 0 ? (
              <span className="assignee-avatar-stack">
                {visibleAssignees.map((memberId) => {
                  const memberName = getMemberName(teamMembers, memberId);
                  return (
                    <span
                      key={memberId}
                      className="assignee-avatar"
                      style={{ background: getAvatarColor(teamMembers, memberId) }}
                      title={memberName}
                    >
                      {getInitials(memberName)}
                    </span>
                  );
                })}
                {overflowCount > 0 ? (
                  <span className="assignee-avatar assignee-avatar-overflow">+{overflowCount}</span>
                ) : null}
              </span>
            ) : (
              <span className="card-unassigned">Unassigned</span>
            )}
          </span>

          <span className="card-signals">
            {task.attachments.length > 0 ? (
              <span
                className="card-signal-chip"
                title={`${task.attachments.length} attachment${task.attachments.length === 1 ? "" : "s"}`}
              >
                <Paperclip size={11} aria-hidden="true" />
                {task.attachments.length}
              </span>
            ) : null}

            {task.subtasks.length > 0 ? (
              <span
                className={`card-signal-chip${doneSubtasks === task.subtasks.length ? " all-done" : ""}`}
                title={`${doneSubtasks} of ${task.subtasks.length} subtasks complete`}
              >
                <CheckSquare size={11} aria-hidden="true" />
                {doneSubtasks}/{task.subtasks.length}
              </span>
            ) : null}

            {task.deadline ? (
              <span
                className={`card-deadline${overdue ? " overdue-text" : ""}${dueSoon ? " due-soon-text" : ""}`}
              >
                <Calendar size={11} aria-hidden="true" />
                {formatDeadlinePill(task, overdue, dueSoon)}
              </span>
            ) : null}
          </span>
        </span>
      </button>

      <div className="pipeline-section">
        <div className="pipeline-header-row">
          <span className="pipeline-summary">Stages</span>
          <span className="pipeline-fraction">
            {doneStages}/{columns.length}
          </span>
        </div>
        <PipelineTrack task={task} columns={columns} onToggleStage={onToggleStage} />
      </div>
    </div>
  );
});
