import type { Types } from "mongoose";
import { Project, type ProjectDocument } from "../models/project.model";
import { AppError } from "../utils/AppError";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// Finds a project that belongs to this user.
// Someone else's project gives the SAME 404 as a missing one, so users can't discover other projects.
export const findOwnedProject = async (
  projectId: string,
  userId: Types.ObjectId
): Promise<ProjectDocument> => {
  if (!OBJECT_ID_PATTERN.test(projectId)) {
    throw new AppError("Project not found", 404);
  }

  const project = await Project.findOne({ _id: projectId, userId });
  if (!project) {
    throw new AppError("Project not found", 404);
  }
  return project;
};

// Marks a project as "just used", so it moves to the top of the list (sorted by updatedAt)
export const touchProject = async (projectId: Types.ObjectId): Promise<void> => {
  await Project.updateOne({ _id: projectId }, { updatedAt: new Date() }, { timestamps: false });
};
