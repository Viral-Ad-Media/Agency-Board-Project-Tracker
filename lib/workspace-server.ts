import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { getServerSession } from "./auth";
import {
  activityLog,
  attachmentBlobs,
  boardColumns,
  getDb,
  isDatabaseConfigured,
  projectFeatures,
  projectRequirements,
  projectResources,
  projects,
  subtasks,
  taskAssignees,
  taskAttachments,
  tasks,
  workspaceMembers,
  workspaceResources,
  workspaces,
} from "./db";
import {
  sanitizeDisplayFileName,
  sanitizeExternalUrl,
  sanitizeStorageSegment,
} from "./security";
import {
  MAX_ATTACHMENT_SIZE_BYTES,
  type ActivityEntityType,
  type ActivityEntry,
  type BillingCycle,
  type BoardColumnDef,
  type Priority,
  type Project,
  type ProjectFeature,
  type ProjectRequirement,
  type ProjectResource,
  type ProjectStatus,
  type ResourceCategory,
  type ResourceStatus,
  type Subtask,
  type Task,
  type TaskAttachment,
  type TeamMember,
  type WorkspaceResource,
} from "./tasks";
import type {
  BoardData,
  CurrentWorkspace,
  InviteInfo,
  ProjectDetail,
  WorkspaceMember,
} from "./workspace-types";

const ACTIVITY_LOG_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEFAULT_COLUMNS = [
  { name: "Initiate", countsAsComplete: false, position: 0 },
  { name: "Briefing", countsAsComplete: false, position: 1 },
  { name: "In Production", countsAsComplete: false, position: 2 },
  { name: "Review", countsAsComplete: false, position: 3 },
  { name: "Done", countsAsComplete: true, position: 4 },
  { name: "Live", countsAsComplete: true, position: 5 },
] as const;

export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string;
};

export type WorkspaceAccessContext = {
  user: AuthenticatedUser;
  member: WorkspaceMember;
  workspace: CurrentWorkspace;
};

// ---------------------------------------------------------------------------
// Auth & tenant access guards
// ---------------------------------------------------------------------------

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  if (!isDatabaseConfigured()) {
    throw new Error("Database is not configured yet.");
  }

  const session = await getServerSession();
  if (!session?.user) {
    throw new Error("Not authenticated.");
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
  };
}

