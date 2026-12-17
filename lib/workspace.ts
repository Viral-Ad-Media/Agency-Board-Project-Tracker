import * as actions from "../app/actions/workspace";
import {
  MAX_ATTACHMENT_SIZE_BYTES,
  type ActivityEntityType,
  type BillingCycle,
  type BoardColumnDef,
  type Priority,
  type ProjectStatus,
  type ResourceCategory,
  type ResourceStatus,
  type TaskAttachment,
  type TeamMember,
} from "./tasks";

export {
  toTeamMemberDefs,
  type BoardData,
  type CurrentWorkspace,
  type InviteInfo,
  type ProjectDetail,
  type WorkspaceMember,
} from "./workspace-types";

// ---------------------------------------------------------------------------
// Workspace bootstrap & reads
// ---------------------------------------------------------------------------

export function bootstrapWorkspace(workspaceName: string) {
  return actions.bootstrapWorkspaceAction(workspaceName);
}

export function getBoardData(workspaceId: string) {
  return actions.getBoardDataAction(workspaceId);
}

export function getProjectDetail(projectId: string, workspaceId?: string) {
  return actions.getProjectDetailAction(projectId, workspaceId);
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export function createTask(
  workspaceId: string,
  task: {
    id: string;
    name: string;
    client: string;
    desc: string;
    deadline: string;
    priority: Priority;
    assignees: TeamMember[];
    columnId: string;
    stages: Record<string, boolean>;
    projectId?: string | null;
  },
) {
  return actions.createTaskAction(workspaceId, task);
}

export function updateTask(
  workspaceId: string,
  taskId: string,
  fields: {
    name: string;
    client: string;
    desc: string;
    deadline: string;
    priority: Priority;
    assignees: TeamMember[];
    projectId: string;
  },
) {
  return actions.updateTaskAction(workspaceId, taskId, fields);
}

export function deleteTask(taskId: string, workspaceId?: string) {
  return actions.deleteTaskAction(taskId, workspaceId);
}

export function moveTaskToColumn(
  taskId: string,
  columnId: string,
  stages: Record<string, boolean>,
  workspaceId?: string,
) {
  return actions.moveTaskToColumnAction(taskId, columnId, stages, workspaceId);
}

export function persistTaskStages(
  taskId: string,
  stages: Record<string, boolean>,
  workspaceId?: string,
) {
  return actions.persistTaskStagesAction(taskId, stages, workspaceId);
}

// ---------------------------------------------------------------------------
// Subtasks
// ---------------------------------------------------------------------------

export function addSubtask(
  workspaceId: string,
  taskId: string,
  subtaskId: string,
  title: string,
  position: number,
) {
  return actions.addSubtaskAction(workspaceId, taskId, subtaskId, title, position);
}

export function toggleSubtask(subtaskId: string, done: boolean, workspaceId?: string) {
  return actions.toggleSubtaskAction(subtaskId, done, workspaceId);
}

export function assignSubtask(
  subtaskId: string,
  assignee: "" | TeamMember,
  workspaceId?: string,
) {
  return actions.assignSubtaskAction(subtaskId, assignee, workspaceId);
}

export function deleteSubtask(subtaskId: string, workspaceId?: string) {
  return actions.deleteSubtaskAction(subtaskId, workspaceId);
}

// ---------------------------------------------------------------------------
// Columns
// ---------------------------------------------------------------------------

export function renameColumn(columnId: string, name: string, workspaceId?: string) {
  return actions.renameColumnAction(columnId, name, workspaceId);
}

export function toggleColumnComplete(
  columnId: string,
  countsAsComplete: boolean,
  workspaceId?: string,
) {
  return actions.toggleColumnCompleteAction(columnId, countsAsComplete, workspaceId);
}

export function reorderColumns(columns: BoardColumnDef[], workspaceId?: string) {
  return actions.reorderColumnsAction(columns, workspaceId);
}

export function addColumn(
  workspaceId: string,
  columnId: string,
  name: string,
  position: number,
) {
  return actions.addColumnAction(workspaceId, columnId, name, position);
}

export function deleteColumn(columnId: string, workspaceId?: string) {
  return actions.deleteColumnAction(columnId, workspaceId);
}

// ---------------------------------------------------------------------------
// Team & invites
// ---------------------------------------------------------------------------

export function createInvite(email: string, name: string) {
  return actions.createInviteAction(email, name);
}

export function getWorkspaceMembers(workspaceId: string) {
  return actions.getWorkspaceMembersAction(workspaceId);
}

export function removeMember(memberId: string, workspaceId?: string) {
  return actions.removeMemberAction(memberId, workspaceId);
}

export function acceptInvite(token: string) {
  return actions.acceptInviteAction(token);
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export function createProject(
  workspaceId: string,
  project: {
    id: string;
    name: string;
    client: string;
    description: string;
    status: ProjectStatus;
    startDate: string;
    targetDate: string;
  },
) {
  return actions.createProjectAction(workspaceId, project);
}

export function updateProject(
  projectId: string,
  fields: {
    name: string;
    client: string;
    description: string;
    status: ProjectStatus;
    startDate: string;
    targetDate: string;
  },
  workspaceId?: string,
) {
  return actions.updateProjectAction(projectId, fields, workspaceId);
}

export function deleteProject(projectId: string, workspaceId?: string) {
  return actions.deleteProjectAction(projectId, workspaceId);
}

export function addProjectFeature(
  workspaceId: string,
  projectId: string,
  featureId: string,
  title: string,
  position: number,
) {
  return actions.addProjectFeatureAction(workspaceId, projectId, featureId, title, position);
}

export function toggleProjectFeature(featureId: string, done: boolean, workspaceId?: string) {
  return actions.toggleProjectFeatureAction(featureId, done, workspaceId);
}

export function deleteProjectFeature(featureId: string, workspaceId?: string) {
  return actions.deleteProjectFeatureAction(featureId, workspaceId);
}

export function addProjectRequirement(
  workspaceId: string,
  projectId: string,
  requirementId: string,
  title: string,
  position: number,
) {
  return actions.addProjectRequirementAction(
    workspaceId,
    projectId,
    requirementId,
    title,
    position,
  );
}

export function toggleProjectRequirement(
  requirementId: string,
  done: boolean,
  workspaceId?: string,
) {
  return actions.toggleProjectRequirementAction(requirementId, done, workspaceId);
}

export function deleteProjectRequirement(requirementId: string, workspaceId?: string) {
  return actions.deleteProjectRequirementAction(requirementId, workspaceId);
}

export function addProjectResource(
  workspaceId: string,
  projectId: string,
  resourceId: string,
  name: string,
  cost: number,
  notes: string,
  position: number,
) {
  return actions.addProjectResourceAction(
    workspaceId,
    projectId,
    resourceId,
    name,
    cost,
    notes,
    position,
  );
}

export function updateProjectResource(
  resourceId: string,
  fields: { name: string; cost: number; notes: string },
  workspaceId?: string,
) {
  return actions.updateProjectResourceAction(resourceId, fields, workspaceId);
}

export function deleteProjectResource(resourceId: string, workspaceId?: string) {
  return actions.deleteProjectResourceAction(resourceId, workspaceId);
}

// ---------------------------------------------------------------------------
// Workspace resources (Subscriptions)
// ---------------------------------------------------------------------------

export function createWorkspaceResource(
  workspaceId: string,
  resource: {
    id: string;
    name: string;
    category: ResourceCategory;
    cost: number;
    billingCycle: BillingCycle;
    status: ResourceStatus;
    renewalDate: string;
    url: string;
    notes: string;
    ownerId: string;
  },
) {
  return actions.createWorkspaceResourceAction(workspaceId, resource);
}

export function updateWorkspaceResource(
  resourceId: string,
  fields: {
    name: string;
    category: ResourceCategory;
    cost: number;
    billingCycle: BillingCycle;
    status: ResourceStatus;
    renewalDate: string;
    url: string;
    notes: string;
    ownerId: string;
  },
  workspaceId?: string,
) {
  return actions.updateWorkspaceResourceAction(resourceId, fields, workspaceId);
}

export function deleteWorkspaceResource(resourceId: string, workspaceId?: string) {
  return actions.deleteWorkspaceResourceAction(resourceId, workspaceId);
}

// ---------------------------------------------------------------------------
// Workspace settings & activity log
// ---------------------------------------------------------------------------

export function updateWorkspaceName(workspaceId: string, name: string) {
  return actions.updateWorkspaceNameAction(workspaceId, name);
}

export function logActivity(
  workspaceId: string,
  entityType: ActivityEntityType,
  summary: string,
) {
  return actions.logActivityAction(workspaceId, entityType, summary);
}

// ---------------------------------------------------------------------------
// Task attachments (Neon Postgres bytea via authenticated API routes)
// ---------------------------------------------------------------------------

export async function uploadTaskAttachment(
  workspaceId: string,
  taskId: string,
  file: File,
): Promise<TaskAttachment> {
  if (file.size <= 0) {
    throw new Error("That file is empty.");
  }
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    throw new Error("File exceeds the 10 MB attachment limit.");
  }

  const formData = new FormData();
  formData.append("workspaceId", workspaceId);
  formData.append("taskId", taskId);
  formData.append("file", file);

  const response = await fetch("/api/workspace/attachments", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error || "Couldn't upload that file.");
  }

  return (await response.json()) as TaskAttachment;
}

export function deleteTaskAttachment(
  attachmentId: string,
  storagePath: string,
  workspaceId?: string,
) {
  return actions.deleteTaskAttachmentAction(attachmentId, storagePath, workspaceId);
}

export function removeAttachmentObjects(storagePaths: string[], workspaceId?: string) {
  return actions.removeAttachmentObjectsAction(storagePaths, workspaceId);
}

export function getAttachmentDownloadUrl(attachmentId: string): string {
  return `/api/workspace/attachments/${encodeURIComponent(attachmentId)}`;
}

export function restoreTaskAttachment(
  workspaceId: string,
  taskId: string,
  attachment: TaskAttachment,
) {
  return actions.restoreTaskAttachmentAction(workspaceId, taskId, attachment);
}
