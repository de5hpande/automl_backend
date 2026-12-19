import { Schema, model, type HydratedDocument, type Types } from "mongoose";

// The CSV file of a project (stored in S3)
export interface IDataset {
  s3Key: string; // where the file is in the S3 bucket
  fileName: string; // the name the user uploaded, e.g. "customers.csv"
  size: number; // in bytes
  uploadedAt: Date;
}

// One project = one AI session (the project's _id is the AI session_id)
export interface IProject {
  userId: Types.ObjectId; // the owner
  name: string;
  dataset?: IDataset; // "?" = empty until the first upload
  createdAt: Date; // added by { timestamps: true }
  updatedAt: Date;
}

const datasetSchema = new Schema<IDataset>(
  {
    s3Key: { type: String, required: true },
    fileName: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false } // a part of the project, not a separate document
);

const projectSchema = new Schema<IProject>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    dataset: { type: datasetSchema, default: undefined },
  },
  { timestamps: true }
);

export const Project = model<IProject>("Project", projectSchema);

export type ProjectDocument = HydratedDocument<IProject>;
