import { prisma } from "@/lib/prisma";
import { scoreLead, generateEmailReply } from "@/lib/openai";
import { searchKnowledgeBase } from "@/lib/knowledge";

// ── Types ────────────────────────────────────────────────────────────

export type CallIntent =
  | "greeting" | "schedule_appointment" | "ask_question" | "leave_message"
  | "speak_to_human" | "pricing_inquiry" | "service_inquiry"
  | "cancel_appointment" | "follow_up" | "other";

export type PhoneAction =
  | { type: "book_appointment"; appointmentId: string; date: string; time: string; title: string }
  | { type: "create_lead"; leadId: string; score: number; name: string }
  | { type: "search_knowledge"; query: string }
  | { type: "transfer_to_human"; reason: string }
  | { type: "take_message"; message: string };

export interface VoiceMessage {
  role: "caller" | "assistant";
  content: string;
}

export interface CallerContext {
  name?: string;
  phone?: string;
  email?: string;
  company?: string;
  reasonForCalling?: string;
  appointmentPreferences?: {
    date?: string; time?: string; description?: string; duration?: number;
  };
}

export interface PhoneCallInput {
  transcript: string;
  callSid?: string;
  aiEmployeeId: string;
  workspaceId: string;
  conversationHistory?: VoiceMessage[];
  callerPhone?: string;
  callerName?: string;
}

export interface PhoneCallResult {
  response: string;
  actions: PhoneAction[];
  intent: CallIntent;
  shouldEndCall: boolean;
  callerContext: CallerContext;
  turnCount: number;
}

// ── Intent Detection ─────────────────────────────────────────────────

const VALID_INTENTS: CallIntent[] = [
  "greeting", "schedule_appointment", "ask_question", "leave_message",
  "speak_to_human", "pricing_inquiry", "service_inquiry",
  "cancel_appointment", "follow_up", "other",
];

const INTENT_PATTERNS: [CallIntent, RegExp[]][] = [
  ["schedule_appointment", [/\b(appointment|schedule|book|set up|reserve|calendar)\b/i]],
  ["cancel_appointment", [/\b(cancel.*appointment|reschedule|move.*appointment)\b/i]],
  ["ask_question", [/\b(question|what|how|when|where|who|why|can you|could you)\b/i]],
  ["leave_message", [/\b(leave.*message|take a message|voicemail|call.*back)\b/i]],
  ["speak_to_human", [/\b(person|human|manager|representative|real person|someone else|operator)\b/i]],
  ["pricing_inquiry", [/\b(price|pricing|cost|rate|fee|quote|estimate|how much|charge)\b/i]],
  ["service_inquiry", [/\b(service|offer|provide|available|solutions|work|project)\b/i]],
  ["follow_up", [/\b(follow.*up|checking.*on|status|update|heard back|get back)\b/i]],
];

async function determineIntent(transcript: string, isFirstTurn: boolean): Promise<CallIntent> {
  const text = transcript.toLowerCase().trim();

  // First-turn greeting
  if (isFirstTurn && text.length < 20 && /\b(hello|hi|hey|good morning|good afternoon)\b/i.test(text)) {
    return "greeting";
  }

  // Keyword matching
  for (const [intent, patterns] of INTENT_PATTERNS) {
    if (patterns.some((p) => p.test(text))) return intent;
  }

  // AI classification for ambiguous cases
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey && apiKey !== "sk-placeholder") {
    try {
      const { default: OpenAI } = await import("openai");
      const openai = new OpenAI({ apiKey });
      const resp = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Classify caller intent: greeting, schedule_appointment, ask_question, leave_message, speak_to_human, pricing_inquiry, service_inquiry, cancel_appointment, follow_up, other. Reply with only the category name." },
          { role: "user", content: transcript.slice(0, 500) },
        ],
        temperature: 0.1, max_tokens: 20,
      });
      const raw = (resp.choices[0]?.message?.content || "").trim().toLowerCase();
      return VALID_INTENTS.includes(raw as CallIntent) ? (raw as CallIntent) : "other";
    } catch { /* fall through */ }
  }

  return "other";
}

// ── Caller Context Extraction ────────────────────────────────────────

