import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

// ---------------------------------------------------------------------------
// Better Auth core tables
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// ---------------------------------------------------------------------------
// Multi-tenant workspace & board domain tables
// ---------------------------------------------------------------------------

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("workspaces_name_length_check", sql`char_length(btrim(${table.name})) between 1 and 120`),
  ],
);

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    role: text("role").notNull().default("member"),
    status: text("status").notNull().default("invited"),
    inviteToken: uuid("invite_token").notNull().defaultRandom(),
    invitedBy: text("invited_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    joinedAt: timestamp("joined_at", { withTimezone: true }),
  },
  (table) => [
    unique("workspace_members_id_workspace_unique").on(table.id, table.workspaceId),
    unique("workspace_members_workspace_user_unique").on(table.workspaceId, table.userId),
    uniqueIndex("workspace_members_workspace_email_lower_idx").on(
      table.workspaceId,
      sql`lower(${table.email})`,
    ),
    uniqueIndex("workspace_members_invite_token_idx").on(table.inviteToken),
    index("workspace_members_user_id_idx").on(table.userId),
    index("workspace_members_workspace_id_idx").on(table.workspaceId),
    check(
      "workspace_members_email_length_check",
      sql`char_length(btrim(${table.email})) between 3 and 320`,
    ),
    check(
      "workspace_members_display_name_length_check",
      sql`char_length(btrim(${table.displayName})) between 1 and 120`,
    ),
    check("workspace_members_role_check", sql`${table.role} in ('owner', 'member')`),
    check("workspace_members_status_check", sql`${table.status} in ('invited', 'active')`),
  ],
);

export const boardColumns = pgTable(
  "board_columns",
  {
    id: text("id").primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    countsAsComplete: boolean("counts_as_complete").notNull().default(false),
    position: integer("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("board_columns_id_workspace_unique").on(table.id, table.workspaceId),
    index("board_columns_workspace_id_idx").on(table.workspaceId),
    check(
      "board_columns_name_length_check",
      sql`char_length(btrim(${table.name})) between 1 and 80`,
    ),
  ],
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    client: text("client").notNull().default(""),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("planning"),
    startDate: date("start_date", { mode: "string" }),
    targetDate: date("target_date", { mode: "string" }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("projects_id_workspace_unique").on(table.id, table.workspaceId),
    index("projects_workspace_id_idx").on(table.workspaceId),
    check("projects_name_length_check", sql`char_length(btrim(${table.name})) between 1 and 160`),
    check(
      "projects_status_check",
      sql`${table.status} in ('planning', 'active', 'on_hold', 'completed')`,
    ),
  ],
);

export const projectFeatures = pgTable(
  "project_features",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    done: boolean("done").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.projectId, table.workspaceId],
      foreignColumns: [projects.id, projects.workspaceId],
      name: "project_features_project_workspace_fk",
    }).onDelete("cascade"),
    index("project_features_workspace_id_idx").on(table.workspaceId),
    index("project_features_project_id_idx").on(table.projectId),
    check(
      "project_features_title_length_check",
      sql`char_length(btrim(${table.title})) between 1 and 300`,
    ),
  ],
);

export const projectRequirements = pgTable(
  "project_requirements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    done: boolean("done").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.projectId, table.workspaceId],
      foreignColumns: [projects.id, projects.workspaceId],
      name: "project_requirements_project_workspace_fk",
    }).onDelete("cascade"),
    index("project_requirements_workspace_id_idx").on(table.workspaceId),
    index("project_requirements_project_id_idx").on(table.projectId),
    check(
      "project_requirements_title_length_check",
      sql`char_length(btrim(${table.title})) between 1 and 300`,
    ),
  ],
);

export const projectResources = pgTable(
  "project_resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    cost: numeric("cost", { precision: 12, scale: 2 }).notNull().default("0"),
    notes: text("notes").notNull().default(""),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.projectId, table.workspaceId],
      foreignColumns: [projects.id, projects.workspaceId],
      name: "project_resources_project_workspace_fk",
    }).onDelete("cascade"),
    index("project_resources_workspace_id_idx").on(table.workspaceId),
    index("project_resources_project_id_idx").on(table.projectId),
    check(
      "project_resources_name_length_check",
      sql`char_length(btrim(${table.name})) between 1 and 160`,
    ),
    check("project_resources_cost_check", sql`${table.cost} >= 0`),
  ],
);

export const workspaceResources = pgTable(
  "workspace_resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull().default("other"),
    cost: numeric("cost", { precision: 12, scale: 2 }).notNull().default("0"),
    billingCycle: text("billing_cycle").notNull().default("monthly"),
    status: text("status").notNull().default("active"),
    renewalDate: date("renewal_date", { mode: "string" }),
    url: text("url").notNull().default(""),
    notes: text("notes").notNull().default(""),
    ownerId: uuid("owner_id").references(() => workspaceMembers.id, { onDelete: "set null" }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("workspace_resources_workspace_id_idx").on(table.workspaceId),
    check(
      "workspace_resources_name_length_check",
      sql`char_length(btrim(${table.name})) between 1 and 160`,
    ),
    check(
      "workspace_resources_category_check",
      sql`${table.category} in ('software', 'hosting', 'marketing', 'finance', 'other')`,
    ),
    check("workspace_resources_cost_check", sql`${table.cost} >= 0`),
    check(
      "workspace_resources_billing_cycle_check",
      sql`${table.billingCycle} in ('monthly', 'yearly', 'weekly', 'one_time')`,
    ),
    check(
      "workspace_resources_status_check",
      sql`${table.status} in ('active', 'trial', 'cancelled')`,
    ),
    check(
      "workspace_resources_url_check",
      sql`${table.url} = '' or ${table.url} ~* '^https?://'`,
    ),
  ],
);