export async function getCurrentWorkspaceForUser(
  user: AuthenticatedUser,
): Promise<CurrentWorkspace | null> {
  const db = getDb();

  const rows = await db
    .select({
      workspaceId: workspaceMembers.workspaceId,
      workspaceName: workspaces.name,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(and(eq(workspaceMembers.userId, user.id), eq(workspaceMembers.status, "active")))
    .orderBy(asc(workspaceMembers.joinedAt))
    .limit(1);

  const match = rows[0];
  if (!match) return null;

  return {
    id: match.workspaceId,
    name: match.workspaceName,
    userId: user.id,
    userEmail: user.email,
  };
}

export async function getCurrentWorkspace(): Promise<CurrentWorkspace | null> {
  if (!isDatabaseConfigured()) return null;

  const session = await getServerSession();
  if (!session?.user) return null;

  return getCurrentWorkspaceForUser({
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
  });
}

export async function requireActiveWorkspaceMember(
  expectedWorkspaceId?: string,
): Promise<WorkspaceAccessContext> {
  const user = await requireAuthenticatedUser();
  const db = getDb();

  const rows = await db
    .select({
      memberId: workspaceMembers.id,
      workspaceId: workspaceMembers.workspaceId,
      userId: workspaceMembers.userId,
      email: workspaceMembers.email,
      displayName: workspaceMembers.displayName,
      role: workspaceMembers.role,
      status: workspaceMembers.status,
      workspaceName: workspaces.name,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(and(eq(workspaceMembers.userId, user.id), eq(workspaceMembers.status, "active")))
    .orderBy(asc(workspaceMembers.joinedAt))
    .limit(1);

  const row = rows[0];
  if (!row) {
    throw new Error("No active workspace membership found.");
  }

  if (expectedWorkspaceId && row.workspaceId !== expectedWorkspaceId) {
    throw new Error("You do not have access to that workspace.");
  }

  return {
    user,
    member: {
      id: row.memberId,
      userId: row.userId,
      email: row.email,
      name: row.displayName,
      role: row.role as "owner" | "member",
      status: row.status as "invited" | "active",
    },
    workspace: {
      id: row.workspaceId,
      name: row.workspaceName,
      userId: user.id,
      userEmail: user.email,
    },
  };
}

export async function requireWorkspaceOwner(
  expectedWorkspaceId?: string,
): Promise<WorkspaceAccessContext> {
  const context = await requireActiveWorkspaceMember(expectedWorkspaceId);
  if (context.member.role !== "owner") {
    throw new Error("Only workspace owners can perform this action.");
  }
  return context;
}

// ---------------------------------------------------------------------------
// Workspace bootstrap & invites
// ---------------------------------------------------------------------------

export async function bootstrapWorkspaceForUser(
  user: AuthenticatedUser,
  workspaceName: string,
): Promise<string> {
  const db = getDb();
  const cleanName = (workspaceName.trim() || "My Agency").slice(0, 120);
  const cleanEmail = user.email.trim().toLowerCase();
  const fallbackName = cleanEmail.split("@")[0] || "Owner";
  const displayName = (user.name.trim() || fallbackName).slice(0, 120);

  return db.transaction(async (tx) => {
    const existing = await tx
      .select({ workspaceId: workspaceMembers.workspaceId })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.userId, user.id), eq(workspaceMembers.status, "active")))
      .orderBy(asc(workspaceMembers.joinedAt))
      .limit(1);

    if (existing[0]) {
      return existing[0].workspaceId;
    }

    const [createdWorkspace] = await tx
      .insert(workspaces)
      .values({
        name: cleanName,
        ownerId: user.id,
      })
      .returning({ id: workspaces.id });

    await tx.insert(workspaceMembers).values({
      workspaceId: createdWorkspace.id,
      userId: user.id,
      email: cleanEmail,
      displayName,
      role: "owner",
      status: "active",
      joinedAt: new Date(),
    });

    await tx.insert(boardColumns).values(
      DEFAULT_COLUMNS.map((col) => ({
        id: randomUUID(),
        workspaceId: createdWorkspace.id,
        name: col.name,
        countsAsComplete: col.countsAsComplete,
        position: col.position,
      })),
    );

    return createdWorkspace.id;
  });
}

export async function createInviteInWorkspace(
  workspaceId: string,
  inviterUserId: string,
  inviteeEmail: string,
  inviteeName: string,
): Promise<string> {
  const db = getDb();
  const cleanEmail = inviteeEmail.trim().toLowerCase();
  const cleanName = inviteeName.trim().slice(0, 120);

  if (!cleanEmail || !cleanName) {
    throw new Error("Name and email are required.");
  }

  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          sql`lower(${workspaceMembers.email}) = ${cleanEmail}`,
        ),
      )
      .limit(1);

    const existing = existingRows[0];
    if (existing) {
      if (existing.status === "active" || existing.role === "owner") {
        throw new Error("That email is already an active member of this workspace.");
      }

      const nextToken = randomUUID();
      await tx
        .update(workspaceMembers)
        .set({
          inviteToken: nextToken,
          displayName: cleanName,
          invitedBy: inviterUserId,
          status: "invited",
        })
        .where(eq(workspaceMembers.id, existing.id));

      return nextToken;
    }

    const [inserted] = await tx
      .insert(workspaceMembers)
      .values({
        workspaceId,
        email: cleanEmail,
        displayName: cleanName,
        role: "member",
        status: "invited",
        invitedBy: inviterUserId,
      })
      .returning({ inviteToken: workspaceMembers.inviteToken });

    return inserted.inviteToken;
  });
}

export async function getInviteInfoByToken(token: string): Promise<InviteInfo | null> {
  if (!isDatabaseConfigured() || !UUID_PATTERN.test(token)) {
    return null;
  }

  const db = getDb();
  const rows = await db
    .select({
      workspaceName: workspaces.name,
      email: workspaceMembers.email,
      status: workspaceMembers.status,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(workspaceMembers.inviteToken, token))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    workspaceName: row.workspaceName,
    email: row.email,
    status: row.status as "invited" | "active",
  };
}

export async function acceptInviteForUser(user: AuthenticatedUser, token: string): Promise<string> {
  if (!UUID_PATTERN.test(token)) {
    throw new Error("Invalid or already-used invite.");
  }

  const db = getDb();
  const callerEmail = user.email.trim().toLowerCase();

  return db.transaction(async (tx) => {
    const inviteRows = await tx
      .select({
        id: workspaceMembers.id,
        workspaceId: workspaceMembers.workspaceId,
        email: workspaceMembers.email,
      })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.inviteToken, token), eq(workspaceMembers.status, "invited")))
      .limit(1);

    const invite = inviteRows[0];
    if (!invite) {
      throw new Error("Invalid or already-used invite.");
    }

    if (callerEmail !== invite.email.trim().toLowerCase()) {
      throw new Error(
        `This invite was sent to ${invite.email}, so please sign in with that email address.`,
      );
    }

    const otherMembership = await tx
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.userId, user.id),
          eq(workspaceMembers.status, "active"),
          ne(workspaceMembers.workspaceId, invite.workspaceId),
        ),
      )
      .limit(1);

    if (otherMembership[0]) {
      throw new Error("You already belong to another workspace.");
    }

    const [updated] = await tx
      .update(workspaceMembers)
      .set({
        userId: user.id,
        status: "active",
        joinedAt: new Date(),
        inviteToken: randomUUID(),
      })
      .where(and(eq(workspaceMembers.id, invite.id), eq(workspaceMembers.status, "invited")))
      .returning({ workspaceId: workspaceMembers.workspaceId });

    if (!updated) {
      throw new Error("Invalid or already-used invite.");
    }

    return updated.workspaceId;
  });
}

