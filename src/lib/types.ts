export type ProjectStatus = "planning" | "active" | "on_hold" | "completed" | "archived";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type MemberRole = "owner" | "admin" | "member" | "viewer";
export type PlatformRole = "member" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: PlatformRole;
  created_at: string;
  updated_at: string;
  email?: string;
}

export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
  profile?: Pick<Profile, "id" | "full_name" | "email">;
}

export interface Invite {
  id: string;
  workspace_id: string;
  email: string;
  role: MemberRole;
  token: string;
  status: "pending" | "accepted" | "revoked";
  invited_by: string;
  created_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  deadline: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithMeta extends Project {
  open_tasks: number;
  total_tasks: number;
  progress: number;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  assignee_id: string | null;
  created_by: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskWithContext extends Task {
  project_name: string;
  workspace_id: string;
  assignee_name: string | null;
}

export interface Activity {
  id: string;
  workspace_id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actor_name?: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  created_at: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  openTasks: number;
  completedTasks: number;
  overdueTasks: number;
  dueSoonTasks: number;
  completionRate: number;
  workspaces: number;
}

/** Standard server-action result. `data` carries a payload (e.g. new id) on success. */
export interface ActionResult {
  ok: boolean;
  error?: string;
  data?: string;
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
  archived: "Archived",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  review: "In review",
  done: "Done",
};

export const ROLE_LABELS: Record<MemberRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};
