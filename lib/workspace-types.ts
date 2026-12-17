import type {
  ActivityEntry,
  BoardColumnDef,
  Project,
  ProjectFeature,
  ProjectRequirement,
  ProjectResource,
  Task,
  WorkspaceResource,
} from "./tasks";

export type WorkspaceMember = {
  id: string;
  userId: string | null;
  email: string;
  name: string;
  role: "owner" | "member";
  status: "invited" | "active";
};

export type CurrentWorkspace = {
  id: string;
  name: string;
  userId: string;
  userEmail: string;
};

export type BoardData = {
  columns: BoardColumnDef[];
  members: WorkspaceMember[];
  tasks: Task[];
  projects: Project[];
  resourceTotals: Record<string, number>;
  workspaceResources: WorkspaceResource[];
  activityLog: ActivityEntry[];
};

export type ProjectDetail = {
  features: ProjectFeature[];
  requirements: ProjectRequirement[];
  resources: ProjectResource[];
};

export type InviteInfo = {
  workspaceName: string;
  email: string;
  status: "invited" | "active";
};

export function toTeamMemberDefs(members: WorkspaceMember[]) {
  return members.map((member) => ({ id: member.id, name: member.name }));
}
