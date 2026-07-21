import { NextRequest, NextResponse } from "next/server";
import { transcribeAudio, updateCallSession, createLeadFromCall } from "@/lib/twilio";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const callSid = formData.get("CallSid") as string;
    const recordingUrl = formData.get("RecordingUrl") as string;
    const recordingDuration = formData.get("RecordingDuration") as string;

    if (!callSid || !recordingUrl) {
      return NextResponse.json({ error: "Missing CallSid or RecordingUrl" }, { status: 400 });
    }

    // Transcribe recording
    let transcription = "";
    try {
      transcription = await transcribeAudio(recordingUrl);
    } catch {
      transcription = "Transcription unavailable";
    }

    // Update call session
    await updateCallSession(callSid, {
      recordingUrl,
      transcription,
      duration: recordingDuration ? parseInt(recordingDuration) : undefined,
    });

    // Try to extract lead info
    if (transcription && transcription.length > 10) {
      try {
        await createLeadFromCall(callSid, transcription);
      } catch {
        // Non-critical
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Recording webhook error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
