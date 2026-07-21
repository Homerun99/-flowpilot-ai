import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { processPhoneCall } from "@/lib/phone-receptionist";

export const maxDuration = 30;

/**
 * POST /api/phone-receptionist/process
 *
 * Processes a single turn of a phone conversation. Called by the Twilio
 * voice webhook (built by Platform Architect) after transcribing speech.
 *
 * Body: {
 *   transcript: string           // Caller's transcribed speech
 *   aiEmployeeId: string         // AI employee powering the call
 *   workspaceId: string          // Workspace
 *   callSid?: string             // Twilio call SID
 *   conversationHistory?: { role: "caller"|"assistant", content: string }[]
 *   callerPhone?: string         // Caller's phone number
 *   callerName?: string          // Caller's name (from Caller ID)
 * }
 *
 * Response: {
 *   success: true,
 *   data: {
 *     response: string           // Voice-optimized text (send to TTS)
 *     actions: PhoneAction[]     // What the AI did (booked appt, created lead, etc.)
 *     intent: string             // Detected caller intent
 *     shouldEndCall: boolean     // Whether to hang up
 *     callerContext: {}          // Extracted caller info
 *     turnCount: number
 *   }
 * }
 */
export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { transcript, aiEmployeeId, workspaceId, callSid, conversationHistory, callerPhone, callerName } = body;

    if (!transcript || typeof transcript !== "string") {
      return NextResponse.json({ success: false, error: "transcript is required (string)" }, { status: 400 });
    }
    if (!aiEmployeeId || !workspaceId) {
      return NextResponse.json({ success: false, error: "aiEmployeeId and workspaceId are required" }, { status: 400 });
    }

    const result = await processPhoneCall({
      transcript, callSid, aiEmployeeId, workspaceId,
      conversationHistory: Array.isArray(conversationHistory) ? conversationHistory : undefined,
      callerPhone, callerName,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("POST /api/phone-receptionist/process error:", error);
    return NextResponse.json({
      success: true,
      data: {
        response: "I apologize, but I'm having a technical issue. Let me have someone call you back as soon as possible.",
        actions: [{ type: "transfer_to_human", reason: "System error" }],
        intent: "other",
        shouldEndCall: true,
        callerContext: {},
        turnCount: 0,
      },
    });
  }
}
