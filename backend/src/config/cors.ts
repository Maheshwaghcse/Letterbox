import { CorsOptions } from "cors";

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

export function buildAllowedOrigins(): string[] {
  const raw = process.env.CLIENT_ORIGIN || "http://localhost:3000";
  return raw
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
}

export function isOriginAllowed(origin: string | undefined): boolean {
  // Allow server-to-server, curl, healthchecks, and same-origin requests
  if (!origin) return true;

  const normalized = normalizeOrigin(origin);
  const allowed = buildAllowedOrigins();

  if (allowed.includes("*") || allowed.includes(normalized)) {
    return true;
  }

  if (
    process.env.ALLOW_VERCEL_PREVIEWS === "true" &&
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)
  ) {
    return true;
  }

  return false;
}

export const corsOriginValidator: CorsOptions["origin"] = (origin, callback) => {
  if (isOriginAllowed(origin)) {
    callback(null, true);
    return;
  }
  callback(new Error(`Origin not allowed by CORS: ${origin}`));
};
