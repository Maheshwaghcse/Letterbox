import crypto from "crypto";

const AUTH_SECRET =
  process.env.AUTH_SECRET?.trim() ||
  "reachindia-local-dev-secret-change-in-production";

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AuthTokenPayload {
  userId: string;
  email: string;
  name: string;
  iat: number;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const keyBuffer = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derived);
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4;
  const padded = pad ? normalized + "=".repeat(4 - pad) : normalized;
  return Buffer.from(padded, "base64").toString("utf8");
}

export function signAuthToken(user: {
  userId: string;
  email: string;
  name: string;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AuthTokenPayload = {
    userId: user.userId,
    email: user.email,
    name: user.name,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };

  const headerEncoded = base64UrlEncode(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  );
  const payloadEncoded = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerEncoded}.${payloadEncoded}`;

  const signature = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(data)
    .digest();
  return `${data}.${base64UrlEncode(signature)}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerEncoded, payloadEncoded, sigEncoded] = parts;
    const data = `${headerEncoded}.${payloadEncoded}`;

    const expectedSig = base64UrlEncode(
      crypto.createHmac("sha256", AUTH_SECRET).update(data).digest()
    );

    const a = Buffer.from(sigEncoded);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const payload = JSON.parse(
      base64UrlDecode(payloadEncoded)
    ) as AuthTokenPayload;
    if (!payload.userId || !payload.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}

export function generateResetCode(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export function hashResetCode(code: string): string {
  return crypto.createHash("sha256").update(code.trim()).digest("hex");
}
