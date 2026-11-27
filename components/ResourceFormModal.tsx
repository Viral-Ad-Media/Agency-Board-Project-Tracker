import { AlertCircle, X } from "lucide-react";
import type { FormEvent } from "react";
import { Modal } from "./Modal";
import { Tooltip } from "./Tooltip";
import { sanitizeExternalUrl } from "../lib/security";
import {
  BILLING_CYCLES,
  RESOURCE_CATEGORIES,
  RESOURCE_STATUSES,
  billingCycleLabel,
  resourceCategoryLabel,
  resourceStatusLabel,
  type BillingCycle,
  type ResourceCategory,
  type ResourceStatus,
  type TeamMemberDef,
} from "../lib/tasks";

export type ResourceFormState = {
  name: string;
  category: ResourceCategory;
  cost: string;
  billingCycle: BillingCycle;
  status: ResourceStatus;
  renewalDate: string;
  url: string;
  notes: string;
  ownerId: string;
};

type ResourceFormField = keyof ResourceFormState;

type ResourceFormModalProps = {
  isOpen: boolean;
  isEditing: boolean;
  formData: ResourceFormState;
  isInvalid: boolean;
  teamMembers: TeamMemberDef[];
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onFieldChange: (field: ResourceFormField, value: string) => void;
};

export function ResourceFormModal({
  isOpen,
  isEditing,
  formData,
  isInvalid,
  teamMembers,
  onClose,
  onSubmit,
  onFieldChange,
}: ResourceFormModalProps) {
  const title = isEditing ? "Edit Subscription" : "Add Subscription";
  const urlInvalid =
    Boolean(formData.url.trim()) && sanitizeExternalUrl(formData.url) === null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} ariaLabel={title}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            <p className="modal-subtitle">
              Track recurring software, infrastructure, and vendor renewals across your studio.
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
            <span className="form-label">Tool / Service Name *</span>
            <input
              className={`form-input${isInvalid && !formData.name.trim() ? " invalid" : ""}`}
              type="text"
              maxLength={160}
              placeholder="e.g. Figma Organization"
              value={formData.name}
              onChange={(event) => onFieldChange("name", event.target.value)}
              data-autofocus
              required
            />
          </label>

          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Category</span>
              <select
                className="form-select"
                value={formData.category}
                onChange={(event) => onFieldChange("category", event.target.value)}
              >
                {RESOURCE_CATEGORIES.map((category) => (
                  <option value={category} key={category}>
                    {resourceCategoryLabel(category)}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span className="form-label">Status</span>
              <select
                className="form-select"
                value={formData.status}
                onChange={(event) => onFieldChange("status", event.target.value)}
              >
                {RESOURCE_STATUSES.map((status) => (
                  <option value={status} key={status}>
                    {resourceStatusLabel(status)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Cost (USD)</span>
              <input
                className="form-input"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.cost}
                onChange={(event) => onFieldChange("cost", event.target.value)}
              />
            </label>

            <label className="form-field">
              <span className="form-label">Billing Cycle</span>
              <select
                className="form-select"
                value={formData.billingCycle}
                onChange={(event) => onFieldChange("billingCycle", event.target.value)}
              >
                {BILLING_CYCLES.map((cycle) => (
                  <option value={cycle} key={cycle}>
                    {billingCycleLabel(cycle)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Next Renewal</span>
              <input
                className="form-input"
                type="date"
                value={formData.renewalDate}
                onChange={(event) => onFieldChange("renewalDate", event.target.value)}
              />
            </label>

            <label className="form-field">
              <span className="form-label">Owner</span>
              <select
                className="form-select"
                value={formData.ownerId}
                onChange={(event) => onFieldChange("ownerId", event.target.value)}
              >
                <option value="">Unassigned</option>
                {teamMembers.map((member) => (
                  <option value={member.id} key={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="form-field">
            <span className="form-label">Vendor URL</span>
            <input
              className={`form-input${urlInvalid ? " invalid" : ""}`}
              type="url"
              placeholder="https://figma.com"
              value={formData.url}
              onChange={(event) => onFieldChange("url", event.target.value)}
            />
          </label>

          <label className="form-field">
            <span className="form-label">Notes</span>
            <textarea
              className="form-textarea"
              placeholder="Seat count, billing contact, plan tier..."
              value={formData.notes}
              onChange={(event) => onFieldChange("notes", event.target.value)}
            />
          </label>

          {urlInvalid ? (
            <p className="form-error-banner" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>Enter a valid http:// or https:// website link.</span>
            </p>
          ) : null}

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={urlInvalid}>
              {isEditing ? "Save Changes" : "Add Subscription"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
