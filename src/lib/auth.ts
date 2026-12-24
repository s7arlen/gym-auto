import type { OperatorRole } from "@/types/gym";

export const SESSION_COOKIE_NAME = "zeus_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  email: string;
  role: OperatorRole;
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    "zeus-fitness-local-dev-secret-change-in-production"
  );
}

export function getExpectedPassword(role: OperatorRole): string {
  if (role === "owner") {
    return process.env.AUTH_OWNER_PASSWORD?.trim() || "zeus1234";
  }
  return process.env.AUTH_DESK_PASSWORD?.trim() || "desk1234";
}

export function verifyCredentials(input: {
  email: string;
  password: string;
  role: OperatorRole;
}): boolean {
  const email = input.email.trim();
  if (!email || !email.includes("@")) return false;
  return input.password === getExpectedPassword(input.role);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(getAuthSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(input: {
  email: string;
  role: OperatorRole;
}): Promise<string> {
  const payload: SessionPayload = {
    email: input.email.trim(),
    role: input.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = toBase64Url(
    new TextEncoder().encode(JSON.stringify(payload))
  );
  const key = await importHmacKey();
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPayload)
  );
  const encodedSig = toBase64Url(new Uint8Array(signature));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  const [encodedPayload, encodedSig] = token.split(".", 2);
  if (!encodedPayload || !encodedSig) return null;

  try {
    const key = await importHmacKey();
    const sigBytes = fromBase64Url(encodedSig);
    const sigBuffer = new Uint8Array(sigBytes).buffer;
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      new TextEncoder().encode(encodedPayload)
    );
    if (!ok) return null;

    const payloadJson = new TextDecoder().decode(fromBase64Url(encodedPayload));
    const parsed = JSON.parse(payloadJson) as Partial<SessionPayload>;
    if (
      !parsed.email ||
      (parsed.role !== "owner" && parsed.role !== "front_desk") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { email: parsed.email, role: parsed.role, exp: parsed.exp };
  } catch {
    return null;
  }
}
