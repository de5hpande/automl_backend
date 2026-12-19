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

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type RenameProjectInput = z.infer<typeof renameProjectSchema>;
