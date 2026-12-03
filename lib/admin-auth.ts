import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "tb_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

const DEV_ADMIN_PASSWORD = "tabriz-admin-dev";
const DEV_ADMIN_SESSION_SECRET = "tabriz-admin-dev-session-secret-change-me";
const SESSION_VERSION = "v1";

function configuredValue(name: string, devDefault: string): string | null {
  const value = process.env[name]?.trim();
  if (value) return value;
  return process.env.NODE_ENV === "production" ? null : devDefault;
}

function getAdminPassword(): string | null {
  return configuredValue("ADMIN_PASSWORD", DEV_ADMIN_PASSWORD);
}

function getSessionSecret(): string | null {
  return configuredValue("ADMIN_SESSION_SECRET", DEV_ADMIN_SESSION_SECRET);
}

function safeEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function verifyAdminPassword(password: string): boolean {
  const expected = getAdminPassword();
  if (!expected || !password) return false;
  return safeEqual(password, expected);
}

/** Creates an expiring token in the `v1.issuedAt.expiresAt.signature` format. */
export function createAdminSessionToken(now: number = Date.now()): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const issuedAt = Math.floor(now / 1000);
  const expiresAt = issuedAt + ADMIN_SESSION_MAX_AGE_SECONDS;
  const payload = `${SESSION_VERSION}.${issuedAt}.${expiresAt}`;
  return `${payload}.${signPayload(payload, secret)}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  now: number = Date.now(),
): boolean {
  if (!token) return false;

  const secret = getSessionSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 4) return false;

  const [version, issuedAtRaw, expiresAtRaw, signature] = parts;
  if (version !== SESSION_VERSION) return false;

  const issuedAt = Number(issuedAtRaw);
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isSafeInteger(issuedAt) || !Number.isSafeInteger(expiresAt)) return false;
  if (expiresAt * 1000 <= now || issuedAt * 1000 > now + 60_000) return false;

  const payload = `${version}.${issuedAtRaw}.${expiresAtRaw}`;
  return safeEqual(signature, signPayload(payload, secret));
}

export function getAdminSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  };
}

function readCookieValue(header: string | null, name: string): string | undefined {
  if (!header) return undefined;

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;

    const rawValue = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }

  return undefined;
}

async function readServerCookie(name: string): Promise<string | undefined> {
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    return cookieStore.get(name)?.value;
  } catch {
    return undefined;
  }
}

/**
 * Accepts an optional Request so Route Handlers can be tested outside a Next
 * request context. Server Components call it with no argument.
 */
export async function isAdminAuthenticated(request?: Request): Promise<boolean> {
  const token = request
    ? readCookieValue(request.headers.get("cookie"), ADMIN_SESSION_COOKIE)
    : await readServerCookie(ADMIN_SESSION_COOKIE);

  return verifyAdminSessionToken(token);
}
