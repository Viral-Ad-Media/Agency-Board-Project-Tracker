"use client";

import {
  ChevronDown,
  CircleHelp,
  Columns3,
  CreditCard,
  Download,
  FolderKanban,
  History,
  LayoutGrid,
  LogOut,
  MoreHorizontal,
  Settings2,
  Upload,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Tooltip } from "./Tooltip";

type AppView = "board" | "projects" | "resources" | "activity";

type AppHeaderProps = {
  workspaceName?: string;
  view?: AppView;
  taskCount?: number;
  projectCount?: number;
  memberCount?: number;
  onViewChange?: (view: AppView) => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onManageColumns: () => void;
  onManageTeam: () => void;
  onManageWorkspace?: () => void;
  onReplayTour: () => void;
  onSignOut?: () => void;
};

export function AppHeader({
  workspaceName,
  view = "board",
  taskCount,
  projectCount,
  memberCount,
  onViewChange,
  onExport,
  onImportFile,
  onManageColumns,
  onManageTeam,
  onManageWorkspace,
  onReplayTour,
  onSignOut,
}: AppHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!menuWrapRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    }

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="brand-mark" aria-hidden="true">
            <LayoutGrid size={15} strokeWidth={2.4} />
          </div>
          <span className="brand-name">Agency Board</span>
          <span className="brand-divider" aria-hidden="true" />
          {onManageWorkspace ? (
            <Tooltip label="Workspace settings" placement="bottom">
              <button
                className="workspace-pill"
                type="button"
                onClick={onManageWorkspace}
                aria-label={`Workspace settings for ${workspaceName || "Task Tracker"}`}
              >
                <span className="workspace-pill-dot" aria-hidden="true" />
                <span className="workspace-pill-name">{workspaceName || "Task Tracker"}</span>
                <ChevronDown size={12} aria-hidden="true" />
              </button>
            </Tooltip>
          ) : (
            <span className="brand-sub">{workspaceName || "Task Tracker"}</span>
          )}
        </div>

        {onViewChange ? (
          <div
            className="header-view-toggle"
            role="tablist"
            aria-label="Workspace views"
            data-tour-id="view-toggle"
          >
            <button
              className={`view-toggle-btn${view === "board" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={view === "board"}
              onClick={() => onViewChange("board")}
            >
              <LayoutGrid size={13} aria-hidden="true" />
              <span>Board</span>
              {typeof taskCount === "number" ? (
                <span className="view-toggle-count">{taskCount}</span>
              ) : null}
            </button>
            <button
              className={`view-toggle-btn${view === "projects" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={view === "projects"}
              onClick={() => onViewChange("projects")}
            >
              <FolderKanban size={13} aria-hidden="true" />
              <span>Projects</span>
              {typeof projectCount === "number" && projectCount > 0 ? (
                <span className="view-toggle-count">{projectCount}</span>
              ) : null}
            </button>
            <button
              className={`view-toggle-btn${view === "resources" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={view === "resources"}
              onClick={() => onViewChange("resources")}
            >
              <CreditCard size={13} aria-hidden="true" />
              <span>Subscriptions</span>
            </button>
            <button
              className={`view-toggle-btn${view === "activity" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={view === "activity"}
              onClick={() => onViewChange("activity")}
            >
              <History size={13} aria-hidden="true" />
              <span>Activity</span>
            </button>
          </div>
        ) : null}

        <div className="header-actions">
          <Tooltip label="Invite or manage teammates" placement="bottom">
            <button
              className="btn-ghost"
              type="button"
              data-tour-id="team-btn"
              onClick={onManageTeam}
              aria-label={
                typeof memberCount === "number" && memberCount > 0
                  ? `Team, ${memberCount} ${memberCount === 1 ? "member" : "members"}`
                  : "Team"
              }
            >
              <Users size={13.5} aria-hidden="true" />
              <span className="header-action-label">Team</span>
              {typeof memberCount === "number" && memberCount > 0 ? (
                <span className="header-chip-count">{memberCount}</span>
              ) : null}
            </button>
          </Tooltip>

          <Tooltip label="Customize workflow stages" placement="bottom">
            <button
              className="btn-ghost"
              type="button"
              data-tour-id="columns-btn"
              onClick={onManageColumns}
              aria-label="Stages"
            >
              <Columns3 size={13.5} aria-hidden="true" />
              <span className="header-action-label">Stages</span>
            </button>
          </Tooltip>

          <div className="header-menu-wrap" ref={menuWrapRef}>
            <Tooltip label="Workspace actions & backup" placement="bottom">
              <button
                className={`btn-ghost btn-icon-only${isMenuOpen ? " active" : ""}`}
                type="button"
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                aria-label="More workspace actions"
                onClick={() => setIsMenuOpen((prev) => !prev)}
              >
                <MoreHorizontal size={15} />
              </button>
            </Tooltip>

            {isMenuOpen ? (
              <div className="header-dropdown" role="menu" aria-label="Workspace actions">
                <button
                  type="button"
                  role="menuitem"
                  className="header-dropdown-item"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onReplayTour();
                  }}
                >
                  <CircleHelp size={14} aria-hidden="true" />
                  <span>Guided product tour</span>
                </button>
                {onManageWorkspace ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="header-dropdown-item"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onManageWorkspace();
                    }}
                  >
                    <Settings2 size={14} aria-hidden="true" />
                    <span>Workspace settings</span>
                  </button>
                ) : null}
                <div className="header-dropdown-sep" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  className="header-dropdown-item"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onExport();
                  }}
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Export board (.json)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="header-dropdown-item"
                  onClick={() => {
                    setIsMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                >
                  <Upload size={14} aria-hidden="true" />
                  <span>Import board (.json)</span>
                </button>
                {onSignOut ? (
                  <>
                    <div className="header-dropdown-sep" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className="header-dropdown-item danger"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onSignOut();
                      }}
                    >
                      <LogOut size={14} aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onImportFile(file);
              event.target.value = "";
            }}
          />
        </div>
      </div>
    </header>
  );
}
