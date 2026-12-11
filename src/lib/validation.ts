import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[a-zA-Z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({ password: passwordSchema });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  avatarUrl: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .max(500)
    .or(z.literal(""))
    .optional()
    .transform((v) => (v ? v : null)),
});

export const workspaceSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required").max(80),
  description: z.string().trim().max(500).optional().transform((v) => (v ? v : null)),
});

export const projectSchema = z.object({
  workspaceId: z.string().uuid("Invalid workspace"),
  name: z.string().trim().min(1, "Project name is required").max(120),
  description: z.string().trim().max(2000).optional().transform((v) => (v ? v : null)),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker")
    .optional()
    .transform((v) => (v ? v : null)),
  status: z.enum(["planning", "active", "on_hold", "completed", "archived"]).default("planning"),
});

export const taskSchema = z.object({
  projectId: z.string().uuid("Invalid project"),
  title: z.string().trim().min(1, "Task title is required").max(200),
  description: z.string().trim().max(4000).optional().transform((v) => (v ? v : null)),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  status: z.enum(["todo", "in_progress", "review", "done"]).default("todo"),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker")
    .optional()
    .transform((v) => (v ? v : null)),
  assigneeId: z.string().uuid().optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export const inviteMemberSchema = z.object({
  workspaceId: z.string().uuid("Invalid workspace"),
  email: emailSchema,
  role: z.enum(["admin", "member", "viewer"]).default("member"),
});

/** Flatten a ZodError to a single human-readable message. */
export function zodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
