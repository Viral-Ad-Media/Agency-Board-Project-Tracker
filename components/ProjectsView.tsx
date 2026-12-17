import { ArrowUpRight, Calendar, FolderKanban, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import {
  PROJECT_STATUSES,
  formatDate,
  projectStatusLabel,
  type Project,
  type ProjectStatus,
} from "../lib/tasks";

type ProjectsViewProps = {
  projects: Project[];
  taskCounts: Record<string, number>;
  resourceTotals: Record<string, number>;
  onAddProject: () => void;
  onOpenProject: (project: Project) => void;
  onViewBoard: (projectId: string) => void;
};

export function ProjectsView({
  projects,
  taskCounts,
  resourceTotals,
  onAddProject,
  onOpenProject,
  onViewBoard,
}: ProjectsViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");

  const totalBudget = useMemo(
    () => Object.values(resourceTotals).reduce((sum, val) => sum + val, 0),
    [resourceTotals],
  );
  const activeCount = useMemo(
    () => projects.filter((p) => p.status === "active").length,
    [projects],
  );
  const totalLinkedTasks = useMemo(
    () => Object.values(taskCounts).reduce((sum, val) => sum + val, 0),
    [taskCounts],
  );

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== "all" && project.status !== statusFilter) return false;
      if (!query) return true;
      return (
        project.name.toLowerCase().includes(query) ||
        project.client.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query)
      );
    });
  }, [projects, search, statusFilter]);

  return (
    <section className="projects-view" aria-label="Projects">
      <div className="projects-view-header">
        <div>
          <h2 className="projects-view-title">Client Projects</h2>
          <p className="projects-view-subtitle">
            Group deliverables under a scoped timeline, feature &amp; requirement checklists, and
            itemized resource budgets.
          </p>
        </div>
        <button className="btn-primary projects-new-btn" type="button" onClick={onAddProject}>
          <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
          New Project
        </button>
      </div>

      <div className="resource-summary-row">
        <div className="resource-summary-stat">
          <span className="resource-summary-value">{projects.length}</span>
          <span className="resource-summary-label">Total Projects</span>
        </div>
        <div className="resource-summary-stat">
          <span className="resource-summary-value accent">{activeCount}</span>
          <span className="resource-summary-label">Active In Flight</span>
        </div>
        <div className="resource-summary-stat">
          <span className="resource-summary-value">{totalLinkedTasks}</span>
          <span className="resource-summary-label">Linked Deliverables</span>
        </div>
        <div className="resource-summary-stat">
          <span className="resource-summary-value">${totalBudget.toLocaleString()}</span>
          <span className="resource-summary-label">Scoped Resource Spend</span>
        </div>
      </div>

      {projects.length > 0 ? (
        <div className="subview-toolbar">
          <div className="filter-search">
            <Search size={13.5} className="filter-search-icon" aria-hidden="true" />
            <input
              className="filter-input"
              type="search"
              placeholder="Search projects or clients..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search projects"
            />
          </div>

          <div className="pill-filter-group" role="group" aria-label="Filter projects by status">
            <button
              type="button"
              className={`pill-filter-btn${statusFilter === "all" ? " active" : ""}`}
              aria-pressed={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
            >
              All
            </button>
            {PROJECT_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={`pill-filter-btn${statusFilter === status ? " active" : ""}`}
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
              >
                {projectStatusLabel(status)}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {projects.length === 0 ? (
        <div className="projects-empty">
          <div className="empty-board-icon" aria-hidden="true">
            <FolderKanban size={22} />
          </div>
          <h3>No projects scoped yet</h3>
          <p>
            Create a project to track client timelines, scope checklists, and contractor/resource
            costs alongside your kanban tasks.
          </p>
          <button className="btn-primary projects-new-btn" type="button" onClick={onAddProject}>
            <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
            Create First Project
          </button>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="projects-empty">
          <p>No projects match your current search or status filter.</p>
          <button
            className="btn-secondary"
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
            }}
          >
            Clear project filters
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => {
            const count = taskCounts[project.id] ?? 0;
            const budget = resourceTotals[project.id] ?? 0;

            return (
              <article className="project-card" key={project.id}>
                <button
                  className="project-card-main"
                  type="button"
                  onClick={() => onOpenProject(project)}
                >
                  <span className="project-card-header">
                    <span className="project-card-client">
                      {project.client || "Internal / Unassigned Client"}
                    </span>
                    <span className={`project-status-badge status-${project.status}`}>
                      {projectStatusLabel(project.status)}
                    </span>
                  </span>

                  <span className="project-card-name">{project.name}</span>

                  {project.description ? (
                    <span className="project-card-desc">{project.description}</span>
                  ) : null}

                  <span className="project-card-meta">
                    <Calendar size={11.5} aria-hidden="true" />
                    <span>
                      {formatDate(project.startDate)} &rarr; {formatDate(project.targetDate)}
                    </span>
                  </span>
                </button>

                <div className="project-card-footer">
                  <div className="project-card-stats">
                    <span>
                      <strong>{count}</strong> {count === 1 ? "task" : "tasks"}
                    </span>
                    <span className="project-stat-dot" aria-hidden="true">
                      &middot;
                    </span>
                    <span>
                      <strong>${budget.toLocaleString()}</strong> budget
                    </span>
                  </div>
                  <button
                    type="button"
                    className="project-board-link"
                    onClick={() => onViewBoard(project.id)}
                    aria-label={`Open board filtered to ${project.name}`}
                  >
                    <span>Board</span>
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