// ---------------------------------------------------------------------------
// Reads: board & project detail
// ---------------------------------------------------------------------------

export async function getBoardDataForWorkspace(workspaceId: string): Promise<BoardData> {
  const db = getDb();

  const [
    columnRows,
    memberRows,
    taskRows,
    assigneeRows,
    subtaskRows,
    attachmentRows,
    projectRows,
    projectResourceRows,
    workspaceResourceRows,
    activityRows,
  ] = await Promise.all([
    db
      .select()
      .from(boardColumns)
      .where(eq(boardColumns.workspaceId, workspaceId))
      .orderBy(asc(boardColumns.position)),
    db
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.workspaceId, workspaceId))
      .orderBy(asc(workspaceMembers.createdAt)),
    db
      .select()
      .from(tasks)
      .where(eq(tasks.workspaceId, workspaceId))
      .orderBy(asc(tasks.createdAt)),
    db
      .select({
        taskId: taskAssignees.taskId,
        memberId: taskAssignees.memberId,
      })
      .from(taskAssignees)
      .where(eq(taskAssignees.workspaceId, workspaceId)),
    db
      .select()
      .from(subtasks)
      .where(eq(subtasks.workspaceId, workspaceId))
      .orderBy(asc(subtasks.position)),
    db
      .select()
      .from(taskAttachments)
      .where(eq(taskAttachments.workspaceId, workspaceId))
      .orderBy(asc(taskAttachments.createdAt)),
    db
      .select()
      .from(projects)
      .where(eq(projects.workspaceId, workspaceId))
      .orderBy(asc(projects.createdAt)),
    db
      .select({
        projectId: projectResources.projectId,
        cost: projectResources.cost,
      })
      .from(projectResources)
      .where(eq(projectResources.workspaceId, workspaceId)),
    db
      .select()
      .from(workspaceResources)
      .where(eq(workspaceResources.workspaceId, workspaceId))
      .orderBy(asc(workspaceResources.createdAt)),
    db
      .select()
      .from(activityLog)
      .where(eq(activityLog.workspaceId, workspaceId))
      .orderBy(desc(activityLog.createdAt))
      .limit(ACTIVITY_LOG_LIMIT),
  ]);

  const assigneesByTask = new Map<string, string[]>();
  for (const row of assigneeRows) {
    const list = assigneesByTask.get(row.taskId);
    if (list) list.push(row.memberId);
    else assigneesByTask.set(row.taskId, [row.memberId]);
  }

  const subtasksByTask = new Map<string, Subtask[]>();
  for (const row of subtaskRows) {
    const item: Subtask = {
      id: row.id,
      title: row.title,
      done: row.done,
      assignee: row.assigneeId ?? "",
    };
    const list = subtasksByTask.get(row.taskId);
    if (list) list.push(item);
    else subtasksByTask.set(row.taskId, [item]);
  }

  const attachmentsByTask = new Map<string, TaskAttachment[]>();
  for (const row of attachmentRows) {
    const item: TaskAttachment = {
      id: row.id,
      storagePath: row.storagePath,
      fileName: row.fileName,
      fileSize: Number(row.fileSize),
      contentType: row.contentType,
      uploadedBy: row.uploadedBy ?? "",
      createdAt: row.createdAt.getTime(),
    };
    const list = attachmentsByTask.get(row.taskId);
    if (list) list.push(item);
    else attachmentsByTask.set(row.taskId, [item]);
  }

  const resourceTotals: Record<string, number> = {};
  for (const row of projectResourceRows) {
    resourceTotals[row.projectId] = (resourceTotals[row.projectId] ?? 0) + Number(row.cost);
  }

  const columns: BoardColumnDef[] = columnRows.map((row) => ({
    id: row.id,
    name: row.name,
    countsAsComplete: row.countsAsComplete,
  }));

  const members: WorkspaceMember[] = memberRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    email: row.email,
    name: row.displayName,
    role: row.role as "owner" | "member",
    status: row.status as "invited" | "active",
  }));

  const mappedTasks: Task[] = taskRows.map((row) => ({
    id: row.id,
    name: row.name,
    client: row.client,
    desc: row.desc,
    column: row.columnId,
    assignees: assigneesByTask.get(row.id) ?? [],
    priority: row.priority as Priority,
    deadline: row.deadline ?? "",
    stages: row.stages ?? {},
    subtasks: subtasksByTask.get(row.id) ?? [],
    attachments: attachmentsByTask.get(row.id) ?? [],
    createdAt: row.createdAt.getTime(),
    projectId: row.projectId ?? "",
  }));

  const mappedProjects: Project[] = projectRows.map((row) => ({
    id: row.id,
    name: row.name,
    client: row.client,
    description: row.description,
    status: row.status as ProjectStatus,
    startDate: row.startDate ?? "",
    targetDate: row.targetDate ?? "",
    createdAt: row.createdAt.getTime(),
  }));

  const mappedWorkspaceResources: WorkspaceResource[] = workspaceResourceRows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category as ResourceCategory,
    cost: Number(row.cost),
    billingCycle: row.billingCycle as BillingCycle,
    status: row.status as ResourceStatus,
    renewalDate: row.renewalDate ?? "",
    url: row.url,
    notes: row.notes,
    ownerId: row.ownerId ?? "",
    createdAt: row.createdAt.getTime(),
  }));

  const mappedActivity: ActivityEntry[] = activityRows.map((row) => ({
    id: row.id,
    actorId: row.actorId ?? "",
    actorName: row.actorName,
    entityType: row.entityType as ActivityEntityType,
    summary: row.summary,
    createdAt: row.createdAt.getTime(),
  }));

  return {
    columns,
    members,
    tasks: mappedTasks,
    projects: mappedProjects,
    resourceTotals,
    workspaceResources: mappedWorkspaceResources,
    activityLog: mappedActivity,
  };
}

