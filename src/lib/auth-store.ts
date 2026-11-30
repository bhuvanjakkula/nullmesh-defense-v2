/**
 * NullMesh Defense v2 — PQC-Hardened Authentication, Password Reset & Paid License Store
 *
 * Security controls:
 * - Salted PBKDF2-SHA-256 (210,000 iterations) password hashing with timingSafeEqual
 * - HMAC-SHA-256 signed HttpOnly session tokens
 * - Single-use SHA-256-hashed 15-minute password reset tokens
 * - Strict paid subscription gating (FREE / UNPAID users cannot access Command Deck)
 * - Cryptographically verified institutional license key activation
 */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type SubscriptionPlan = "NONE" | "TACTICAL_COMMAND" | "ENTERPRISE_MULTIDOMAIN" | "SOVEREIGN";

export interface UserRecord {
  id: string;
  email: string;
  mobile: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  subscriptionStatus: "UNPAID" | "ACTIVE";
  plan: SubscriptionPlan;
  licenseKey: string | null;
  activatedAt: string | null;
}

export interface ResetTokenRecord {
  email: string;
  tokenHash: string;
  expiresAt: number;
  used: boolean;
}

export interface SupportTicket {
  id: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface AuthDb {
  users: Record<string, UserRecord>;
  resetTokens: Record<string, ResetTokenRecord>;
  supportTickets: SupportTicket[];
}

const DATA_DIR =
  process.env.VERCEL === "1"
    ? path.join(os.tmpdir(), "nullmesh-data")
    : path.join(process.cwd(), ".nullmesh-data");
const DB_PATH = path.join(DATA_DIR, "auth-db.json");
let memoryFallbackDb: AuthDb | null = null;
const SESSION_SECRET =
  process.env.NULLMESH_SESSION_SECRET ||
  "nullmesh-v2-pqc-session-secret-apollo-ai-global-2026";
const LICENSE_SECRET =
  process.env.NULLMESH_LICENSE_SECRET ||
  "nullmesh-v2-license-hmac-apollo-ai-global-2026";

export const SESSION_COOKIE_NAME = "nullmesh_session";
export const SUPPORT_EMAIL = "contact@apolloaiglobalcompany.com";

export const STRIPE_LINKS = {
  TACTICAL_COMMAND: "https://buy.stripe.com/fZu14fbtIbGd3mL8km2oE1w",
  ENTERPRISE_MULTIDOMAIN: "https://buy.stripe.com/3cI14fdBQaC9e1p0RU2oE1v",
} as const;

function ensureDb(): AuthDb {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const initial: AuthDb = memoryFallbackDb ?? {
        users: {},
        resetTokens: {},
        supportTickets: [],
      };
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
      memoryFallbackDb = initial;
      return initial;
    }
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf-8")) as AuthDb;
    memoryFallbackDb = parsed;
    return parsed;
  } catch {
    if (!memoryFallbackDb) {
      memoryFallbackDb = { users: {}, resetTokens: {}, supportTickets: [] };
    }
    return memoryFallbackDb;
  }
}

function saveDb(db: AuthDb): void {
  memoryFallbackDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Fall back gracefully to in-memory cache if filesystem is read-only
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashPassword(password: string, saltHex?: string): {
  salt: string;
  hash: string;
} {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(password, salt, 210_000, 32, "sha256")
    .toString("hex");
  return { salt, hash };
}

export function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string
): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/** Generate a verifiable HMAC-signed institutional license key */
export function generateLicenseKey(
  plan: "TACTICAL_COMMAND" | "ENTERPRISE_MULTIDOMAIN" | "SOVEREIGN",
  serial: string
): string {
  const prefix =
    plan === "TACTICAL_COMMAND"
      ? "NMD-TAC"
      : plan === "ENTERPRISE_MULTIDOMAIN"
        ? "NMD-ENT"
        : "NMD-SOV";
  const cleanSerial = serial.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  const sig = crypto
    .createHmac("sha256", LICENSE_SECRET)
    .update(`${prefix}-${cleanSerial}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
  return `${prefix}-${cleanSerial}-${sig}`;
}

export function verifyLicenseKey(rawKey: string): {
  valid: boolean;
  plan: SubscriptionPlan;
} {
  const key = rawKey.trim().toUpperCase();
  const parts = key.split("-");
  if (parts.length !== 4 || parts[0] !== "NMD") {
    return { valid: false, plan: "NONE" };
  }
  const [, tierCode, serial, providedSig] = parts;
  const plan: SubscriptionPlan =
    tierCode === "TAC"
      ? "TACTICAL_COMMAND"
      : tierCode === "ENT"
        ? "ENTERPRISE_MULTIDOMAIN"
        : tierCode === "SOV"
          ? "SOVEREIGN"
          : "NONE";
  if (plan === "NONE" || serial.length < 4 || providedSig.length !== 8) {
    return { valid: false, plan: "NONE" };
  }
  const expected = generateLicenseKey(plan, serial);
  const a = Buffer.from(key, "utf-8");
  const b = Buffer.from(expected, "utf-8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, plan: "NONE" };
  }
  return { valid: true, plan };
}

export function createSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      email: normalizeEmail(email),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function parseSessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf-8")
    ) as { email: string; exp: number };
    if (Date.now() > parsed.exp) return null;
    return parsed.email;
  } catch {
    return null;
  }
}

export function sanitizeUser(u: UserRecord) {
  return {
    id: u.id,
    email: u.email,
    mobile: u.mobile,
    subscriptionStatus: u.subscriptionStatus,
    plan: u.plan,
    activatedAt: u.activatedAt,
    createdAt: u.createdAt,
  };
}

export function registerUser(params: {
  email: string;
  mobile: string;
  password: string;
}): { ok: true; user: UserRecord } | { ok: false; error: string } {
  const email = normalizeEmail(params.email);
  if (!email.includes("@") || !email.includes(".")) {
    return { ok: false, error: "Please enter a valid enterprise email address." };
  }
  if (params.password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const db = ensureDb();
  if (db.users[email]) {
    return { ok: false, error: "An account with this email already exists. Please Sign In." };
  }

  const { salt, hash } = hashPassword(params.password);
  const user: UserRecord = {
    id: `USR-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
    email,
    mobile: params.mobile.trim() || "Unverified",
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
    subscriptionStatus: "UNPAID",
    plan: "NONE",
    licenseKey: null,
    activatedAt: null,
  };

  db.users[email] = user;
  saveDb(db);
  return { ok: true, user };
}

