import { AlertCircle, X } from "lucide-react";
import type { FormEvent } from "react";
import { Modal } from "./Modal";
import { Tooltip } from "./Tooltip";
import {
  PRIORITIES,
  getAvatarColor,
  getInitials,
  type BoardColumnDef,
  type Column,
  type InvalidField,
  type Project,
  type TaskFormState,
  type TeamMember,
  type TeamMemberDef,
} from "../lib/tasks";

type TextField = "name" | "client" | "desc" | "deadline" | "priority" | "projectId";

type TaskFormModalProps = {
  isOpen: boolean;
  isEditing: boolean;
  formData: TaskFormState;
  columns: BoardColumnDef[];
  selectedColumnId: Column;
  invalidFields: Set<InvalidField>;
  teamMembers: TeamMemberDef[];
  projects: Project[];
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onFieldChange: (field: TextField, value: string) => void;
  onColumnChange: (columnId: Column) => void;
  onToggleAssignee: (member: TeamMember) => void;
};

export function TaskFormModal({
  isOpen,
  isEditing,
  formData,
  columns,
  selectedColumnId,
  invalidFields,
  teamMembers,
  projects,
  onClose,
  onSubmit,
  onFieldChange,
  onColumnChange,
  onToggleAssignee,
}: TaskFormModalProps) {
  const title = isEditing ? "Edit Task" : "New Task";

  return (
    <Modal isOpen={isOpen} onClose={onClose} ariaLabel={title}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            <p className="modal-subtitle">
              {isEditing
                ? "Update deliverable details, stage, deadline, or assignees."
                : "Scope a new client deliverable and assign it to your team."}
            </p>
          </div>
          <Tooltip label="Close">
            <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </Tooltip>
        </div>

        <form className="form-grid" onSubmit={onSubmit} noValidate>
          <label className="form-field">
            <span className="form-label">Deliverable / Task Name *</span>
            <input
              className={`form-input${invalidFields.has("name") ? " invalid" : ""}`}
              type="text"
              placeholder="e.g. Q4 Brand Refresh — Hero Explorations"
              maxLength={240}
              value={formData.name}
              onChange={(event) => onFieldChange("name", event.target.value)}
              data-autofocus
              required
            />
          </label>

          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Client *</span>
              <input
                className={`form-input${invalidFields.has("client") ? " invalid" : ""}`}
                type="text"
                placeholder="e.g. Acme Corp"
                maxLength={160}
                value={formData.client}
                onChange={(event) => onFieldChange("client", event.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span className="form-label">Stage</span>
              <select
                className="form-select"
                value={selectedColumnId}
                onChange={(event) => onColumnChange(event.target.value)}
              >
                {columns.map((column) => (
                  <option value={column.id} key={column.id}>
                    {column.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {projects.length > 0 ? (
            <label className="form-field">
              <span className="form-label">Project</span>
              <select
                className="form-select"
                value={formData.projectId}
                onChange={(event) => onFieldChange("projectId", event.target.value)}
              >
                <option value="">Standalone (No Project)</option>
                {projects.map((project) => (
                  <option value={project.id} key={project.id}>
                    {project.name}
                    {project.client ? ` — ${project.client}` : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Deadline *</span>
              <input
                className={`form-input${invalidFields.has("deadline") ? " invalid" : ""}`}
                type="date"
                value={formData.deadline}
                onChange={(event) => onFieldChange("deadline", event.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span className="form-label">Priority *</span>
              <select
                className={`form-select${invalidFields.has("priority") ? " invalid" : ""}`}
                value={formData.priority}
                onChange={(event) => onFieldChange("priority", event.target.value)}
                required
              >
                <option value="">Select priority...</option>
                {PRIORITIES.map((priority) => (
                  <option value={priority} key={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="form-field">
            <span className="form-label">Brief / Notes</span>
            <textarea
              className="form-textarea"
              placeholder="Deliverable specs, Figma link, acceptance criteria..."
              maxLength={5000}
              value={formData.desc}
              onChange={(event) => onFieldChange("desc", event.target.value)}
            />
          </label>

          <div className="form-field">
            <span className="form-label">Assignees *</span>
            <div
              className={`assignee-checkbox-grid${invalidFields.has("assignees") ? " invalid" : ""}`}
            >
              {teamMembers.map((member) => {
                const checked = formData.assignees.includes(member.id);
                return (
                  <label className={`assignee-checkbox${checked ? " selected" : ""}`} key={member.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleAssignee(member.id)}
                    />
                    <span
                      className="assignee-avatar"
                      style={{ background: getAvatarColor(teamMembers, member.id) }}
                      aria-hidden="true"
                    >
                      {getInitials(member.name)}
                    </span>
                    <span className="assignee-checkbox-name">{member.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {invalidFields.size > 0 ? (
            <p className="form-error-banner" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>Please complete the highlighted required fields above.</span>
            </p>
          ) : null}

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {isEditing ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
