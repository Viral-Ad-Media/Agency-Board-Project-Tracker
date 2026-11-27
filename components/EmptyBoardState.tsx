import { Columns3, FolderKanban, Plus, Users } from "lucide-react";

type EmptyBoardStateProps = {
  onAddTask: () => void;
};

export function EmptyBoardState({ onAddTask }: EmptyBoardStateProps) {
  return (
    <section className="empty-board" aria-label="No tasks yet">
      <div className="empty-board-card">
        <div className="empty-board-icon" aria-hidden="true">
          <Columns3 size={24} />
        </div>
        <h2 className="empty-board-title">Your production board is ready</h2>
        <p className="empty-board-message">
          Add your first client deliverable to start moving work across stages, breaking down
          subtasks, and tracking deadlines.
        </p>

        <div className="empty-board-steps">
          <div className="empty-board-step">
            <Columns3 size={14} aria-hidden="true" />
            <span>Drag cards across custom workflow stages</span>
          </div>
          <div className="empty-board-step">
            <FolderKanban size={14} aria-hidden="true" />
            <span>Link deliverables to scoped client projects</span>
          </div>
          <div className="empty-board-step">
            <Users size={14} aria-hidden="true" />
            <span>Assign teammates and attach briefs up to 10 MB</span>
          </div>
        </div>

        <button className="btn-primary empty-board-btn" type="button" onClick={onAddTask}>
          <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
          <span>Create First Task</span>
          <kbd className="btn-kbd" aria-hidden="true">
            N
          </kbd>
        </button>
      </div>
    </section>
  );
}