export async function getProjectDetailForWorkspace(
  workspaceId: string,
  projectId: string,
): Promise<ProjectDetail> {
  const db = getDb();

  const [featureRows, requirementRows, resourceRows] = await Promise.all([
    db
      .select()
      .from(projectFeatures)
      .where(
        and(eq(projectFeatures.projectId, projectId), eq(projectFeatures.workspaceId, workspaceId)),
      )
      .orderBy(asc(projectFeatures.position)),
    db
      .select()
      .from(projectRequirements)
      .where(
        and(
          eq(projectRequirements.projectId, projectId),
          eq(projectRequirements.workspaceId, workspaceId),
        ),
      )
      .orderBy(asc(projectRequirements.position)),
    db
      .select()
      .from(projectResources)
      .where(
        and(
          eq(projectResources.projectId, projectId),
          eq(projectResources.workspaceId, workspaceId),
        ),
      )
      .orderBy(asc(projectResources.position)),
  ]);

  const features: ProjectFeature[] = featureRows.map((row) => ({
    id: row.id,
    title: row.title,
    done: row.done,
  }));

  const requirements: ProjectRequirement[] = requirementRows.map((row) => ({
    id: row.id,
    title: row.title,
    done: row.done,
  }));

  const resources: ProjectResource[] = resourceRows.map((row) => ({
    id: row.id,
    name: row.name,
    cost: Number(row.cost),
    notes: row.notes,
  }));

  return { features, requirements, resources };
}

// ---------------------------------------------------------------------------
// Cross-tenant foreign-key guards
// ---------------------------------------------------------------------------

async function assertProjectInWorkspace(workspaceId: string, projectId: string | null | undefined) {
  if (!projectId) return null;
  const db = getDb();
  const [match] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, workspaceId)))
    .limit(1);
  if (!match) {
    throw new Error("Selected project does not belong to this workspace.");
  }
  return projectId;
}

async function assertMemberInWorkspace(workspaceId: string, memberId: string | null | undefined) {
  if (!memberId) return null;
  const db = getDb();
  const [match] = await db
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.id, memberId), eq(workspaceMembers.workspaceId, workspaceId)))
    .limit(1);
  if (!match) {
    throw new Error("Selected team member does not belong to this workspace.");
  }
  return memberId;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export async function createTaskInWorkspace(
  workspaceId: string,
  userId: string,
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
  const db = getDb();
  const validProjectId = await assertProjectInWorkspace(workspaceId, task.projectId);
  const uniqueAssignees = Array.from(new Set(task.assignees.filter(Boolean)));

  await db.transaction(async (tx) => {
    await tx.insert(tasks).values({
      id: task.id,
      workspaceId,
      projectId: validProjectId,
      name: task.name.trim(),
      client: task.client.trim(),
      desc: task.desc,
      columnId: task.columnId,
      priority: task.priority,
      deadline: task.deadline || null,
      stages: task.stages,
      createdBy: userId,
    });

    if (uniqueAssignees.length > 0) {
      await tx.insert(taskAssignees).values(
        uniqueAssignees.map((memberId) => ({
          taskId: task.id,
          memberId,
          workspaceId,
        })),
      );
    }
  });
}

