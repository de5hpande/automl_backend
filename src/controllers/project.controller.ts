import type { Request, Response, NextFunction } from "express";
import { Project, type IDataset, type ProjectDocument } from "../models/project.model";
import { findOwnedProject, touchProject } from "../services/project.service";
import {
  getSessionView,
  getDatasetPreview,
  streamChat,
  streamApprove,
  deleteSession,
} from "../services/ai.service";
import { requireUser } from "../utils/requireUser";
import { AppError } from "../utils/AppError";
import { pipeSse } from "../utils/sse";
import {
  datasetQuerySchema,
  type CreateProjectInput,
  type RenameProjectInput,
  type ChatInput,
  type ApproveInput,
} from "../validators/project.validator";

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
    const ai = await getSessionView(project._id.toString()); // null until the first upload

    res.json({ success: true, data: { ...toProjectView(project), ai } });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /api/projects/:id/dataset?limit=50 ----------
export const getProjectDataset = async (
  req: Request<ProjectParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const project = await findOwnedProject(req.params.id, user._id);

    const query = datasetQuerySchema.safeParse(req.query);
    if (!query.success) {
      throw new AppError(query.error.issues[0]?.message ?? "Invalid query", 400);
    }

    const preview = await getDatasetPreview(project._id.toString(), query.data.limit);

    res.json({ success: true, data: preview });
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
// Deletes the AI session first, then the project. (The S3 file is added with the upload step.)
export const deleteProject = async (
  req: Request<ProjectParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const project = await findOwnedProject(req.params.id, user._id);

    // AI first: if the AI server is down this throws 503 and the project stays,
    // so we never lose track of an AI session that still exists
    await deleteSession(project._id.toString());
    await project.deleteOne();

    res.json({ success: true, message: "Project deleted" });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /api/projects/:id/chat (SSE stream) ----------
export const chatWithProject = async (
  req: Request<ProjectParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const project = await findOwnedProject(req.params.id, user._id);
    const { message } = req.body as ChatInput;

    const stream = await streamChat(project._id.toString(), message); // throws BEFORE streaming
    await touchProject(project._id);
    await pipeSse(stream, res); // from here on, errors arrive as SSE events
  } catch (err) {
    next(err);
  }
};

// ---------- POST /api/projects/:id/approve (SSE stream) ----------
export const approveProjectChange = async (
  req: Request<ProjectParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = requireUser(req);
    const project = await findOwnedProject(req.params.id, user._id);
    const decision = req.body as ApproveInput;

    const stream = await streamApprove(project._id.toString(), decision);
    await touchProject(project._id);
    await pipeSse(stream, res);
  } catch (err) {
    next(err);
  }
};
