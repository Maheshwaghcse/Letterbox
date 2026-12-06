import mongoose, { Schema, Document, Types } from "mongoose";

export interface IUserProfile extends Document {
  userId?: Types.ObjectId | null;
  name: string;
  email: string;
  headline: string;
  education: string[];
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  targetRoles: string[];
  preferredCities: string[];
  rawSummary: string;
  sourceType: "cv_upload" | "manual";
  fileName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserProfileSchema = new Schema<IUserProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true },
    headline: { type: String, default: "" },
    education: { type: [String], default: [] },
    pastCompanies: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    targetRoles: { type: [String], default: [] },
    preferredCities: { type: [String], default: [] },
    rawSummary: { type: String, default: "" },
    sourceType: {
      type: String,
      enum: ["cv_upload", "manual"],
      default: "manual",
    },
    fileName: { type: String },
  },
  { timestamps: true }
);

export const UserProfile = mongoose.model<IUserProfile>(
  "UserProfile",
  UserProfileSchema
);