export async function updateTaskInWorkspace(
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
  const db = getDb();
  const validProjectId = await assertProjectInWorkspace(workspaceId, fields.projectId);
  const uniqueAssignees = Array.from(new Set(fields.assignees.filter(Boolean)));

  await db.transaction(async (tx) => {
    await tx
      .update(tasks)
      .set({
        name: fields.name.trim(),
        client: fields.client.trim(),
        desc: fields.desc,
        deadline: fields.deadline || null,
        priority: fields.priority,
        projectId: validProjectId,
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, taskId), eq(tasks.workspaceId, workspaceId)));

    await tx
      .delete(taskAssignees)
      .where(and(eq(taskAssignees.taskId, taskId), eq(taskAssignees.workspaceId, workspaceId)));

    if (uniqueAssignees.length > 0) {
      await tx.insert(taskAssignees).values(
        uniqueAssignees.map((memberId) => ({
          taskId,
          memberId,
          workspaceId,
        })),
      );
    }
  });
}

export async function deleteTaskInWorkspace(workspaceId: string, taskId: string) {
  const db = getDb();
  await db.delete(tasks).where(and(eq(tasks.id, taskId), eq(tasks.workspaceId, workspaceId)));
}

export async function moveTaskToColumnInWorkspace(
  workspaceId: string,
  taskId: string,
  columnId: string,
  stages: Record<string, boolean>,
) {
  const db = getDb();
  await db
    .update(tasks)
    .set({ columnId, stages, updatedAt: new Date() })
    .where(and(eq(tasks.id, taskId), eq(tasks.workspaceId, workspaceId)));
}

export async function persistTaskStagesInWorkspace(
  workspaceId: string,
  taskId: string,
  stages: Record<string, boolean>,
) {
  const db = getDb();
  await db
    .update(tasks)
    .set({ stages, updatedAt: new Date() })
    .where(and(eq(tasks.id, taskId), eq(tasks.workspaceId, workspaceId)));
}

// ---------------------------------------------------------------------------
// Subtasks
// ---------------------------------------------------------------------------

export async function addSubtaskInWorkspace(
  workspaceId: string,
  taskId: string,
  subtaskId: string,
  title: string,
  position: number,
) {
  const db = getDb();
  await db.insert(subtasks).values({
    id: subtaskId,
    taskId,
    workspaceId,
    title: title.trim(),
    done: false,
    assigneeId: null,
    position,
  });
}

export async function toggleSubtaskInWorkspace(
  workspaceId: string,
  subtaskId: string,
  done: boolean,
) {
  const db = getDb();
  await db
    .update(subtasks)
    .set({ done })
    .where(and(eq(subtasks.id, subtaskId), eq(subtasks.workspaceId, workspaceId)));
}

export async function assignSubtaskInWorkspace(
  workspaceId: string,
  subtaskId: string,
  assignee: "" | TeamMember,
) {
  const db = getDb();
  const validAssigneeId = await assertMemberInWorkspace(workspaceId, assignee);
  await db
    .update(subtasks)
    .set({ assigneeId: validAssigneeId })
    .where(and(eq(subtasks.id, subtaskId), eq(subtasks.workspaceId, workspaceId)));
}

export async function deleteSubtaskInWorkspace(workspaceId: string, subtaskId: string) {
  const db = getDb();
  await db
    .delete(subtasks)
    .where(and(eq(subtasks.id, subtaskId), eq(subtasks.workspaceId, workspaceId)));
}

// ---------------------------------------------------------------------------
// Columns
// ---------------------------------------------------------------------------

export async function renameColumnInWorkspace(
  workspaceId: string,
  columnId: string,
  name: string,
) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const db = getDb();
  await db
    .update(boardColumns)
    .set({ name: trimmed })
    .where(and(eq(boardColumns.id, columnId), eq(boardColumns.workspaceId, workspaceId)));
}

export async function toggleColumnCompleteInWorkspace(
  workspaceId: string,
  columnId: string,
  countsAsComplete: boolean,
) {
  const db = getDb();
  await db
    .update(boardColumns)
    .set({ countsAsComplete })
    .where(and(eq(boardColumns.id, columnId), eq(boardColumns.workspaceId, workspaceId)));
}

