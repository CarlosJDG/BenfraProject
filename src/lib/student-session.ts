import { createHmac, scryptSync, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { normalizeDocumentId } from "@/lib/identity";

export const STUDENT_SESSION_COOKIE = "benfra_student_session";
const SESSION_DAYS = 7;

/** @deprecated Use normalizeDocumentId — mantiene compatibilidad */
export function normalizeCi(ci: string): string {
  return normalizeDocumentId(ci);
}

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = scryptSync(pin, salt, 64).toString("hex");
  try {
    return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(test, "hex"));
  } catch {
    return false;
  }
}

function sessionSecret(): string {
  return (
    process.env.STUDENT_SESSION_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "benfra-dev-student-session"
  );
}

type SessionPayload = {
  ci: string;
  exp: number;
};

function sign(payload: SessionPayload): string {
  const body = JSON.stringify(payload);
  const sig = createHmac("sha256", sessionSecret()).update(body).digest("hex");
  return Buffer.from(JSON.stringify({ body, sig })).toString("base64url");
}

export function buildStudentSessionToken(ci: string): string {
  return sign({
    ci: normalizeDocumentId(ci),
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

function verify(token: string): SessionPayload | null {
  try {
    const parsed = JSON.parse(Buffer.from(token, "base64url").toString()) as {
      body: string;
      sig: string;
    };
    const expected = createHmac("sha256", sessionSecret()).update(parsed.body).digest("hex");
    if (expected !== parsed.sig) return null;
    const payload = JSON.parse(parsed.body) as SessionPayload;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createStudentSession(ci: string): Promise<string> {
  const cookieStore = await cookies();
  const token = buildStudentSessionToken(ci);
  cookieStore.set(STUDENT_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return token;
}

export async function applyStudentSessionToken(token: string): Promise<boolean> {
  const payload = verify(token);
  if (!payload) return false;

  const cookieStore = await cookies();
  cookieStore.set(STUDENT_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return true;
}

export async function clearStudentSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(STUDENT_SESSION_COOKIE);
}

export async function getStudentSession(): Promise<{ ci: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verify(token);
  if (!payload) return null;
  return { ci: payload.ci };
}