export function authenticateUser(params: {
  email: string;
  password: string;
}): { ok: true; user: UserRecord } | { ok: false; error: string } {
  const email = normalizeEmail(params.email);
  const db = ensureDb();
  const user = db.users[email];
  if (!user || !verifyPassword(params.password, user.passwordSalt, user.passwordHash)) {
    return { ok: false, error: "Invalid email or password." };
  }
  return { ok: true, user };
}

export function getUserByEmail(email: string): UserRecord | null {
  const db = ensureDb();
  return db.users[normalizeEmail(email)] ?? null;
}

export function createPasswordResetToken(emailRaw: string):
  | { ok: true; token: string; email: string; expiresAt: number }
  | { ok: false; error: string } {
  const email = normalizeEmail(emailRaw);
  const db = ensureDb();
  if (!db.users[email]) {
    return {
      ok: false,
      error: "No registered account found for that email address.",
    };
  }

  const token = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = Date.now() + 1000 * 60 * 15; // 15 minutes

  db.resetTokens[tokenHash] = {
    email,
    tokenHash,
    expiresAt,
    used: false,
  };
  saveDb(db);
  return { ok: true, token, email, expiresAt };
}

export function resetPasswordWithToken(params: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): { ok: true; email: string } | { ok: false; error: string } {
  if (params.newPassword.length < 8) {
    return { ok: false, error: "New password must be at least 8 characters." };
  }
  if (params.newPassword !== params.confirmPassword) {
    return { ok: false, error: "New password and confirmation password do not match." };
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(params.token.trim())
    .digest("hex");
  const db = ensureDb();
  const record = db.resetTokens[tokenHash];

  if (!record || record.used) {
    return { ok: false, error: "Reset link is invalid or has already been used." };
  }
  if (Date.now() > record.expiresAt) {
    return { ok: false, error: "Reset link has expired. Please request a new one." };
  }

  const user = db.users[record.email];
  if (!user) {
    return { ok: false, error: "Associated account not found." };
  }

  const { salt, hash } = hashPassword(params.newPassword);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  record.used = true;
  saveDb(db);

  return { ok: true, email: user.email };
}

export function activateSubscriptionWithLicense(params: {
  email: string;
  licenseKey: string;
}): { ok: true; user: UserRecord } | { ok: false; error: string } {
  const check = verifyLicenseKey(params.licenseKey);
  if (!check.valid) {
    return {
      ok: false,
      error: `Invalid or unverified payment license key. Complete Stripe Checkout or contact ${SUPPORT_EMAIL} with your Stripe receipt for immediate activation.`,
    };
  }
  const db = ensureDb();
  const user = db.users[normalizeEmail(params.email)];
  if (!user) {
    return { ok: false, error: "Authenticated account not found." };
  }

  user.subscriptionStatus = "ACTIVE";
  user.plan = check.plan;
  user.licenseKey = params.licenseKey.trim().toUpperCase();
  user.activatedAt = new Date().toISOString();
  saveDb(db);
  return { ok: true, user };
}

export function createSupportTicket(params: {
  email: string;
  subject: string;
  message: string;
}): SupportTicket {
  const db = ensureDb();
  const ticket: SupportTicket = {
    id: `SUP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    email: params.email.trim(),
    subject: params.subject.trim(),
    message: params.message.trim(),
    createdAt: new Date().toISOString(),
  };
  db.supportTickets.unshift(ticket);
  saveDb(db);
  return ticket;
}