export async function reorderColumnsInWorkspace(
  workspaceId: string,
  columns: BoardColumnDef[],
) {
  const db = getDb();
  await db.transaction(async (tx) => {
    for (let index = 0; index < columns.length; index += 1) {
      await tx
        .update(boardColumns)
        .set({ position: index })
        .where(
          and(eq(boardColumns.id, columns[index].id), eq(boardColumns.workspaceId, workspaceId)),
        );
    }
  });
}

export async function addColumnInWorkspace(
  workspaceId: string,
  columnId: string,
  name: string,
  position: number,
) {
  const db = getDb();
  await db.insert(boardColumns).values({
    id: columnId,
    workspaceId,
    name: name.trim(),
    countsAsComplete: false,
    position,
  });
}

export async function deleteColumnInWorkspace(workspaceId: string, columnId: string) {
  const db = getDb();
  await db
    .delete(boardColumns)
    .where(and(eq(boardColumns.id, columnId), eq(boardColumns.workspaceId, workspaceId)));
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

export async function getWorkspaceMembersForWorkspace(
  workspaceId: string,
): Promise<WorkspaceMember[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .orderBy(asc(workspaceMembers.createdAt));

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    email: row.email,
    name: row.displayName,
    role: row.role as "owner" | "member",
    status: row.status as "invited" | "active",
  }));
}

export async function removeMemberFromWorkspace(workspaceId: string, memberId: string) {
  const db = getDb();
  await db
    .delete(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.id, memberId),
        eq(workspaceMembers.workspaceId, workspaceId),
        ne(workspaceMembers.role, "owner"),
      ),
    );
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function createProjectInWorkspace(
  workspaceId: string,
  userId: string,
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
  const db = getDb();
  await db.insert(projects).values({
    id: project.id,
    workspaceId,
    name: project.name.trim(),
    client: project.client,
    description: project.description,
    status: project.status,
    startDate: project.startDate || null,
    targetDate: project.targetDate || null,
    createdBy: userId,
  });
}

export async function updateProjectInWorkspace(
  workspaceId: string,
  projectId: string,
  fields: {
    name: string;
    client: string;
    description: string;
    status: ProjectStatus;
    startDate: string;
    targetDate: string;
  },
) {
  const db = getDb();
  await db
    .update(projects)
    .set({
      name: fields.name.trim(),
      client: fields.client,
      description: fields.description,
      status: fields.status,
      startDate: fields.startDate || null,
      targetDate: fields.targetDate || null,
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, workspaceId)));
}

export async function deleteProjectInWorkspace(workspaceId: string, projectId: string) {
  const db = getDb();
  await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, workspaceId)));
}

export async function addProjectFeatureInWorkspace(
  workspaceId: string,
  projectId: string,
  featureId: string,
  title: string,
  position: number,
) {
  const db = getDb();
  await db.insert(projectFeatures).values({
    id: featureId,
    projectId,
    workspaceId,
    title: title.trim(),
    done: false,
    position,
  });
}

export async function toggleProjectFeatureInWorkspace(
  workspaceId: string,
  featureId: string,
  done: boolean,
) {
  const db = getDb();
  await db
    .update(projectFeatures)
    .set({ done })
    .where(and(eq(projectFeatures.id, featureId), eq(projectFeatures.workspaceId, workspaceId)));
}

export async function deleteProjectFeatureInWorkspace(workspaceId: string, featureId: string) {
  const db = getDb();
  await db
    .delete(projectFeatures)
    .where(and(eq(projectFeatures.id, featureId), eq(projectFeatures.workspaceId, workspaceId)));
}

export async function addProjectRequirementInWorkspace(
  workspaceId: string,
  projectId: string,
  requirementId: string,
  title: string,
  position: number,
) {
  const db = getDb();
  await db.insert(projectRequirements).values({
    id: requirementId,
    projectId,
    workspaceId,
    title: title.trim(),
    done: false,
    position,
  });
}

export async function toggleProjectRequirementInWorkspace(
  workspaceId: string,
  requirementId: string,
  done: boolean,
) {
  const db = getDb();
  await db
    .update(projectRequirements)
    .set({ done })
    .where(
      and(
        eq(projectRequirements.id, requirementId),
        eq(projectRequirements.workspaceId, workspaceId),
      ),
    );
}

export async function deleteProjectRequirementInWorkspace(
  workspaceId: string,
  requirementId: string,
) {
  const db = getDb();
  await db
    .delete(projectRequirements)
    .where(
      and(
        eq(projectRequirements.id, requirementId),
        eq(projectRequirements.workspaceId, workspaceId),
      ),
    );
}

