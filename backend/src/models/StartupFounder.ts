import mongoose, { Schema, Document } from "mongoose";

export type VerificationStatus = "verified_mx" | "pattern_only" | "unverified";

export interface IStartupFounder extends Document {
  founderName: string;
  role: string;
  company: string;
  domain: string;
  companyWebsite: string;
  city: string;
  sector: string;
  stage: string;
  funding: string;
  companyOneLiner: string;
  bio: string;
  education: string[];
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  recentNews: string;
  emailPattern: string;
  inferredEmail: string;
  candidateEmails: string[];
  mxVerified: boolean;
  mxRecords: string[];
  verificationStatus: VerificationStatus;
  linkedinUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const StartupFounderSchema = new Schema<IStartupFounder>(
  {
    founderName: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    domain: { type: String, required: true, trim: true },
    companyWebsite: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    sector: { type: String, required: true, trim: true },
    stage: { type: String, required: true, trim: true },
    funding: { type: String, default: "Undisclosed" },
    companyOneLiner: { type: String, required: true },
    bio: { type: String, required: true },
    education: { type: [String], default: [] },
    pastCompanies: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    recentNews: { type: String, default: "" },
    emailPattern: { type: String, default: "{first}@{domain}" },
    inferredEmail: { type: String, required: true },
    candidateEmails: { type: [String], default: [] },
    mxVerified: { type: Boolean, default: false },
    mxRecords: { type: [String], default: [] },
    verificationStatus: {
      type: String,
      enum: ["verified_mx", "pattern_only", "unverified"],
      default: "pattern_only",
    },
    linkedinUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

export const StartupFounder = mongoose.model<IStartupFounder>(
  "StartupFounder",
  StartupFounderSchema
);
