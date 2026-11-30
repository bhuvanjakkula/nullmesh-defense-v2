import { NextResponse } from "next/server";
import { SUPPORT_EMAIL, createPasswordResetToken } from "@/lib/auth-store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string };
    if (!body.email) {
      return NextResponse.json(
        { error: "Please enter your registered email ID." },
        { status: 400 }
      );
    }

    const res = createPasswordResetToken(body.email);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 404 });
    }

    const origin = req.headers.get("origin") || "http://localhost:3099";
    const resetPath = `/reset-password?token=${encodeURIComponent(res.token)}&email=${encodeURIComponent(res.email)}`;
    const resetUrl = `${origin}${resetPath}`;

    return NextResponse.json({
      ok: true,
      email: res.email,
      expiresAt: new Date(res.expiresAt).toISOString(),
      supportEmail: SUPPORT_EMAIL,
      resetPath,
      resetUrl,
      message: `Password update link issued for ${res.email} (valid for 15 minutes).`,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
