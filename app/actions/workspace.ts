"use server";

import { publishWorkspaceEvent } from "../../lib/realtime";
import type {
  ActivityEntityType,
  BillingCycle,
  BoardColumnDef,
  Priority,
  ProjectStatus,
  ResourceCategory,
  ResourceStatus,
  TaskAttachment,
  TeamMember,
} from "../../lib/tasks";
import {
  acceptInviteForUser,
  addColumnInWorkspace,
  addProjectFeatureInWorkspace,
  addProjectRequirementInWorkspace,
  addProjectResourceInWorkspace,
  addSubtaskInWorkspace,
  assignSubtaskInWorkspace,
  bootstrapWorkspaceForUser,
  createInviteInWorkspace,
  createProjectInWorkspace,
  createTaskInWorkspace,
  createWorkspaceResourceInWorkspace,
  deleteColumnInWorkspace,
  deleteProjectFeatureInWorkspace,
  deleteProjectInWorkspace,
  deleteProjectRequirementInWorkspace,
  deleteProjectResourceInWorkspace,
  deleteSubtaskInWorkspace,
  deleteTaskAttachmentInWorkspace,
  deleteTaskInWorkspace,
  deleteWorkspaceResourceInWorkspace,
  getBoardDataForWorkspace,
  getProjectDetailForWorkspace,
  getWorkspaceMembersForWorkspace,
  logActivityInWorkspace,
  moveTaskToColumnInWorkspace,
  persistTaskStagesInWorkspace,
  removeAttachmentBlobsInWorkspace,
  removeMemberFromWorkspace,
  renameColumnInWorkspace,
  reorderColumnsInWorkspace,
  requireActiveWorkspaceMember,
  requireAuthenticatedUser,
  requireWorkspaceOwner,
  restoreTaskAttachmentInWorkspace,
  toggleColumnCompleteInWorkspace,
  toggleProjectFeatureInWorkspace,
  toggleProjectRequirementInWorkspace,
  toggleSubtaskInWorkspace,
  updateProjectInWorkspace,
  updateProjectResourceInWorkspace,
  updateTaskInWorkspace,
  updateWorkspaceNameInWorkspace,
  updateWorkspaceResourceInWorkspace,
} from "../../lib/workspace-server";
import type { BoardData, ProjectDetail, WorkspaceMember } from "../../lib/workspace-types";

// ---------------------------------------------------------------------------
// Workspace bootstrap & invites
// ---------------------------------------------------------------------------

export async function bootstrapWorkspaceAction(workspaceName: string): Promise<string> {
  const user = await requireAuthenticatedUser();
  return bootstrapWorkspaceForUser(user, workspaceName);
}

export async function createInviteAction(email: string, name: string): Promise<string> {
  const ctx = await requireWorkspaceOwner();
  const token = await createInviteInWorkspace(ctx.workspace.id, ctx.user.id, email, name);
  publishWorkspaceEvent(ctx.workspace.id);
  return token;
}

