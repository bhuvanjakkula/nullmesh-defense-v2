import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  registerUser,
  sanitizeUser,
} from "@/lib/auth-store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      mobile?: string;
      password?: string;
      confirmPassword?: string;
    };

    if (!body.email || !body.password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }
    if (
      body.confirmPassword !== undefined &&
      body.password !== body.confirmPassword
    ) {
      return NextResponse.json(
        { error: "Password and confirmation password do not match." },
        { status: 400 }
      );
    }

    const res = registerUser({
      email: body.email,
      mobile: body.mobile ?? "",
      password: body.password,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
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
