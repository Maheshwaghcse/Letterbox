import mongoose, { Schema, Document, Types } from "mongoose";

export type OutreachStatus =
  | "draft"
  | "queued"
  | "sent"
  | "opened"
  | "replied"
  | "follow_up";

export interface IOutreachEvent {
  type: string;
  note: string;
  timestamp: Date;
}

export interface IOutreach extends Document {
  userId?: Types.ObjectId | null;
  profileId: Types.ObjectId;
  founderId: Types.ObjectId;
  matchScore: number;
  matchReasons: string[];
  commonalities: string[];
  subject: string;
  body: string;
  tone: "concise" | "warm" | "technical";
  status: OutreachStatus;
  testRecipientEmail?: string;
  previewUrl?: string;
  deliveryMode?: "smtp" | "ethereal" | "sandbox";
  sentAt?: Date;
  events: IOutreachEvent[];
  createdAt: Date;
  updatedAt: Date;
}

const OutreachEventSchema = new Schema<IOutreachEvent>(
  {
    type: { type: String, required: true },
    note: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const OutreachSchema = new Schema<IOutreach>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    profileId: {
      type: Schema.Types.ObjectId,
      ref: "UserProfile",
      required: true,
    },
    founderId: {
      type: Schema.Types.ObjectId,
      ref: "StartupFounder",
      required: true,
    },
    matchScore: { type: Number, default: 0 },
    matchReasons: { type: [String], default: [] },
    commonalities: { type: [String], default: [] },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    tone: {
      type: String,
      enum: ["concise", "warm", "technical"],
      default: "concise",
    },
    status: {
      type: String,
      enum: ["draft", "queued", "sent", "opened", "replied", "follow_up"],
      default: "draft",
    },
    testRecipientEmail: { type: String },
    previewUrl: { type: String },
    deliveryMode: {
      type: String,
      enum: ["smtp", "ethereal", "sandbox"],
    },
    sentAt: { type: Date },
    events: { type: [OutreachEventSchema], default: [] },
  },
  { timestamps: true }
);

export const Outreach = mongoose.model<IOutreach>("Outreach", OutreachSchema);