export async function addProjectResourceInWorkspace(
  workspaceId: string,
  projectId: string,
  resourceId: string,
  name: string,
  cost: number,
  notes: string,
  position: number,
) {
  const db = getDb();
  await db.insert(projectResources).values({
    id: resourceId,
    projectId,
    workspaceId,
    name: name.trim(),
    cost: Math.max(0, cost).toFixed(2),
    notes,
    position,
  });
}

export async function updateProjectResourceInWorkspace(
  workspaceId: string,
  resourceId: string,
  fields: { name: string; cost: number; notes: string },
) {
  const db = getDb();
  await db
    .update(projectResources)
    .set({
      name: fields.name.trim(),
      cost: Math.max(0, fields.cost).toFixed(2),
      notes: fields.notes,
    })
    .where(and(eq(projectResources.id, resourceId), eq(projectResources.workspaceId, workspaceId)));
}

export async function deleteProjectResourceInWorkspace(workspaceId: string, resourceId: string) {
  const db = getDb();
  await db
    .delete(projectResources)
    .where(and(eq(projectResources.id, resourceId), eq(projectResources.workspaceId, workspaceId)));
}

// ---------------------------------------------------------------------------
// Workspace resources (Subscriptions)
// ---------------------------------------------------------------------------

export async function createWorkspaceResourceInWorkspace(
  workspaceId: string,
  userId: string,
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
  const safeUrl = sanitizeExternalUrl(resource.url);
  if (safeUrl === null) {
    throw new Error("Please enter a valid http:// or https:// URL.");
  }

  const validOwnerId = await assertMemberInWorkspace(workspaceId, resource.ownerId);
  const db = getDb();

  await db.insert(workspaceResources).values({
    id: resource.id,
    workspaceId,
    name: resource.name.trim(),
    category: resource.category,
    cost: Math.max(0, resource.cost).toFixed(2),
    billingCycle: resource.billingCycle,
    status: resource.status,
    renewalDate: resource.renewalDate || null,
    url: safeUrl,
    notes: resource.notes,
    ownerId: validOwnerId,
    createdBy: userId,
  });
}

export async function updateWorkspaceResourceInWorkspace(
  workspaceId: string,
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
) {
  const safeUrl = sanitizeExternalUrl(fields.url);
  if (safeUrl === null) {
    throw new Error("Please enter a valid http:// or https:// URL.");
  }

  const validOwnerId = await assertMemberInWorkspace(workspaceId, fields.ownerId);
  const db = getDb();

  await db
    .update(workspaceResources)
    .set({
      name: fields.name.trim(),
      category: fields.category,
      cost: Math.max(0, fields.cost).toFixed(2),
      billingCycle: fields.billingCycle,
      status: fields.status,
      renewalDate: fields.renewalDate || null,
      url: safeUrl,
      notes: fields.notes,
      ownerId: validOwnerId,
      updatedAt: new Date(),
    })
    .where(
      and(eq(workspaceResources.id, resourceId), eq(workspaceResources.workspaceId, workspaceId)),
    );
}

export async function deleteWorkspaceResourceInWorkspace(
  workspaceId: string,
  resourceId: string,
) {
  const db = getDb();
  await db
    .delete(workspaceResources)
    .where(
      and(eq(workspaceResources.id, resourceId), eq(workspaceResources.workspaceId, workspaceId)),
    );
}

// ---------------------------------------------------------------------------
// Workspace settings & activity log
// ---------------------------------------------------------------------------

export async function updateWorkspaceNameInWorkspace(workspaceId: string, name: string) {
  const cleanName = name.trim().slice(0, 120);
  if (!cleanName) {
    throw new Error("Workspace name cannot be empty.");
  }

  const db = getDb();
  await db.update(workspaces).set({ name: cleanName }).where(eq(workspaces.id, workspaceId));
}

export async function logActivityInWorkspace(
  workspaceId: string,
  actorId: string,
  actorName: string,
  entityType: ActivityEntityType,
  summary: string,
) {
  const db = getDb();
  await db.insert(activityLog).values({
    workspaceId,
    actorId,
    actorName: actorName.trim().slice(0, 120) || "Someone",
    entityType,
    summary: summary.trim().slice(0, 500),
  });
}

// ---------------------------------------------------------------------------
// Task attachments (Neon Postgres bytea storage)
// ---------------------------------------------------------------------------