async function extractCallerContext(
  history: VoiceMessage[],
  callerPhone?: string,
  callerName?: string
): Promise<CallerContext> {
  const ctx: CallerContext = { phone: callerPhone, name: callerName };

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "sk-placeholder" || history.length === 0) return ctx;

  const callerText = history.filter((m) => m.role === "caller").map((m) => m.content).join("\n");
  if (callerText.length < 20) return ctx;

  try {
    const { default: OpenAI } = await import("openai");
    const openai = new OpenAI({ apiKey });
    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Extract caller info from conversation. Return JSON with any of: name, phone, email, company, reasonForCalling, appointmentPreferences (date, time, description, duration). Omit unidentified fields. Be conservative." },
        { role: "user", content: callerText.slice(0, 3000) },
      ],
      temperature: 0.2, response_format: { type: "json_object" },
    });
    const extracted = JSON.parse(resp.choices[0]?.message?.content || "{}");
    if (extracted.name && !ctx.name) ctx.name = extracted.name;
    if (extracted.phone && !ctx.phone) ctx.phone = extracted.phone;
    if (extracted.email) ctx.email = extracted.email;
    if (extracted.company) ctx.company = extracted.company;
    if (extracted.reasonForCalling) ctx.reasonForCalling = extracted.reasonForCalling;
    if (extracted.appointmentPreferences) ctx.appointmentPreferences = extracted.appointmentPreferences;
  } catch { /* non-critical */ }

  return ctx;
}

// ── Action Execution ─────────────────────────────────────────────────

async function bookAppointment(
  workspaceId: string, ctx: CallerContext, leadId?: string
): Promise<{ appointmentId: string; date: string; time: string; title: string } | null> {
  const prefs = ctx.appointmentPreferences;
  if (!prefs?.date && !prefs?.time) return null;

  try {
    const now = new Date();
    const dateStr = prefs.date || now.toISOString().split("T")[0];
    const timeStr = prefs.time || "09:00";
    const combined = new Date(`${dateStr}T${timeStr}:00`);
    const startTime = isNaN(combined.getTime())
      ? new Date(now.getTime() + 24 * 60 * 60 * 1000)
      : combined;
    const endTime = new Date(startTime.getTime() + ((prefs.duration || 60) * 60 * 1000));

    const title = ctx.name
      ? `${ctx.name} — ${prefs.description || "Phone booking"}`
      : prefs.description || "Phone call booking";

    const appt = await prisma.appointment.create({
      data: {
        title,
        description: prefs.description || ctx.reasonForCalling || "Booked via phone receptionist",
        startTime, endTime, status: "scheduled", workspaceId,
        leadId: leadId || undefined,
      },
    });

    return {
      appointmentId: appt.id,
      date: startTime.toLocaleDateString(),
      time: startTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      title: appt.title,
    };
  } catch (e) { console.error("bookAppointment error:", e); return null; }
}

async function createLead(
  workspaceId: string, ctx: CallerContext
): Promise<{ leadId: string; score: number; name: string } | null> {
  try {
    const name = ctx.name || "Unknown Caller";

    let aiScore = 0;
    try {
      const result = await scoreLead({
        name, phone: ctx.phone, email: ctx.email, company: ctx.company,
        source: "phone",
        customFields: { callReason: ctx.reasonForCalling, appointmentRequested: !!ctx.appointmentPreferences },
      });
      aiScore = result.score;
    } catch { /* non-blocking */ }

    const lead = await prisma.lead.create({
      data: {
        name, phone: ctx.phone || null, email: ctx.email || null,
        company: ctx.company || null, source: "phone", status: "new",
        score: aiScore, workspaceId,
        customFields: JSON.stringify({
          callReason: ctx.reasonForCalling || null,
          appointmentRequested: ctx.appointmentPreferences ? true : false,
        }),
      },
    });

    await prisma.leadActivity.create({
      data: {
        type: "call",
        summary: `Lead created from phone call. AI Score: ${aiScore}/100`,
        details: ctx.reasonForCalling || "Phone receptionist call",
        leadId: lead.id,
      },
    });

    return { leadId: lead.id, score: aiScore, name: lead.name };
  } catch (e) { console.error("createLead error:", e); return null; }
}

