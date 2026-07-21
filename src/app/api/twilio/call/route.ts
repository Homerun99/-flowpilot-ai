import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getTwilio } from "@/lib/twilio";

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get("workspaceId");
  const callId = searchParams.get("callId");
  const action = searchParams.get("action");

  try {
    // Get specific call details
    if (callId) {
      const call = await prisma.callSession.findUnique({
        where: { id: callId },
        include: { messages: { orderBy: { createdAt: "asc" } }, lead: true, appointment: true },
      });
      if (!call) return NextResponse.json({ error: "Call not found" }, { status: 404 });
      return NextResponse.json(call);
    }

    // Get Twilio config status
    if (action === "config-status") {
      const configured = !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);
      return NextResponse.json({ configured, phoneNumber: process.env.TWILIO_PHONE_NUMBER || null });
    }

    // List calls for workspace
    if (!workspaceId) return NextResponse.json({ error: "workspaceId required" }, { status: 400 });

    const calls = await prisma.callSession.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { messages: { take: 1, orderBy: { createdAt: "desc" } } },
    });

    return NextResponse.json(calls);
  } catch (error) {
    console.error("Call API error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { action, workspaceId, aiEmployeeId, to } = body;

    switch (action) {
      case "test-connection": {
        try {
          const client = getTwilio();
          const account = await client.api.accounts(process.env.TWILIO_ACCOUNT_SID!).fetch();
          return NextResponse.json({ success: true, accountName: account.friendlyName });
        } catch {
          return NextResponse.json({ success: false, error: "Connection failed" }, { status: 400 });
        }
      }

      case "update-voice-config": {
        if (!aiEmployeeId) return NextResponse.json({ error: "aiEmployeeId required" }, { status: 400 });

        const employee = await prisma.aIEmployee.findUnique({ where: { id: aiEmployeeId } });
        if (!employee) return NextResponse.json({ error: "AI Employee not found" }, { status: 404 });

        const tools = Array.isArray(employee.tools) ? employee.tools : [];
        if (!tools.includes("voice")) {
          await prisma.aIEmployee.update({
            where: { id: aiEmployeeId },
            data: { tools: [...tools, "voice"] },
          });
        }

        return NextResponse.json({ success: true, message: "Voice capability enabled" });
      }

      case "initiate-call": {
        if (!to || !aiEmployeeId) return NextResponse.json({ error: "to and aiEmployeeId required" }, { status: 400 });

        const client = getTwilio();
        const call = await client.calls.create({
          to,
          from: process.env.TWILIO_PHONE_NUMBER!,
          url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/twilio/voice`,
        });

        return NextResponse.json({ success: true, callSid: call.sid });
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Call API error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
