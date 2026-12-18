import { Schema, model, type Model, type HydratedDocument } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { env } from "../config/env";

// 1. The fields every user has
export interface IUser {
  firstName: string;
  lastName: string;
  emailId: string;
  password: string; // the bcrypt HASH, never the real password
  isEmailVerified: boolean;
}

// 2. The functions every user has
export interface IUserMethods {
  getJWT(): string;
  validatePassword(passwordInputByUser: string): Promise<boolean>;
}

// 3. The model type: IUser fields + no extra query helpers ({}) + our methods
type UserModel = Model<IUser, {}, IUserMethods>;

// 4. The schema: the rules MongoDB data must follow
const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    firstName: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    emailId: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    isEmailVerified: { type: Boolean, default: false },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// 5. Methods: "this" is the user document the method is called on
userSchema.method("getJWT", function getJWT(): string {
  return jwt.sign({ _id: this._id.toString() }, env.JWT_SECRET, { expiresIn: "1d" });
});

userSchema.method(
  "validatePassword",
  async function validatePassword(passwordInputByUser: string): Promise<boolean> {
    return bcrypt.compare(passwordInputByUser, this.password);
  }
);

// 6. The model you use in code: User.findOne(), new User(), ...
export const User = model<IUser, UserModel>("User", userSchema);

// 7. The type of ONE user loaded from the database (we'll use it for req.user later)
export type UserDocument = HydratedDocument<IUser, IUserMethods>;