// ── Voice Response Generation ────────────────────────────────────────

function formatPhone(phone?: string): string {
  if (!phone) return "";
  const d = phone.replace(/\D/g, "");
  if (d.length === 10) return `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`;
  if (d.length === 11 && d.startsWith("1")) return `(${d.slice(1,4)}) ${d.slice(4,7)}-${d.slice(7)}`;
  return phone;
}

async function generateVoiceResponse(params: {
  transcript: string; intent: CallIntent; employeeName: string;
  instructions: string; personality: string; knowledgeChunks: string[];
  isFirstTurn: boolean; callerContext: CallerContext;
  appointmentResult: { date: string; time: string } | null;
  leadResult: { name: string } | null;
  shouldEndCall: boolean; businessName: string;
  conversationHistory: VoiceMessage[];
}): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "sk-placeholder") return fallbackResponse(params);

  try {
    const { default: OpenAI } = await import("openai");
    const openai = new OpenAI({ apiKey });
    const business = params.businessName || "our company";
    const name = params.employeeName || "Receptionist";

    let system = `You are ${name}, a ${params.personality} phone receptionist for ${business}. You are on a live phone call.

CRITICAL VOICE RULES:
- Keep responses SHORT: 1-3 sentences, 50 words MAX.
- Speak naturally with contractions: "I'll", "don't", "that's".
- No markdown, no bullet points, no formatting.
- Sound like a real human receptionist — warm, not robotic.
- Use verbal pauses naturally: "Let me check that..."
- Ask ONE question at a time when gathering info.

Your instructions: ${params.instructions}
Caller name: ${params.callerContext.name || "unknown"}
Caller reason: ${params.callerContext.reasonForCalling || "unknown"}
Intent: ${params.intent}
Turn: ${params.conversationHistory.length + 1}`;

    if (params.knowledgeChunks.length > 0) {
      system += `\n\nBusiness info:\n${params.knowledgeChunks.slice(0, 2).join("\n")}`;
    }
    if (params.appointmentResult) {
      system += `\n\nAPPOINTMENT BOOKED: ${params.appointmentResult.date} at ${params.appointmentResult.time}. Confirm to caller.`;
    }
    if (params.leadResult) {
      system += `\n\nLead created: ${params.leadResult.name}.`;
    }
    if (params.isFirstTurn) {
      system += `\n\nFIRST TURN. Greet warmly: "Hello, thanks for calling ${business}. This is ${name}..." then ask how you can help.`;
    }
    if (params.shouldEndCall) {
      system += `\n\nFINAL TURN. End the call naturally with a warm goodbye.`;
    }

    const messages = [
      { role: "system" as const, content: system },
      ...params.conversationHistory.map((m) => ({
        role: (m.role === "caller" ? "user" : "assistant") as "user" | "assistant",
        content: m.content,
      })),
      { role: "user" as const, content: params.transcript },
    ];

    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini", messages, temperature: 0.5, max_tokens: 150,
    });
    return resp.choices[0]?.message?.content || fallbackResponse(params);
  } catch { return fallbackResponse(params); }
}

function fallbackResponse(params: { isFirstTurn: boolean; shouldEndCall: boolean; intent: CallIntent; businessName: string; employeeName: string; appointmentResult: { date: string; time: string } | null }): string {
  if (params.isFirstTurn) {
    return `Hello, thank you for calling ${params.businessName || "us"}. This is ${params.employeeName || "the receptionist"}. How can I help you today?`;
  }
  if (params.shouldEndCall) {
    return "Thank you for calling. Someone from our team will follow up with you. Have a great day!";
  }
  if (params.appointmentResult) {
    return `Great, I've booked your appointment for ${params.appointmentResult.date} at ${params.appointmentResult.time}. Is there anything else I can help with?`;
  }
  switch (params.intent) {
    case "schedule_appointment": return "I'd be happy to help schedule an appointment. What day and time works best for you?";
    case "ask_question": return "That's a great question. Let me look that up for you right now.";
    case "pricing_inquiry": return "I can help with pricing. What specific service are you interested in?";
    case "speak_to_human": return "Of course. Let me have someone get back to you as soon as possible.";
    case "leave_message": return "I'll make sure your message gets to the right person.";
    case "cancel_appointment": return "I understand. Let me help you with that cancellation.";
    default: return "I understand. Is there anything else I can help you with today?";
  }
}

