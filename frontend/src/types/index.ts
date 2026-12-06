export interface UserProfile {
  _id: string;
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
  createdAt: string;
}

export interface StartupFounder {
  _id: string;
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
  verificationStatus: "verified_mx" | "pattern_only" | "unverified";
  linkedinUrl: string;
  matchScore?: number;
  commonalities?: string[];
  matchReasons?: string[];
}

export type OutreachStatus =
  | "draft"
  | "queued"
  | "sent"
  | "opened"
  | "replied"
  | "follow_up";

export interface OutreachEvent {
  type: string;
  note: string;
  timestamp: string;
}

export interface OutreachRecord {
  _id: string;
  profileId: string | UserProfile;
  founderId: StartupFounder;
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
  sentAt?: string;
  events: OutreachEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface EmailVerificationResult {
  domain: string;
  inferredEmail: string;
  candidateEmails: string[];
  mxVerified: boolean;
  mxRecords: string[];
  verificationStatus: "verified_mx" | "pattern_only" | "unverified";
  notes: string;
}
