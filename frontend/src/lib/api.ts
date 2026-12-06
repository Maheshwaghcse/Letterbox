import { io, Socket } from "socket.io-client";
import {
  AuthUser,
  EmailVerificationResult,
  OutreachRecord,
  OutreachStatus,
  StartupFounder,
  UserProfile,
} from "@/types";

export const AUTH_TOKEN_KEY = "reachindia_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || API_URL;

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      autoConnect: true,
    });
  }
  return socketInstance;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers || {});
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function getHealth(): Promise<{
  ok: boolean;
  founderCount: number;
  profileCount: number;
  outreachCount: number;
}> {
  return request("/api/health");
}

export async function getLatestProfile(): Promise<{
  profile: UserProfile | null;
}> {
  return request("/api/profile/latest");
}

export async function parseProfileForm(
  formData: FormData
): Promise<{ profile: UserProfile }> {
  return request("/api/profile/parse-cv", {
    method: "POST",
    body: formData,
  });
}

export async function updateProfile(
  id: string,
  payload: Partial<UserProfile>
): Promise<{ profile: UserProfile }> {
  return request(`/api/profile/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getFounders(params?: {
  sector?: string;
  city?: string;
  search?: string;
  profileId?: string;
}): Promise<{ founders: StartupFounder[]; profileId: string | null }> {
  const query = new URLSearchParams();
  if (params?.sector && params.sector !== "All") query.set("sector", params.sector);
  if (params?.city && params.city !== "All") query.set("city", params.city);
  if (params?.search) query.set("search", params.search);
  if (params?.profileId) query.set("profileId", params.profileId);
  const qs = query.toString();
  return request(`/api/founders${qs ? `?${qs}` : ""}`);
}

export async function runMatching(
  profileId?: string
): Promise<{ profile: UserProfile; results: StartupFounder[] }> {
  return request("/api/match/rank", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profileId }),
  });
}

export async function getFounderById(id: string): Promise<{
  founder: StartupFounder;
  profile: UserProfile | null;
}> {
  return request(`/api/founders/${id}`);
}

export async function verifyFounderEmail(id: string): Promise<{
  verification: EmailVerificationResult;
  founder: StartupFounder;
}> {
  return request(`/api/founders/${id}/verify-email`, {
    method: "POST",
  });
}

export async function createOrGetDraft(payload: {
  founderId: string;
  profileId?: string;
  tone?: "concise" | "warm" | "technical";
  regenerate?: boolean;
}): Promise<{ outreach: OutreachRecord }> {
  return request("/api/outreach/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getOutreachList(): Promise<{
  outreach: OutreachRecord[];
}> {
  return request("/api/outreach");
}

export async function updateOutreach(
  id: string,
  payload: { subject?: string; body?: string; status?: OutreachStatus }
): Promise<{ outreach: OutreachRecord }> {
  return request(`/api/outreach/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function sendSafeTest(
  id: string,
  payload: { testRecipientEmail?: string; subject?: string; body?: string }
): Promise<{
  outreach: OutreachRecord;
  sendResult: {
    success: boolean;
    deliveryMode: "smtp" | "ethereal" | "sandbox";
    testRecipientEmail: string;
    previewUrl?: string;
    note: string;
  };
}> {
  return request(`/api/outreach/${id}/send-test`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

// Optional Auth APIs
export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  return request("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  return request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getCurrentUser(): Promise<{ user: AuthUser | null }> {
  return request("/api/auth/me");
}

export async function forgotPassword(payload: {
  email: string;
}): Promise<{
  ok: boolean;
  message: string;
  deliveryMode?: "smtp" | "ethereal" | "sandbox";
  previewUrl?: string;
  devResetCode?: string;
}> {
  return request("/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function resetPassword(payload: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  return request("/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
