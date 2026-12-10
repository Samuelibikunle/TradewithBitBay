import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

const scrypt = promisify(scryptCallback);
const cookieName = "twb_session";
const sessionLifetime = 60 * 60 * 24 * 7;

export type Session = {
  id: string;
  role: "client" | "admin";
  expires: number;
};

let developmentSecret: string | undefined;

function getSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production.");
  }
  developmentSecret ??= randomBytes(32).toString("hex");
  return developmentSecret;
}

function sign(payload: string) {
  return createHmac("sha256", getSecret()).update(payload).digest();
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt.toString("hex")}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex || !/^[a-f0-9]+$/i.test(saltHex + hashHex)) {
    return false;
  }
  const expected = Buffer.from(hashHex, "hex");
  const actual = (await scrypt(password, Buffer.from(saltHex, "hex"), expected.length)) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function verifyConfiguredAdmin(email: string, password: string) {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredEmail || !configuredPassword) return false;
  return (
    safeEqual(email.toLowerCase(), configuredEmail) &&
    safeEqual(password, configuredPassword)
  );
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function setSession(response: NextResponse, id: string, role: Session["role"]) {
  const session: Session = {
    id,
    role,
    expires: Date.now() + sessionLifetime * 1000,
  };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = sign(payload).toString("base64url");
  response.cookies.set(cookieName, `${payload}.${signature}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetime,
  });
}

export function clearSession(response: NextResponse) {
  response.cookies.set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<Session | null> {
  const value = (await cookies()).get(cookieName)?.value;
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const actualSignature = Buffer.from(signature, "base64url");
  const expectedSignature = sign(payload);
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }
  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Session;
    if (
      typeof session.id !== "string" ||
      !["client", "admin"].includes(session.role) ||
      typeof session.expires !== "number" ||
      session.expires <= Date.now()
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}
