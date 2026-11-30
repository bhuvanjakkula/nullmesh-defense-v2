import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  authenticateUser,
  createSessionToken,
  sanitizeUser,
} from "@/lib/auth-store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const res = authenticateUser({
      email: body.email,
      password: body.password,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 401 });
    }

    const token = createSessionToken(res.user.email);
    const response = NextResponse.json({
      authenticated: true,
      user: sanitizeUser(res.user),
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" && process.env.VERCEL === "1",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
