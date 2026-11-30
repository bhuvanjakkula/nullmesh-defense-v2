import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  getUserByEmail,
  parseSessionToken,
  sanitizeUser,
} from "@/lib/auth-store";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const email = parseSessionToken(token);
  if (!email) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  const user = getUserByEmail(email);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  return NextResponse.json({
    authenticated: true,
    user: sanitizeUser(user),
  });
}
