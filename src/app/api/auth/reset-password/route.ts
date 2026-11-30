import { NextResponse } from "next/server";
import { resetPasswordWithToken } from "@/lib/auth-store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      token?: string;
      newPassword?: string;
      confirmPassword?: string;
    };

    if (!body.token || !body.newPassword || !body.confirmPassword) {
      return NextResponse.json(
        { error: "Reset token, new password, and confirmation password are required." },
        { status: 400 }
      );
    }

    const res = resetPasswordWithToken({
      token: body.token,
      newPassword: body.newPassword,
      confirmPassword: body.confirmPassword,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      email: res.email,
      message: "Password updated successfully. You may now sign in with your new credentials.",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