export async function acceptInviteAction(token: string): Promise<string> {
  const user = await requireAuthenticatedUser();
  const workspaceId = await acceptInviteForUser(user, token);
  publishWorkspaceEvent(workspaceId);
  return workspaceId;
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function getBoardDataAction(workspaceId?: string): Promise<BoardData> {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  return getBoardDataForWorkspace(ctx.workspace.id);
}

export async function getProjectDetailAction(
  projectId: string,
  workspaceId?: string,
): Promise<ProjectDetail> {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  return getProjectDetailForWorkspace(ctx.workspace.id, projectId);
}

export async function getWorkspaceMembersAction(
  workspaceId?: string,
): Promise<WorkspaceMember[]> {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  return getWorkspaceMembersForWorkspace(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export async function createTaskAction(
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
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await createTaskInWorkspace(ctx.workspace.id, ctx.user.id, task);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function updateTaskAction(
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
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await updateTaskInWorkspace(ctx.workspace.id, taskId, fields);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteTaskAction(taskId: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteTaskInWorkspace(ctx.workspace.id, taskId);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function moveTaskToColumnAction(
  taskId: string,
  columnId: string,
  stages: Record<string, boolean>,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await moveTaskToColumnInWorkspace(ctx.workspace.id, taskId, columnId, stages);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function persistTaskStagesAction(
  taskId: string,
  stages: Record<string, boolean>,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await persistTaskStagesInWorkspace(ctx.workspace.id, taskId, stages);
  publishWorkspaceEvent(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Subtasks
// ---------------------------------------------------------------------------

export async function addSubtaskAction(
  workspaceId: string,
  taskId: string,
  subtaskId: string,
  title: string,
  position: number,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await addSubtaskInWorkspace(ctx.workspace.id, taskId, subtaskId, title, position);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function toggleSubtaskAction(
  subtaskId: string,
  done: boolean,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await toggleSubtaskInWorkspace(ctx.workspace.id, subtaskId, done);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function assignSubtaskAction(
  subtaskId: string,
  assignee: "" | TeamMember,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await assignSubtaskInWorkspace(ctx.workspace.id, subtaskId, assignee);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteSubtaskAction(subtaskId: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteSubtaskInWorkspace(ctx.workspace.id, subtaskId);
  publishWorkspaceEvent(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Columns
// ---------------------------------------------------------------------------

export async function renameColumnAction(columnId: string, name: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await renameColumnInWorkspace(ctx.workspace.id, columnId, name);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function toggleColumnCompleteAction(
  columnId: string,
  countsAsComplete: boolean,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await toggleColumnCompleteInWorkspace(ctx.workspace.id, columnId, countsAsComplete);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function reorderColumnsAction(columns: BoardColumnDef[], workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await reorderColumnsInWorkspace(ctx.workspace.id, columns);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function addColumnAction(
  workspaceId: string,
  columnId: string,
  name: string,
  position: number,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await addColumnInWorkspace(ctx.workspace.id, columnId, name, position);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteColumnAction(columnId: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteColumnInWorkspace(ctx.workspace.id, columnId);
  publishWorkspaceEvent(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Team management
// ---------------------------------------------------------------------------

export async function removeMemberAction(memberId: string, workspaceId?: string) {
  const ctx = await requireWorkspaceOwner(workspaceId);
  await removeMemberFromWorkspace(ctx.workspace.id, memberId);
  publishWorkspaceEvent(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function createProjectAction(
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
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await createProjectInWorkspace(ctx.workspace.id, ctx.user.id, project);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function updateProjectAction(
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
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await updateProjectInWorkspace(ctx.workspace.id, projectId, fields);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteProjectAction(projectId: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteProjectInWorkspace(ctx.workspace.id, projectId);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function addProjectFeatureAction(
  workspaceId: string,
  projectId: string,
  featureId: string,
  title: string,
  position: number,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await addProjectFeatureInWorkspace(ctx.workspace.id, projectId, featureId, title, position);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function toggleProjectFeatureAction(
  featureId: string,
  done: boolean,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await toggleProjectFeatureInWorkspace(ctx.workspace.id, featureId, done);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteProjectFeatureAction(featureId: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteProjectFeatureInWorkspace(ctx.workspace.id, featureId);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function addProjectRequirementAction(
  workspaceId: string,
  projectId: string,
  requirementId: string,
  title: string,
  position: number,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await addProjectRequirementInWorkspace(
    ctx.workspace.id,
    projectId,
    requirementId,
    title,
    position,
  );
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function toggleProjectRequirementAction(
  requirementId: string,
  done: boolean,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await toggleProjectRequirementInWorkspace(ctx.workspace.id, requirementId, done);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteProjectRequirementAction(
  requirementId: string,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteProjectRequirementInWorkspace(ctx.workspace.id, requirementId);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function addProjectResourceAction(
  workspaceId: string,
  projectId: string,
  resourceId: string,
  name: string,
  cost: number,
  notes: string,
  position: number,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await addProjectResourceInWorkspace(
    ctx.workspace.id,
    projectId,
    resourceId,
    name,
    cost,
    notes,
    position,
  );
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function updateProjectResourceAction(
  resourceId: string,
  fields: { name: string; cost: number; notes: string },
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await updateProjectResourceInWorkspace(ctx.workspace.id, resourceId, fields);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteProjectResourceAction(resourceId: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteProjectResourceInWorkspace(ctx.workspace.id, resourceId);
  publishWorkspaceEvent(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Workspace resources (Subscriptions)
// ---------------------------------------------------------------------------

export async function createWorkspaceResourceAction(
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
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await createWorkspaceResourceInWorkspace(ctx.workspace.id, ctx.user.id, resource);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function updateWorkspaceResourceAction(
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
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await updateWorkspaceResourceInWorkspace(ctx.workspace.id, resourceId, fields);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function deleteWorkspaceResourceAction(resourceId: string, workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteWorkspaceResourceInWorkspace(ctx.workspace.id, resourceId);
  publishWorkspaceEvent(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Workspace settings & activity log
// ---------------------------------------------------------------------------

export async function updateWorkspaceNameAction(workspaceId: string, name: string) {
  const ctx = await requireWorkspaceOwner(workspaceId);
  await updateWorkspaceNameInWorkspace(ctx.workspace.id, name);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function logActivityAction(
  workspaceId: string,
  entityType: ActivityEntityType,
  summary: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await logActivityInWorkspace(
    ctx.workspace.id,
    ctx.user.id,
    ctx.member.name,
    entityType,
    summary,
  );
  publishWorkspaceEvent(ctx.workspace.id);
}

// ---------------------------------------------------------------------------
// Attachments (delete / cleanup / restore)
// ---------------------------------------------------------------------------

export async function deleteTaskAttachmentAction(
  attachmentId: string,
  storagePath: string,
  workspaceId?: string,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await deleteTaskAttachmentInWorkspace(ctx.workspace.id, attachmentId, storagePath);
  publishWorkspaceEvent(ctx.workspace.id);
}

export async function removeAttachmentObjectsAction(storagePaths: string[], workspaceId?: string) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await removeAttachmentBlobsInWorkspace(ctx.workspace.id, storagePaths);
}

export async function restoreTaskAttachmentAction(
  workspaceId: string,
  taskId: string,
  attachment: TaskAttachment,
) {
  const ctx = await requireActiveWorkspaceMember(workspaceId);
  await restoreTaskAttachmentInWorkspace(ctx.workspace.id, taskId, attachment);
  publishWorkspaceEvent(ctx.workspace.id);
}
