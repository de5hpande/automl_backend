import { Router } from "express";
import { userAuth } from "../middlewares/auth";
import { validateBody } from "../middlewares/validate";
import {
  createProjectSchema,
  renameProjectSchema,
  chatSchema,
  approveSchema,
} from "../validators/project.validator";
import {
  createProject,
  listProjects,
  getProject,
  getProjectDataset,
  renameProject,
  deleteProject,
  chatWithProject,
  approveProjectChange,
} from "../controllers/project.controller";

export const projectRouter = Router();

projectRouter.use(userAuth); // every project route needs a logged-in user

projectRouter.post("/", validateBody(createProjectSchema), createProject);
projectRouter.get("/", listProjects);
projectRouter.get("/:id", getProject);
projectRouter.get("/:id/dataset", getProjectDataset);
projectRouter.patch("/:id", validateBody(renameProjectSchema), renameProject);
projectRouter.delete("/:id", deleteProject);
projectRouter.post("/:id/chat", validateBody(chatSchema), chatWithProject);
projectRouter.post("/:id/approve", validateBody(approveSchema), approveProjectChange);