// ── Main Pipeline ────────────────────────────────────────────────────

export async function processPhoneCall(input: PhoneCallInput): Promise<PhoneCallResult> {
  const { transcript, aiEmployeeId, workspaceId, conversationHistory = [], callerPhone, callerName } = input;
  const isFirstTurn = conversationHistory.length === 0;
  const actions: PhoneAction[] = [];
  let shouldEndCall = false;

  // 1. Look up the AI employee
  const employee = await prisma.aIEmployee.findUnique({ where: { id: aiEmployeeId } });
  if (!employee || !employee.isActive) {
    return {
      response: employee ? "This service is currently unavailable. Please try again during business hours." : "I'm sorry, I'm having trouble connecting. Please try again later.",
      actions: [], intent: "other", shouldEndCall: true, callerContext: {}, turnCount: conversationHistory.length + 1,
    };
  }

  // 2. Detect intent
  const intent = await determineIntent(transcript, isFirstTurn);

  // 3. Extract caller context
  const callerContext = await extractCallerContext(conversationHistory, callerPhone, callerName);

  // 4. Search knowledge base
  let knowledgeSourceIds: string[] = [];
  try { knowledgeSourceIds = JSON.parse(employee.knowledge); } catch { /* skip */ }

  let knowledgeChunks: string[] = [];
  if (knowledgeSourceIds.length > 0) {
    try {
      const results = await searchKnowledgeBase(transcript, knowledgeSourceIds, 3);
      knowledgeChunks = results.map((r) => r.content);
      if (results.length > 0) actions.push({ type: "search_knowledge", query: transcript });
    } catch (e) { console.error("KB search error:", e); }
  }

  // 5. Execute actions based on intent
  let leadResult: { leadId: string; score: number; name: string } | null = null;
  let appointmentResult: { appointmentId: string; date: string; time: string; title: string } | null = null;

  // Create lead for substantive calls
  if (!isFirstTurn && ["schedule_appointment","pricing_inquiry","service_inquiry","ask_question","follow_up"].includes(intent)) {
    leadResult = await createLead(workspaceId, callerContext);
    if (leadResult) actions.push({ type: "create_lead", leadId: leadResult.leadId, score: leadResult.score, name: leadResult.name });
  }

  // Book appointment
  if (intent === "schedule_appointment" && callerContext.appointmentPreferences) {
    appointmentResult = await bookAppointment(workspaceId, callerContext, leadResult?.leadId);
    if (appointmentResult) actions.push({
      type: "book_appointment", appointmentId: appointmentResult.appointmentId,
      date: appointmentResult.date, time: appointmentResult.time, title: appointmentResult.title,
    });
  }

  // Transfer / take message
  if (intent === "speak_to_human") {
    shouldEndCall = true;
    actions.push({ type: "transfer_to_human", reason: "Caller requested human representative" });
  }
  if (intent === "leave_message") {
    actions.push({ type: "take_message", message: transcript });
  }

  // 6. Get business name for personalization
  let businessName = "";
  try {
    const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { name: true } });
    if (ws) businessName = ws.name;
  } catch { /* non-critical */ }

  // 7. Generate voice response
  const response = await generateVoiceResponse({
    transcript, intent, employeeName: employee.name,
    instructions: employee.instructions, personality: employee.personality,
    knowledgeChunks, isFirstTurn, callerContext,
    appointmentResult, leadResult, shouldEndCall, businessName, conversationHistory,
  });

  // Log actions for observability
  if (actions.length > 0) {
    console.log(`[Phone AI] Turn ${conversationHistory.length + 1}, intent: ${intent}, actions: ${actions.map((a) => a.type).join(", ")}`);
  }

  return {
    response, actions, intent, shouldEndCall,
    callerContext: { ...callerContext, phone: formatPhone(callerContext.phone || callerPhone) },
    turnCount: conversationHistory.length + 1,
  };
}
