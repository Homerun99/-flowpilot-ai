import { NextRequest, NextResponse } from "next/server";
import { processCallerMessage, createCallSession, updateCallSession, getTwilio, transcribeAudio, generateTTS } from "@/lib/twilio";
import { prisma } from "@/lib/prisma";
import twilio from "twilio";

const { VoiceResponse } = twilio.twiml;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const callSid = formData.get("CallSid") as string;
    const from = formData.get("From") as string;
    const to = formData.get("To") as string;
    const callStatus = formData.get("CallStatus") as string;
    const speechResult = formData.get("SpeechResult") as string;
    const recordingUrl = formData.get("RecordingUrl") as string;

    const twiml = new VoiceResponse();

    // Handle completed/failed calls
    if (callStatus === "completed" || callStatus === "no-answer" || callStatus === "busy" || callStatus === "failed") {
      if (callSid) {
        await updateCallSession(callSid, {
          status: callStatus,
          recordingUrl: recordingUrl || null,
          endedAt: new Date(),
        });
      }
      return new NextResponse(twiml.toString(), {
        headers: { "Content-Type": "text/xml" },
      });
    }

    // Initial call greeting
    if (!speechResult && callStatus === "ringing") {
      // Look up workspace by phone number
      const aiEmployee = await prisma.aIEmployee.findFirst({
        where: { phoneNumber: to },
        include: { workspace: true },
      });

      if (!aiEmployee) {
        twiml.say({ voice: "alice" }, "Sorry, this number is not configured. Please try again later.");
        twiml.hangup();
        return new NextResponse(twiml.toString(), { headers: { "Content-Type": "text/xml" } });
      }

      // Create call session
      await createCallSession({
        twilioCallSid: callSid,
        from,
        to,
        status: "in-progress",
        direction: "inbound",
        workspaceId: aiEmployee.workspaceId,
        aiEmployeeId: aiEmployee.id,
      });

      // Generate greeting TTS
      const greeting = `Thank you for calling ${aiEmployee.workspace.name}. This is the AI receptionist. How can I help you today?`;
      const audioKey = `${callSid}-greeting-${Date.now()}`;
      const audioBuffer = await generateTTS(greeting, "nova");

      if (audioBuffer) {
        const { ttsCache } = await import("@/lib/twilio");
        ttsCache.set(audioKey, { buffer: audioBuffer, expiresAt: Date.now() + 3600000 });
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        twiml.play(`${appUrl}/api/twilio/audio?key=${encodeURIComponent(audioKey)}`);
      } else {
        twiml.say({ voice: "alice" }, escapeXml(greeting));
      }

      twiml.gather({
        input: ["speech"],
        timeout: 5,
        speechTimeout: "auto",
        action: `/api/webhooks/twilio/voice`,
      });

      return new NextResponse(twiml.toString(), { headers: { "Content-Type": "text/xml" } });
    }

    // Process speech
    if (speechResult && callSid) {
      const callerText = speechResult.trim();

      // Check for hangup keywords
      const goodbyePhrases = /\b(goodbye|bye|thank you|thanks|that'?s all|no thanks|have a good day)\b/i;
      if (goodbyePhrases.test(callerText)) {
        twiml.say({ voice: "alice" }, "Thank you for calling. Have a great day!");
        twiml.hangup();
        await updateCallSession(callSid, { status: "completed", endedAt: new Date() });
        return new NextResponse(twiml.toString(), { headers: { "Content-Type": "text/xml" } });
      }

      // Process through AI brain
      const response = await processCallerMessage({
        transcript: callerText,
        callSid,
        from,
        to,
      });

      // Generate TTS response
      const audioKey = `${callSid}-turn-${Date.now()}`;
      const audioBuffer = await generateTTS(response, "nova");

      if (audioBuffer) {
        const { ttsCache } = await import("@/lib/twilio");
        ttsCache.set(audioKey, { buffer: audioBuffer, expiresAt: Date.now() + 3600000 });
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        twiml.play(`${appUrl}/api/twilio/audio?key=${encodeURIComponent(audioKey)}`);
      } else {
        twiml.say({ voice: "alice" }, escapeXml(response));
      }

      // Continue gathering
      twiml.gather({
        input: ["speech"],
        timeout: 5,
        speechTimeout: "auto",
        action: `/api/webhooks/twilio/voice`,
      });
    }

    return new NextResponse(twiml.toString(), { headers: { "Content-Type": "text/xml" } });
  } catch (error) {
    console.error("Voice webhook error:", error);
    const twiml = new VoiceResponse();
    twiml.say({ voice: "alice" }, "I'm sorry, I encountered an error. Please try again or call back later.");
    twiml.hangup();
    return new NextResponse(twiml.toString(), { headers: { "Content-Type": "text/xml" } });
  }
}

function escapeXml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
