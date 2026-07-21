import { NextRequest, NextResponse } from "next/server";
import { ttsCache } from "@/lib/twilio";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");

  if (!key) {
    return NextResponse.json({ error: "Missing key parameter" }, { status: 400 });
  }

  const cached = ttsCache.get(key);

  if (!cached || cached.expiresAt < Date.now()) {
    if (cached) ttsCache.delete(key);
    // Generate a fallback greeting
    const { generateTTS } = await import("@/lib/twilio");
    const buffer = await generateTTS("Thank you for calling. How can I help you today?", "nova");
    if (!buffer) {
      return NextResponse.json({ error: "Audio unavailable" }, { status: 404 });
    }
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  return new NextResponse(cached.buffer, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
