import Twilio from "twilio";
import { prisma } from "@/lib/prisma";
import { generateChatResponse } from "@/lib/openai";
import { searchKnowledgeBase } from "@/lib/knowledge";
import OpenAI from "openai";

// ── Twilio Client Singleton ──────────────────────────────────────────

let _twilio: Twilio.Twilio | null = null;

function getTwilio(): Twilio.Twilio {
  if (!_twilio) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (!accountSid || !authToken) {
      throw new Error("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set in environment");
    }
    _twilio = Twilio(accountSid, authToken);
  }
  return _twilio;
}

export function resetTwilio(): void {
  _twilio = null;
}

// ── OpenAI Audio Helpers ─────────────────────────────────────────────

function getOpenAIForAudio(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "sk-placeholder") {
    throw new Error("OPENAI_API_KEY is not configured.");
  }
  return new OpenAI({ apiKey });
}

/**
 * Transcribe audio using OpenAI Whisper.
 */
export async function transcribeAudio(audioUrl: string): Promise<string> {
  const openai = getOpenAIForAudio();
  const response = await fetch(audioUrl, {
    headers: {
      Authorization: `Basic ${Buffer.from(
        `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
      ).toString("base64")}`,
    },
  });
  if (!response.ok) throw new Error(`Failed to download recording: ${response.status}`);
  const audioBuffer = Buffer.from(await response.arrayBuffer());
  const blob = new Blob([audioBuffer], { type: "audio/wav" });
  const file = new File([blob], "recording.wav", { type: "audio/wav" });
  const transcription = await openai.audio.transcriptions.create({ model: "whisper-1", file, response_format: "text" });
  return transcription;
}

/**
 * Generate speech (TTS) using OpenAI.
 */
export async function generateSpeech(
  text: string,
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" = "nova"
): Promise<{ audioBase64: string; contentType: string }> {
  const openai = getOpenAIForAudio();
  const mp3 = await openai.audio.speech.create({ model: "tts-1", voice, input: text, response_format: "mp3" });
  const buffer = Buffer.from(await mp3.arrayBuffer());
  return { audioBase64: buffer.toString("base64"), contentType: "audio/mpeg" };
}

// ── AI Receptionist Brain ────────────────────────────────────────────

/**
 * Process a caller's transcribed message through the AI employee and return a voice response.
 * Uses the phone-receptionist engine when available, with chat-based fallback.
 */
export async function processCallerMessage(
  callerMessage: string,
  aiEmployeeId: string,
  conversationHistory: { role: "user" | "assistant"; content: string }[],
  callerInfo?: { phoneNumber: string; name?: string }
): Promise<string> {
  // Try the advanced phone-receptionist engine
  try {
    const { processPhoneCall } = await import("@/lib/phone-receptionist");

    const employee = await prisma.aIEmployee.findUnique({
      where: { id: aiEmployeeId },
      select: { workspaceId: true, isActive: true },
    });

    if (!employee || !employee.isActive) {
      return "I'm sorry, the AI receptionist is currently unavailable. Please try again later or leave a message.";
    }

    const voiceHistory = conversationHistory.map((m) => ({
      role: (m.role === "user" ? "caller" : "assistant") as "caller" | "assistant",
      content: m.content,
    }));

    const result = await processPhoneCall({
      transcript: callerMessage,
      aiEmployeeId,
      workspaceId: employee.workspaceId,
      conversationHistory: voiceHistory,
      callerPhone: callerInfo?.phoneNumber,
      callerName: callerInfo?.name,
    });

    if (result.actions.length > 0) {
      console.log(`[Voice AI] Turn ${result.turnCount}, intent: ${result.intent}, actions: ${result.actions.map((a) => a.type).join(", ")}`);
    }

    return result.response;
  } catch (error) {
    console.warn("Phone receptionist engine unavailable, using fallback:", error);
    return fallbackProcessMessage(callerMessage, aiEmployeeId, conversationHistory, callerInfo);
  }
}

async function fallbackProcessMessage(
  callerMessage: string,
  aiEmployeeId: string,
  conversationHistory: { role: "user" | "assistant"; content: string }[],
  callerInfo?: { phoneNumber: string; name?: string }
): Promise<string> {
  const employee = await prisma.aIEmployee.findUnique({
    where: { id: aiEmployeeId },
    include: { workspace: { select: { id: true } } },
  });
  if (!employee || !employee.isActive) {
    return "I'm sorry, the AI receptionist is currently unavailable. Please try again later.";
  }

  let knowledgeSourceIds: string[] = [];
  try { knowledgeSourceIds = JSON.parse(employee.knowledge); } catch { /* skip */ }

  let knowledgeChunks: string[] = [];
  if (knowledgeSourceIds.length > 0) {
    try {
      const results = await searchKnowledgeBase(callerMessage, knowledgeSourceIds, 3);
      knowledgeChunks = results.map((r) => r.content);
    } catch (e) { console.error("KB search error in voice flow:", e); }
  }

  const voiceInstructions = `${employee.instructions || "You are a helpful AI receptionist."}

VOICE GUIDELINES:
- You are on a PHONE CALL. Keep responses CONCISE: 1-3 sentences.
- Your name is ${employee.name}.
- Be warm and professional: ${employee.personality || "professional"}.
- Caller's phone: ${callerInfo?.phoneNumber || "unknown"}.${callerInfo?.name ? ` Caller's name: ${callerInfo.name}` : ""}`;

  const messages: { role: "user" | "assistant"; content: string }[] = [
    ...conversationHistory.slice(-6),
    { role: "user", content: callerMessage },
  ];

  return await generateChatResponse(messages, voiceInstructions, knowledgeChunks.length > 0 ? knowledgeChunks : undefined, employee.personality, 0.7);
}

// ── Lead & Appointment Creation ──────────────────────────────────────

export async function createLeadFromCall(
  workspaceId: string, transcript: string, fromNumber: string
): Promise<{ leadId: string; name: string } | null> {
  try {
    const openai = getOpenAIForAudio();
    const extractionPrompt = `Extract caller info from this transcript. Return ONLY JSON: { "name": "full name or null", "email": "email or null", "company": "company name or null", "reason": "reason for calling or null" }\n\nTranscript:\n${transcript.slice(0, 3000)}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Extract caller info from transcripts. Return only valid JSON." },
        { role: "user", content: extractionPrompt },
      ],
      temperature: 0.1, response_format: { type: "json_object" },
    });

    const extracted = JSON.parse(response.choices[0]?.message?.content || "{}");
    if (!extracted.name || extracted.name === "null") return null;

    const lead = await prisma.lead.create({
      data: {
        name: extracted.name,
        email: extracted.email && extracted.email !== "null" ? extracted.email : undefined,
        phone: fromNumber,
        company: extracted.company && extracted.company !== "null" ? extracted.company : undefined,
        source: "phone", status: "new", workspaceId,
        customFields: JSON.stringify({
          callReason: extracted.reason && extracted.reason !== "null" ? extracted.reason : undefined,
          sourceDetail: "AI receptionist inbound call",
        }),
      },
    });

    await prisma.leadActivity.create({
      data: { type: "call", summary: `Lead created from inbound phone call from ${fromNumber}`, details: extracted.reason || undefined, leadId: lead.id },
    });

    return { leadId: lead.id, name: extracted.name };
  } catch (error) {
    console.error("Error creating lead from call:", error);
    return null;
  }
}

export async function createAppointmentFromCall(
  workspaceId: string,
  details: { title: string; startTime: Date; endTime: Date; description?: string; leadId?: string }
): Promise<string | null> {
  try {
    const appointment = await prisma.appointment.create({
      data: {
        title: details.title, startTime: details.startTime, endTime: details.endTime,
        description: details.description || "Booked via AI receptionist phone call",
        status: "scheduled", workspaceId, leadId: details.leadId,
      },
    });
    if (details.leadId) {
      await prisma.leadActivity.create({
        data: { type: "note", summary: `Appointment scheduled: ${details.title} on ${details.startTime.toLocaleDateString()}`, leadId: details.leadId },
      });
    }
    return appointment.id;
  } catch (error) {
    console.error("Error creating appointment from call:", error);
    return null;
  }
}

// ── Call Session Management ─────────────────────────────────────────

export async function createCallSession(data: {
  twilioCallSid: string; fromNumber: string; toNumber: string;
  direction: "inbound" | "outbound"; aiEmployeeId?: string; workspaceId: string;
}): Promise<string> {
  const session = await prisma.callSession.create({
    data: {
      twilioCallSid: data.twilioCallSid, fromNumber: data.fromNumber, toNumber: data.toNumber,
      direction: data.direction, status: "in-progress",
      aiEmployeeId: data.aiEmployeeId, workspaceId: data.workspaceId,
    },
  });
  return session.id;
}

export async function addCallMessage(callSessionId: string, role: "caller" | "ai" | "system", content: string): Promise<void> {
  await prisma.callMessage.create({ data: { callSessionId, role, content } });
}

export async function updateCallSession(
  twilioCallSid: string,
  data: { status?: string; transcription?: string; summary?: string; duration?: number; recordingUrl?: string; leadId?: string; appointmentId?: string }
): Promise<void> {
  await prisma.callSession.update({ where: { twilioCallSid }, data });
}

export async function getCallConversationHistory(twilioCallSid: string): Promise<{ role: "user" | "assistant"; content: string }[]> {
  const session = await prisma.callSession.findUnique({
    where: { twilioCallSid },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!session) return [];
  return session.messages
    .filter((m) => m.role === "caller" || m.role === "ai")
    .map((m) => ({ role: (m.role === "caller" ? "user" : "assistant") as "user" | "assistant", content: m.content }));
}

export async function findAIEmployeeForPhoneNumber(toNumber: string, workspaceId: string): Promise<{ id: string; name: string; emoji: string } | null> {
  const employees = await prisma.aIEmployee.findMany({
    where: { workspaceId, isActive: true },
    select: { id: true, name: true, emoji: true, tools: true },
  });
  for (const emp of employees) {
    try {
      const tools = JSON.parse(emp.tools);
      if (Array.isArray(tools) && tools.includes("voice")) return { id: emp.id, name: emp.name, emoji: emp.emoji };
    } catch { /* skip */ }
  }
  if (employees.length > 0) return { id: employees[0].id, name: employees[0].name, emoji: employees[0].emoji };
  return null;
}

// ── TwiML Helpers ────────────────────────────────────────────────────

export function twilioAudioUrl(callSid: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${baseUrl}/api/twilio/audio?callSid=${encodeURIComponent(callSid)}`;
}

export function twilioVoiceActionUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${baseUrl}/api/webhooks/twilio/voice`;
}

export function validateTwilioRequest(authToken: string, url: string, params: Record<string, string>, signature: string): boolean {
  return Twilio.validateRequest(authToken, signature, url, params);
}

// ── TTS Audio Cache ──────────────────────────────────────────────────

const ttsCache = new Map<string, { audioBase64: string; contentType: string; expiresAt: number }>();

export function cacheTtsAudio(key: string, audio: { audioBase64: string; contentType: string }, ttlMs: number = 5 * 60 * 1000): void {
  ttsCache.set(key, { ...audio, expiresAt: Date.now() + ttlMs });
}

export function getCachedTtsAudio(key: string): { audioBase64: string; contentType: string } | null {
  const cached = ttsCache.get(key);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) { ttsCache.delete(key); return null; }
  return { audioBase64: cached.audioBase64, contentType: cached.contentType };
}

setInterval(() => {
  const now = Date.now();
  for (const [key, val] of ttsCache) { if (now > val.expiresAt) ttsCache.delete(key); }
}, 60_000);