export async function saveTaskAttachmentInWorkspace(
  workspaceId: string,
  userId: string,
  taskId: string,
  fileName: string,
  contentType: string,
  data: Buffer,
): Promise<TaskAttachment> {
  if (data.byteLength <= 0) {
    throw new Error("That file is empty.");
  }
  if (data.byteLength > MAX_ATTACHMENT_SIZE_BYTES) {
    throw new Error("File exceeds the 10 MB attachment limit.");
  }

  const db = getDb();
  const [taskRow] = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.workspaceId, workspaceId)))
    .limit(1);

  if (!taskRow) {
    throw new Error("Task not found in this workspace.");
  }

  const safeSegment = sanitizeStorageSegment(fileName);
  const safeDisplayName = sanitizeDisplayFileName(fileName);
  const safeTaskSegment = sanitizeStorageSegment(taskId);
  const storagePath = `${workspaceId}/${safeTaskSegment}/${Date.now()}-${randomUUID().slice(0, 8)}-${safeSegment}`;

  const created = await db.transaction(async (tx) => {
    await tx.insert(attachmentBlobs).values({
      storagePath,
      workspaceId,
      data,
    });

    const [attachmentRow] = await tx
      .insert(taskAttachments)
      .values({
        taskId,
        workspaceId,
        storagePath,
        fileName: safeDisplayName,
        fileSize: data.byteLength,
        contentType: contentType || "application/octet-stream",
        uploadedBy: userId,
      })
      .returning();

    return attachmentRow;
  });

  return {
    id: created.id,
    storagePath: created.storagePath,
    fileName: created.fileName,
    fileSize: Number(created.fileSize),
    contentType: created.contentType,
    uploadedBy: created.uploadedBy ?? "",
    createdAt: created.createdAt.getTime(),
  };
}

export async function getAttachmentForDownloadInWorkspace(
  workspaceId: string,
  attachmentId: string,
): Promise<{ fileName: string; contentType: string; fileSize: number; data: Buffer } | null> {
  if (!UUID_PATTERN.test(attachmentId)) return null;

  const db = getDb();
  const rows = await db
    .select({
      fileName: taskAttachments.fileName,
      contentType: taskAttachments.contentType,
      fileSize: taskAttachments.fileSize,
      data: attachmentBlobs.data,
    })
    .from(taskAttachments)
    .innerJoin(
      attachmentBlobs,
      and(
        eq(attachmentBlobs.storagePath, taskAttachments.storagePath),
        eq(attachmentBlobs.workspaceId, taskAttachments.workspaceId),
      ),
    )
    .where(and(eq(taskAttachments.id, attachmentId), eq(taskAttachments.workspaceId, workspaceId)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    fileName: row.fileName,
    contentType: row.contentType,
    fileSize: Number(row.fileSize),
    data: row.data,
  };
}

export async function deleteTaskAttachmentInWorkspace(
  workspaceId: string,
  attachmentId: string,
  storagePath: string,
) {
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx
      .delete(taskAttachments)
      .where(
        and(eq(taskAttachments.id, attachmentId), eq(taskAttachments.workspaceId, workspaceId)),
      );

    await tx
      .delete(attachmentBlobs)
      .where(
        and(
          eq(attachmentBlobs.storagePath, storagePath),
          eq(attachmentBlobs.workspaceId, workspaceId),
        ),
      );
  });
}

export async function removeAttachmentBlobsInWorkspace(
  workspaceId: string,
  storagePaths: string[],
) {
  if (storagePaths.length === 0) return;
  const safePaths = storagePaths.filter(
    (path) => path.startsWith(`${workspaceId}/`) && !path.includes(".."),
  );
  if (safePaths.length === 0) return;

  const db = getDb();
  await db
    .delete(attachmentBlobs)
    .where(
      and(
        eq(attachmentBlobs.workspaceId, workspaceId),
        inArray(attachmentBlobs.storagePath, safePaths),
      ),
    );
}

export async function restoreTaskAttachmentInWorkspace(
  workspaceId: string,
  taskId: string,
  attachment: TaskAttachment,
) {
  if (
    !attachment.storagePath.startsWith(`${workspaceId}/`) ||
    attachment.storagePath.includes("..")
  ) {
    throw new Error("Invalid attachment storage path.");
  }

  const db = getDb();
  const [blob] = await db
    .select({ storagePath: attachmentBlobs.storagePath })
    .from(attachmentBlobs)
    .where(
      and(
        eq(attachmentBlobs.storagePath, attachment.storagePath),
        eq(attachmentBlobs.workspaceId, workspaceId),
      ),
    )
    .limit(1);

  if (!blob) return;

  await db.insert(taskAttachments).values({
    id: attachment.id,
    taskId,
    workspaceId,
    storagePath: attachment.storagePath,
    fileName: sanitizeDisplayFileName(attachment.fileName),
    fileSize: attachment.fileSize,
    contentType: attachment.contentType || "application/octet-stream",
    uploadedBy: attachment.uploadedBy || null,
  });
}
