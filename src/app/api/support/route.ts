import { NextResponse } from "next/server";
import { SUPPORT_EMAIL, createSupportTicket } from "@/lib/auth-store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      subject?: string;
      message?: string;
    };
    if (!body.email || !body.subject || !body.message) {
      return NextResponse.json(
        { error: "Email, subject, and message are required." },
        { status: 400 }
      );
    }
    const ticket = createSupportTicket({
      email: body.email,
      subject: body.subject,
      message: body.message,
    });
    return NextResponse.json({
      ok: true,
      ticket,
      routedTo: SUPPORT_EMAIL,
      message: `Support ticket ${ticket.id} logged and routed to ${SUPPORT_EMAIL}.`,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
