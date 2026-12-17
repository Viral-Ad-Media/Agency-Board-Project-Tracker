import { ArrowUpDown, Search, X } from "lucide-react";
import type { RefObject } from "react";
import { PRIORITIES, type Priority, type Project, type TeamMemberDef } from "../lib/tasks";

export type BoardSortKey = "manual" | "deadline" | "priority";

type FilterBarProps = {
  search: string;
  assignee: string;
  priority: "" | Priority;
  projectId: string;
  sortBy: BoardSortKey;
  teamMembers: TeamMemberDef[];
  projects: Project[];
  matchCount: number;
  totalCount: number;
  isFiltering: boolean;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onAssigneeChange: (value: string) => void;
  onPriorityChange: (value: string) => void;
  onProjectChange: (value: string) => void;
  onSortChange: (value: BoardSortKey) => void;
  onClear: () => void;
};

export function FilterBar({
  search,
  assignee,
  priority,
  projectId,
  sortBy,
  teamMembers,
  projects,
  matchCount,
  totalCount,
  isFiltering,
  searchInputRef,
  onSearchChange,
  onAssigneeChange,
  onPriorityChange,
  onProjectChange,
  onSortChange,
  onClear,
}: FilterBarProps) {
  return (
    <section className="filter-bar" aria-label="Task filters" data-tour-id="filter-bar">
      <div className="filter-search">
        <Search size={13.5} className="filter-search-icon" aria-hidden="true" />
        <input
          ref={searchInputRef}
          className="filter-input"
          type="search"
          placeholder="Search tasks, clients, briefs..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search tasks"
        />
        {!search ? (
          <kbd className="filter-search-kbd" aria-hidden="true">
            /
          </kbd>
        ) : null}
      </div>

      <select
        className={`filter-select${assignee ? " active-filter" : ""}`}
        value={assignee}
        onChange={(event) => onAssigneeChange(event.target.value)}
        aria-label="Filter by assignee"
      >
        <option value="">All assignees</option>
        {teamMembers.map((member) => (
          <option value={member.id} key={member.id}>
            {member.name}
          </option>
        ))}
      </select>

      <select
        className={`filter-select${priority ? " active-filter" : ""}`}
        value={priority}
        onChange={(event) => onPriorityChange(event.target.value)}
        aria-label="Filter by priority"
      >
        <option value="">All priorities</option>
        {PRIORITIES.map((item) => (
          <option value={item} key={item}>
            {item} priority
          </option>
        ))}
      </select>

      {projects.length > 0 ? (
        <select
          className={`filter-select${projectId ? " active-filter" : ""}`}
          value={projectId}
          onChange={(event) => onProjectChange(event.target.value)}
          aria-label="Filter by project"
        >
          <option value="">All projects</option>
          {projects.map((project) => (
            <option value={project.id} key={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      ) : null}

      <div className="filter-sort-wrap">
        <ArrowUpDown size={12.5} className="filter-sort-icon" aria-hidden="true" />
        <select
          className="filter-select filter-sort-select"
          value={sortBy}
          onChange={(event) => onSortChange(event.target.value as BoardSortKey)}
          aria-label="Sort cards in each column"
        >
          <option value="manual">Order: Created</option>
          <option value="deadline">Order: Due soonest</option>
          <option value="priority">Order: Priority</option>
        </select>
      </div>

      {isFiltering ? (
        <div className="filter-active-meta">
          <button className="filter-clear" type="button" onClick={onClear}>
            <X size={12} aria-hidden="true" />
            Reset filters
          </button>
          <span className="filter-count" role="status">
            Showing <strong>{matchCount}</strong> of {totalCount}
          </span>
        </div>
      ) : null}
    </section>
  );
}
