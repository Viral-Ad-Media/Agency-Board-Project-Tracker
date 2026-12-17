import { Copy, Pencil, Trash2, X } from "lucide-react";
import { AttachmentList } from "./AttachmentList";
import { DetailItem } from "./DetailItem";
import { Modal } from "./Modal";
import type { ToastTone } from "./ToastRegion";
import { PipelineTrack } from "./PipelineTrack";
import { SubtaskChecklist } from "./SubtaskChecklist";
import { Tooltip } from "./Tooltip";
import {
  countCompleteStages,
  countCompleteSubtasks,
  findColumn,
  formatDate,
  getAvatarColor,
  getInitials,
  getMemberName,
  isColumnComplete,
  isDueSoon,
  isOverdue,
  priorityClass,
  type BoardColumnDef,
  type Column,
  type Project,
  type Task,
  type TaskAttachment,
  type TeamMember,
  type TeamMemberDef,
} from "../lib/tasks";

type TaskDetailModalProps = {
  task: Task | null;
  columns: BoardColumnDef[];
  teamMembers: TeamMemberDef[];
  projects: Project[];
  isUploadingAttachment: boolean;
  onClose: () => void;
  onEdit: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDuplicate: (taskId: string) => void;
  onToggleStage: (taskId: string, columnId: string) => void;
  onMoveColumn: (taskId: string, column: Column) => void;
  onChangeProject: (taskId: string, projectId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAssignSubtask: (taskId: string, subtaskId: string, assignee: "" | TeamMember) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onUploadAttachment: (taskId: string, file: File) => void;
  onDownloadAttachment: (attachment: TaskAttachment) => void;
  onDeleteAttachment: (taskId: string, attachmentId: string) => void;
  onNotify?: (message: string, tone?: ToastTone) => void;
};

export function TaskDetailModal({
  task,
  columns,
  teamMembers,
  projects,
  isUploadingAttachment,
  onClose,
  onEdit,
  onDelete,
  onDuplicate,
  onToggleStage,
  onMoveColumn,
  onChangeProject,
  onAddSubtask,
  onToggleSubtask,
  onAssignSubtask,
  onDeleteSubtask,
  onUploadAttachment,
  onDownloadAttachment,
  onDeleteAttachment,
  onNotify,
}: TaskDetailModalProps) {
  return (
    <Modal isOpen={Boolean(task)} onClose={onClose} ariaLabel={task?.name ?? "Task details"}>
      {task ? (
        <div className="modal modal-lg">
          <div className="modal-header">
            <div className="modal-header-main">
              <span className="detail-client-eyebrow">{task.client}</span>
              <h2 className="modal-title">{task.name}</h2>
              <div className="detail-pill-row">
                <span className={`priority-badge ${priorityClass(task.priority)}`}>
                  <span className="priority-dot" aria-hidden="true" />
                  {task.priority}
                </span>
                <label className="col-badge-select-wrap">
                  <span className="sr-only">Move to column</span>
                  <select
                    className="col-badge-select"
                    value={task.column}
                    onChange={(event) => onMoveColumn(task.id, event.target.value)}
                  >
                    {columns.map((column) => (
                      <option value={column.id} key={column.id}>
                        Stage: {column.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <Tooltip label="Close">
              <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
                <X size={16} />
              </button>
            </Tooltip>
          </div>

          <div className="detail-meta-grid">
            <div className="detail-section">
              <div className="detail-section-label">Assigned Team</div>
              <div className="detail-assignee-chips">
                {task.assignees.length > 0 ? (
                  task.assignees.map((memberId) => {
                    const memberName = getMemberName(teamMembers, memberId);
                    return (
                      <span className="detail-assignee-chip" key={memberId}>
                        <span
                          className="assignee-avatar"
                          style={{ background: getAvatarColor(teamMembers, memberId) }}
                        >
                          {getInitials(memberName)}
                        </span>
                        {memberName}
                      </span>
                    );
                  })
                ) : (
                  <span className="subtask-empty">Unassigned</span>
                )}
              </div>
            </div>

            <DetailItem label="Deadline" value={formatDate(task.deadline)} />

            {projects.length > 0 ? (
              <div className="detail-section">
                <div className="detail-section-label">Project</div>
                <select
                  className="form-select"
                  value={task.projectId}
                  onChange={(event) => onChangeProject(task.id, event.target.value)}
                >
                  <option value="">Standalone (No Project)</option>
                  {projects.map((project) => (
                    <option value={project.id} key={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="detail-section">
              <div className="detail-section-label">Schedule Health</div>
              <div className="detail-section-value">
                {isOverdue(task, columns) ? (
                  <span className="status-text danger">Overdue</span>
                ) : isColumnComplete(columns, task.column) ? (
                  <span className="status-text success">
                    {findColumn(columns, task.column)?.name ?? "Complete"}
                  </span>
                ) : isDueSoon(task, columns) ? (
                  <span className="status-text warning">Due Soon</span>
                ) : (
                  <span className="status-text">On Track</span>
                )}
              </div>
            </div>
          </div>

          <div className="detail-description-box">
            <div className="detail-section-label">Brief &amp; Notes</div>
            <p className="detail-description-text">
              {task.desc || "No brief or notes added yet."}
            </p>
          </div>

          <div className="detail-pipeline-section">
            <div className="detail-section-header">
              <span className="detail-pipeline-title">Workflow Stages</span>
              <span className="detail-section-counter">
                {countCompleteStages(task, columns)}/{columns.length} complete
              </span>
            </div>
            <PipelineTrack task={task} columns={columns} isDetail onToggleStage={onToggleStage} />
          </div>

          <div className="detail-pipeline-section">
            <div className="detail-section-header">
              <span className="detail-pipeline-title">Subtasks</span>
              {task.subtasks.length > 0 ? (
                <span className="detail-section-counter">
                  {countCompleteSubtasks(task)}/{task.subtasks.length} done
                </span>
              ) : null}
            </div>
            <SubtaskChecklist
              subtasks={task.subtasks}
              teamMembers={teamMembers}
              onAdd={(title) => onAddSubtask(task.id, title)}
              onToggle={(subtaskId) => onToggleSubtask(task.id, subtaskId)}
              onAssign={(subtaskId, assignee) => onAssignSubtask(task.id, subtaskId, assignee)}
              onDelete={(subtaskId) => onDeleteSubtask(task.id, subtaskId)}
            />
          </div>

          <div className="detail-pipeline-section">
            <div className="detail-section-header">
              <span className="detail-pipeline-title">Attachments</span>
              {task.attachments.length > 0 ? (
                <span className="detail-section-counter">{task.attachments.length}</span>
              ) : null}
            </div>
            <AttachmentList
              attachments={task.attachments}
              isUploading={isUploadingAttachment}
              onUpload={(file) => onUploadAttachment(task.id, file)}
              onDownload={onDownloadAttachment}
              onDelete={(attachmentId) => onDeleteAttachment(task.id, attachmentId)}
              onNotify={onNotify}
            />
          </div>

          <div className="detail-actions">
            <button className="btn-danger" type="button" onClick={() => onDelete(task.id)}>
              <Trash2 size={13.5} aria-hidden="true" />
              Delete
            </button>
            <Tooltip label="Clone this task and its subtasks">
              <button
                className="btn-secondary"
                type="button"
                onClick={() => onDuplicate(task.id)}
              >
                <Copy size={13.5} aria-hidden="true" />
                Duplicate
              </button>
            </Tooltip>
            <div className="detail-actions-spacer" />
            <button className="btn-secondary" type="button" onClick={onClose}>
              Close
            </button>
            <button className="btn-primary" type="button" onClick={() => onEdit(task.id)}>
              <Pencil size={13.5} aria-hidden="true" />
              Edit Task
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
