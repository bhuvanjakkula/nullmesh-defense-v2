import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  activateSubscriptionWithLicense,
  parseSessionToken,
  sanitizeUser,
} from "@/lib/auth-store";

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const email = parseSessionToken(token);
    if (!email) {
      return NextResponse.json(
        { error: "Please sign in to your account before activating a paid license." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as { licenseKey?: string };
    if (!body.licenseKey) {
      return NextResponse.json(
        { error: "Please enter your verified payment license key." },
        { status: 400 }
      );
    }

    const res = activateSubscriptionWithLicense({
      email,
      licenseKey: body.licenseKey,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 403 });
    }

    return NextResponse.json({
      ok: true,
      user: sanitizeUser(res.user),
      message: `Subscription activated (${res.user.plan.replaceAll("_", " ")}). Full Command Deck unlocked.`,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
