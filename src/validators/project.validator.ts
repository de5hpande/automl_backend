import { z } from "zod";

const nameField = z
  .string("Project name is required")
  .trim()
  .min(1, "Project name is required")
  .max(100, "Project name must be at most 100 characters");

export const createProjectSchema = z.object({ name: nameField });
export const renameProjectSchema = z.object({ name: nameField });

// GET /api/projects/:id/dataset?limit=50
export const datasetQuerySchema = z.object({
  limit: z.coerce
    .number("limit must be a number")
    .int("limit must be a whole number")
    .min(1, "limit must be at least 1")
    .max(500, "limit must be at most 500")
    .default(50),
});

// POST /api/projects/:id/chat (same limits as the AI server's ChatRequest)
export const chatSchema = z.object({
  message: z
    .string("Message is required")
    .trim()
    .min(1, "Message is required")
    .max(4000, "Message must be at most 4000 characters"),
});

// POST /api/projects/:id/approve (same shape as the AI server's ReviewDecision)
export const approveSchema = z
  .object({
    action: z.enum(["approve", "reject", "edit"], "action must be approve, reject or edit"),
    steps: z.array(z.record(z.string(), z.unknown())).optional(),
    code: z.string().optional(),
    feedback: z.string().max(2000, "Feedback must be at most 2000 characters").optional(),
  })
  .refine((body) => body.action !== "edit" || body.steps !== undefined || body.code !== undefined, {
    message: "To edit, send the new steps or the new code",
  });

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type RenameProjectInput = z.infer<typeof renameProjectSchema>;
export type ChatInput = z.infer<typeof chatSchema>;
export type ApproveInput = z.infer<typeof approveSchema>;
