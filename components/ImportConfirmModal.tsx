import { Upload } from "lucide-react";
import { Modal } from "./Modal";

type ImportConfirmModalProps = {
  fileName: string | null;
  importCount: number;
  currentCount: number;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ImportConfirmModal({
  fileName,
  importCount,
  currentCount,
  onCancel,
  onConfirm,
}: ImportConfirmModalProps) {
  return (
    <Modal isOpen={Boolean(fileName)} onClose={onCancel} ariaLabel="Import Backup">
      {fileName ? (
        <div className="modal confirm-modal">
          <div className="modal-header confirm-header">
            <div className="confirm-icon import-icon" aria-hidden="true">
              <Upload size={22} />
            </div>
            <h2 className="modal-title confirm-title">Replace Board From Backup?</h2>
            <p className="confirm-message">
              Importing <strong>{fileName}</strong> will replace {currentCount}{" "}
              {currentCount === 1 ? "existing task" : "existing tasks"} with {importCount}{" "}
              {importCount === 1 ? "task" : "tasks"}.
            </p>
          </div>
          <div className="form-actions confirm-actions">
            <button
              className="btn-secondary"
              type="button"
              data-autofocus
              onClick={onCancel}
            >
              Cancel
            </button>
            <button className="btn-primary" type="button" onClick={onConfirm}>
              Replace Board
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
