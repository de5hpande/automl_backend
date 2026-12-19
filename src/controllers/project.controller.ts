import type { Request, Response, NextFunction } from "express";
import { Project, type IDataset, type ProjectDocument } from "../models/project.model";
import { findOwnedProject } from "../services/project.service";
import { requireUser } from "../utils/requireUser";
import type { CreateProjectInput, RenameProjectInput } from "../validators/project.validator";

// What the frontend sees about a project (the S3 key stays private)
interface ProjectView {
  _id: string;
  name: string;
  dataset: Omit<IDataset, "s3Key"> | null;
  createdAt: Date;
  updatedAt: Date;
}

const toProjectView = (project: ProjectDocument): ProjectView => ({
  _id: project._id.toString(),
  name: project.name,
  dataset: project.dataset
    ? {
        fileName: project.dataset.fileName,
        size: project.dataset.size,
        uploadedAt: project.dataset.uploadedAt,
      }
    : null,
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

// The ":id" part of the URL, e.g. /api/projects/6b26e4...
type ProjectParams = { id: string };

// ---------- POST /api/projects ----------
export const createProject = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const { name } = req.body as CreateProjectInput;

    const project = await Project.create({ userId: user._id, name });

    res
      .status(201)
      .json({ success: true, message: "Project created", data: toProjectView(project) });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /api/projects ----------
export const listProjects = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);

    const projects = await Project.find({ userId: user._id }).sort({ updatedAt: -1 }); // newest first

    res.json({ success: true, data: projects.map(toProjectView) });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /api/projects/:id ----------
export const getProject = async (
  req: Request<ProjectParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const project = await findOwnedProject(req.params.id, user._id);

    res.json({ success: true, data: toProjectView(project) });
  } catch (err) {
    next(err);
  }
};

// ---------- PATCH /api/projects/:id ----------
export const renameProject = async (
  req: Request<ProjectParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const project = await findOwnedProject(req.params.id, user._id);
    const { name } = req.body as RenameProjectInput;

    project.name = name;
    await project.save();

    res.json({ success: true, message: "Project renamed", data: toProjectView(project) });
  } catch (err) {
    next(err);
  }
};

// ---------- DELETE /api/projects/:id ----------
// For now this deletes only the MongoDB project. Step 5 also deletes the AI session and the S3 file.
export const deleteProject = async (
  req: Request<ProjectParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const project = await findOwnedProject(req.params.id, user._id);

    await project.deleteOne();

    res.json({ success: true, message: "Project deleted" });
  } catch (err) {
    next(err);
  }
};
