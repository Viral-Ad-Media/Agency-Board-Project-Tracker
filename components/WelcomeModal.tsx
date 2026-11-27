import { LayoutGrid } from "lucide-react";
import { Modal } from "./Modal";

type WelcomeModalProps = {
  isOpen: boolean;
  onSkip: () => void;
  onStartTour: () => void;
};

export function WelcomeModal({ isOpen, onSkip, onStartTour }: WelcomeModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onSkip} ariaLabel="Welcome to Agency Board">
      <div className="modal confirm-modal welcome-modal">
        <div className="modal-header confirm-header">
          <div className="confirm-icon welcome-icon" aria-hidden="true">
            <LayoutGrid size={22} />
          </div>
          <h2 className="modal-title confirm-title">Welcome to Agency Board</h2>
          <p className="confirm-message">
            Your workspace is ready. Run client deliverables on the kanban board, scope project
            budgets, and track every SaaS tool your studio pays for.
          </p>
        </div>
        <ul className="welcome-points">
          <li>Press N anytime to create a task, or / to search the board</li>
          <li>Click any triage metric in the top bar to isolate overdue or due-soon work</li>
          <li>Invite teammates and customize workflow stages from the header</li>
        </ul>
        <div className="form-actions confirm-actions">
          <button className="btn-secondary" type="button" onClick={onSkip}>
            Jump In
          </button>
          <button
            className="btn-primary"
            type="button"
            data-autofocus
            onClick={onStartTour}
          >
            Take 30s Tour
          </button>
        </div>
      </div>
    </Modal>
  );
}