export const activityLog = pgTable(
  "activity_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    entityType: text("entity_type").notNull(),
    summary: text("summary").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("activity_log_workspace_id_idx").on(table.workspaceId, table.createdAt),
    check(
      "activity_log_actor_name_length_check",
      sql`char_length(btrim(${table.actorName})) between 1 and 120`,
    ),
    check(
      "activity_log_entity_type_check",
      sql`${table.entityType} in ('task', 'project', 'column', 'member', 'resource', 'workspace')`,
    ),
    check(
      "activity_log_summary_length_check",
      sql`char_length(btrim(${table.summary})) between 1 and 500`,
    ),
  ],
);

export const tasks = pgTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    client: text("client").notNull(),
    desc: text("desc").notNull().default(""),
    columnId: text("column_id").notNull(),
    priority: text("priority").notNull(),
    deadline: date("deadline", { mode: "string" }),
    stages: jsonb("stages").$type<Record<string, boolean>>().notNull().default({}),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("tasks_id_workspace_unique").on(table.id, table.workspaceId),
    foreignKey({
      columns: [table.columnId, table.workspaceId],
      foreignColumns: [boardColumns.id, boardColumns.workspaceId],
      name: "tasks_column_workspace_fk",
    }).onDelete("restrict"),
    index("tasks_workspace_id_idx").on(table.workspaceId),
    index("tasks_column_id_idx").on(table.columnId),
    index("tasks_project_id_idx").on(table.projectId),
    check("tasks_name_length_check", sql`char_length(btrim(${table.name})) between 1 and 240`),
    check("tasks_client_length_check", sql`char_length(btrim(${table.client})) between 1 and 160`),
    check("tasks_priority_check", sql`${table.priority} in ('High', 'Medium', 'Low')`),
  ],
);

export const taskAssignees = pgTable(
  "task_assignees",
  {
    taskId: text("task_id").notNull(),
    memberId: uuid("member_id").notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.memberId] }),
    foreignKey({
      columns: [table.taskId, table.workspaceId],
      foreignColumns: [tasks.id, tasks.workspaceId],
      name: "task_assignees_task_workspace_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.memberId, table.workspaceId],
      foreignColumns: [workspaceMembers.id, workspaceMembers.workspaceId],
      name: "task_assignees_member_workspace_fk",
    }).onDelete("cascade"),
    index("task_assignees_workspace_id_idx").on(table.workspaceId),
    index("task_assignees_member_id_idx").on(table.memberId),
  ],
);

export const subtasks = pgTable(
  "subtasks",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id").notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    done: boolean("done").notNull().default(false),
    assigneeId: uuid("assignee_id").references(() => workspaceMembers.id, { onDelete: "set null" }),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.taskId, table.workspaceId],
      foreignColumns: [tasks.id, tasks.workspaceId],
      name: "subtasks_task_workspace_fk",
    }).onDelete("cascade"),
    index("subtasks_workspace_id_idx").on(table.workspaceId),
    index("subtasks_task_id_idx").on(table.taskId),
    check(
      "subtasks_title_length_check",
      sql`char_length(btrim(${table.title})) between 1 and 300`,
    ),
  ],
);

// Binary file storage kept separate from task_attachments so listing tasks never
// scans bytea blobs and 6-second undo-delete can restore attachment metadata cleanly.
export const attachmentBlobs = pgTable(
  "attachment_blobs",
  {
    storagePath: text("storage_path").primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    data: bytea("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("attachment_blobs_workspace_id_idx").on(table.workspaceId),
    check(
      "attachment_blobs_storage_path_check",
      sql`${table.storagePath} like (${table.workspaceId}::text || '/%') and ${table.storagePath} not like '%..%'`,
    ),
  ],
);

export const taskAttachments = pgTable(
  "task_attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: text("task_id").notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    storagePath: text("storage_path").notNull(),
    fileName: text("file_name").notNull(),
    fileSize: bigint("file_size", { mode: "number" }).notNull(),
    contentType: text("content_type").notNull().default("application/octet-stream"),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.taskId, table.workspaceId],
      foreignColumns: [tasks.id, tasks.workspaceId],
      name: "task_attachments_task_workspace_fk",
    }).onDelete("cascade"),
    index("task_attachments_workspace_id_idx").on(table.workspaceId),
    index("task_attachments_task_id_idx").on(table.taskId),
    check(
      "task_attachments_file_name_length_check",
      sql`char_length(btrim(${table.fileName})) between 1 and 255`,
    ),
    check(
      "task_attachments_file_size_check",
      sql`${table.fileSize} > 0 and ${table.fileSize} <= 10485760`,
    ),
    check(
      "task_attachments_storage_path_check",
      sql`${table.storagePath} like (${table.workspaceId}::text || '/%') and ${table.storagePath} not like '%..%'`,
    ),
  ],
);

export const authSchema = {
  user,
  session,
  account,
  verification,
};
