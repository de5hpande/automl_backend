import { z } from "zod";

const nameField = z
  .string("Project name is required")
  .trim()
  .min(1, "Project name is required")
  .max(100, "Project name must be at most 100 characters");

export const createProjectSchema = z.object({ name: nameField });
export const renameProjectSchema = z.object({ name: nameField });

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type RenameProjectInput = z.infer<typeof renameProjectSchema>;
