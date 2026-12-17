import { AlertCircle, X } from "lucide-react";
import type { FormEvent } from "react";
import { Modal } from "./Modal";
import { Tooltip } from "./Tooltip";
import { PROJECT_STATUSES, projectStatusLabel, type ProjectStatus } from "../lib/tasks";

export type ProjectFormState = {
  name: string;
  client: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  targetDate: string;
};

type ProjectFormField = keyof ProjectFormState;

type ProjectFormModalProps = {
  isOpen: boolean;
  isEditing: boolean;
  formData: ProjectFormState;
  isInvalid: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onFieldChange: (field: ProjectFormField, value: string) => void;
};

export function ProjectFormModal({
  isOpen,
  isEditing,
  formData,
  isInvalid,
  onClose,
  onSubmit,
  onFieldChange,
}: ProjectFormModalProps) {
  const title = isEditing ? "Edit Project" : "New Project";

  return (
    <Modal isOpen={isOpen} onClose={onClose} ariaLabel={title}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            <p className="modal-subtitle">
              {isEditing
                ? "Update timeline, client, or engagement status."
                : "Scope a client engagement to group tasks, requirements, and budget."}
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
            <span className="form-label">Project Name *</span>
            <input
              className={`form-input${isInvalid && !formData.name.trim() ? " invalid" : ""}`}
              type="text"
              maxLength={160}
              placeholder="e.g. Acme E-Commerce Relaunch"
              value={formData.name}
              onChange={(event) => onFieldChange("name", event.target.value)}
              data-autofocus
              required
            />
          </label>

          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Client</span>
              <input
                className="form-input"
                type="text"
                maxLength={160}
                placeholder="e.g. Acme Corp"
                value={formData.client}
                onChange={(event) => onFieldChange("client", event.target.value)}
              />
            </label>

            <label className="form-field">
              <span className="form-label">Status</span>
              <select
                className="form-select"
                value={formData.status}
                onChange={(event) => onFieldChange("status", event.target.value)}
              >
                {PROJECT_STATUSES.map((status) => (
                  <option value={status} key={status}>
                    {projectStatusLabel(status)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Start Date</span>
              <input
                className="form-input"
                type="date"
                value={formData.startDate}
                onChange={(event) => onFieldChange("startDate", event.target.value)}
              />
            </label>

            <label className="form-field">
              <span className="form-label">Target Launch</span>
              <input
                className="form-input"
                type="date"
                value={formData.targetDate}
                onChange={(event) => onFieldChange("targetDate", event.target.value)}
              />
            </label>
          </div>

          <label className="form-field">
            <span className="form-label">Scope Summary</span>
            <textarea
              className="form-textarea"
              placeholder="Deliverables, milestones, key stakeholders..."
              value={formData.description}
              onChange={(event) => onFieldChange("description", event.target.value)}
            />
          </label>

          {isInvalid && !formData.name.trim() ? (
            <p className="form-error-banner" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>Please enter a project name.</span>
            </p>
          ) : null}

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {isEditing ? "Save Changes" : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
