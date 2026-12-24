import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyCredentials,
} from "@/lib/auth";
import type { OperatorRole } from "@/types/gym";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "invalid_request", message: "Invalid login payload." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role: OperatorRole =
    body.role === "front_desk" ? "front_desk" : "owner";

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "validation_error", message: "Enter a valid email address." },
      { status: 400 }
    );
  }

  if (!verifyCredentials({ email, password, role })) {
    return NextResponse.json(
      {
        error: "invalid_credentials",
        message:
          role === "owner"
            ? "Invalid password for Owner access."
            : "Invalid password for Front Desk access.",
      },
      { status: 401 }
    );
  }

  const token = await signSessionToken({ email, role });
  const res = NextResponse.json({ authenticated: true, email, role });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
