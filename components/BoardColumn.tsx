import { CheckCircle2, Plus } from "lucide-react";
import type { CSSProperties, DragEvent } from "react";
import { TaskCard } from "./TaskCard";
import { Tooltip } from "./Tooltip";
import type { BoardColumnDef, Column, Project, Task, TeamMemberDef } from "../lib/tasks";

type BoardColumnProps = {
  column: BoardColumnDef;
  columns: BoardColumnDef[];
  teamMembers: TeamMemberDef[];
  projects: Project[];
  accentColor: string;
  tasks: Task[];
  isFiltering: boolean;
  draggingId: string | null;
  isDragOver: boolean;
  onOpenTask: (taskId: string) => void;
  onQuickAddTask: (columnId: Column) => void;
  onToggleStage: (taskId: string, columnId: string) => void;
  onCardDragStart: (event: DragEvent<HTMLDivElement>, taskId: string) => void;
  onCardDragEnd: () => void;
  onColumnDragOver: (event: DragEvent<HTMLDivElement>, columnId: Column) => void;
  onColumnDragLeave: (event: DragEvent<HTMLDivElement>) => void;
  onColumnDrop: (event: DragEvent<HTMLDivElement>, columnId: Column) => void;
};

export function BoardColumn({
  column,
  columns,
  teamMembers,
  projects,
  accentColor,
  tasks,
  isFiltering,
  draggingId,
  isDragOver,
  onOpenTask,
  onQuickAddTask,
  onToggleStage,
  onCardDragStart,
  onCardDragEnd,
  onColumnDragOver,
  onColumnDragLeave,
  onColumnDrop,
}: BoardColumnProps) {
  return (
    <article
      className={`column${isDragOver ? " column-drag-target" : ""}`}
      data-col={column.id}
      style={{ "--col-accent": accentColor } as CSSProperties}
    >
      <div className="column-header">
        <div className="column-header-left">
          <span className="column-dot" aria-hidden="true" />
          <h2 className="column-title">{column.name}</h2>
          {column.countsAsComplete ? (
            <Tooltip label="Cards here count as complete" placement="bottom">
              <span className="column-complete-flag" aria-label="Counts as complete">
                <CheckCircle2 size={12} aria-hidden="true" />
              </span>
            </Tooltip>
          ) : null}
          <span className="column-count">{tasks.length}</span>
        </div>

        <Tooltip label={`Add task to ${column.name}`} placement="bottom">
          <button
            type="button"
            className="column-add-icon-btn"
            onClick={() => onQuickAddTask(column.id)}
            aria-label={`Add task to ${column.name}`}
          >
            <Plus size={14} />
          </button>
        </Tooltip>
      </div>

      <div
        className={`column-cards${isDragOver ? " drag-over" : ""}`}
        data-col={column.id}
        onDragOver={(event) => onColumnDragOver(event, column.id)}
        onDragLeave={onColumnDragLeave}
        onDrop={(event) => onColumnDrop(event, column.id)}
      >
        {tasks.length === 0 ? (
          <div className="column-empty">
            <span>{isFiltering ? "No matching cards" : "No cards in this stage"}</span>
            {!isFiltering ? (
              <button
                type="button"
                className="column-empty-add"
                onClick={() => onQuickAddTask(column.id)}
              >
                <Plus size={12} aria-hidden="true" />
                Add card
              </button>
            ) : null}
          </div>
        ) : (
          <>
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                columns={columns}
                teamMembers={teamMembers}
                projects={projects}
                isDragging={draggingId === task.id}
                onOpenDetail={onOpenTask}
                onToggleStage={onToggleStage}
                onDragStart={onCardDragStart}
                onDragEnd={onCardDragEnd}
              />
            ))}
            <button
              type="button"
              className="column-footer-add"
              onClick={() => onQuickAddTask(column.id)}
            >
              <Plus size={13} aria-hidden="true" />
              <span>Add task</span>
            </button>
          </>
        )}
      </div>
    </article>
  );
}
