import { Check } from "lucide-react";
import { Fragment } from "react";
import type { BoardColumnDef, Task } from "../lib/tasks";

type PipelineTrackProps = {
  task: Task;
  columns: BoardColumnDef[];
  isDetail?: boolean;
  onToggleStage: (taskId: string, columnId: string) => void;
};

export function PipelineTrack({
  task,
  columns,
  isDetail = false,
  onToggleStage,
}: PipelineTrackProps) {
  return (
    <div className={isDetail ? "detail-pipeline-track" : "pipeline-track"}>
      {columns.map((column, index) => {
        const complete = Boolean(task.stages[column.id]);
        const isCurrent = task.column === column.id;
        const nextColumn = columns[index + 1];
        const connectorComplete = complete && Boolean(nextColumn && task.stages[nextColumn.id]);

        return (
          <Fragment key={column.id}>
            <button
              className={`stage-bubble${complete ? " complete" : ""}${isCurrent ? " current" : ""}`}
              type="button"
              title={`${column.name} (${complete ? "Complete" : "Incomplete"})`}
              aria-label={`Mark stage ${column.name} ${complete ? "incomplete" : "complete"}`}
              aria-pressed={complete}
              onClick={(event) => {
                event.stopPropagation();
                onToggleStage(task.id, column.id);
              }}
            >
              <span className="stage-dot">
                <Check size={isDetail ? 13 : 10} strokeWidth={2.8} aria-hidden="true" />
              </span>
              {isDetail ? <span className="stage-label">{column.name}</span> : null}
            </button>

            {index < columns.length - 1 ? (
              <span className={`pipeline-connector${connectorComplete ? " done" : ""}`} />
            ) : null}
          </Fragment>
        );
      })}
    </div>
  );
}
