import OpenAI from "openai";
import { ChatCompletionMessageParam } from "openai/resources/chat/completions";

/**
 * OpenAI client singleton
 */
let _openai: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!_openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === "sk-placeholder") {
      throw new Error(
        "OPENAI_API_KEY is not configured. Set it in your .env.local file."
      );
    }
    _openai = new OpenAI({ apiKey });
  }
  return _openai;
}

/**
 * Reset the singleton (useful for testing or config changes)
 */
export function resetOpenAI(): void {
  _openai = null;
}

/**
 * Generate a chat response with knowledge context and instructions.
 *
 * @param messages - The conversation history (user + assistant messages)
 * @param instructions - System-level instructions for the AI (e.g. employee instructions)
 * @param knowledge - Optional array of knowledge base text chunks to include as context
 * @param personality - Optional personality style (professional, friendly, etc.)
 * @param temperature - Model temperature (overrides default)
 * @returns The AI's response string
 */
export async function generateChatResponse(
  messages: { role: "user" | "assistant"; content: string }[],
  instructions: string,
  knowledge?: string[],
  personality?: string,
  temperature?: number
): Promise<string> {
  const openai = getOpenAI();

  const systemMessages: ChatCompletionMessageParam[] = [];

  // Build system prompt from instructions
  let systemPrompt = instructions || "You are a helpful AI assistant.";

  if (personality) {
    systemPrompt += `\n\nPersonality: ${personality}`;
  }

  systemMessages.push({ role: "system", content: systemPrompt });

  // Inject knowledge context if provided
  if (knowledge && knowledge.length > 0) {
    const knowledgeContext = knowledge
      .map((chunk, i) => `[Knowledge chunk ${i + 1}]:\n${chunk}`)
      .join("\n\n");
    systemMessages.push({
      role: "system",
      content: `Here is relevant knowledge from the company's knowledge base to help answer the user:\n\n${knowledgeContext}\n\nUse this information to provide accurate, helpful responses. If the knowledge doesn't contain relevant information, say so and answer based on your general knowledge.`,
    });
  }

  // Convert messages to OpenAI format
  const chatMessages: ChatCompletionMessageParam[] = [
    ...systemMessages,
    ...messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: chatMessages,
    temperature: temperature ?? 0.7,
    max_tokens: 2048,
  });

  return response.choices[0]?.message?.content || "";
}

/**
 * Generate a vector embedding for a text string.
 *
 * @param text - The text to embed
 * @returns Array of floating-point embedding values
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const openai = getOpenAI();

  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}

/**
 * Score and qualify a lead using AI analysis.
 *
 * @param leadData - Information about the lead
 * @returns Score (0-100) and qualification analysis
 */
export async function scoreLead(
  leadData: {
    name?: string;
    company?: string;
    email?: string;
    phone?: string;
    source?: string;
    industry?: string;
    companySize?: string;
    customFields?: Record<string, unknown>;
    status?: string;
  },
  workspaceContext?: string
): Promise<{
  score: number;
  qualification: string;
  suggestedNextAction: string;
  suggestedStatus: string;
}> {
  const openai = getOpenAI();

  const leadInfo = Object.entries(leadData)
    .filter(([_, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
    .join("\n");

  const prompt = `You are a lead qualification AI for FlowPilot, a business automation platform. 
Analyze the following lead and provide:
1. A score from 0-100 (based on completeness of data, source quality, company signals)
2. A brief qualification summary (1-2 sentences)
3. A suggested next action
4. A suggested status: "new", "contacted", "qualified", "proposal", "won", or "lost"

${workspaceContext ? `Workspace context: ${workspaceContext}\n` : ""}

Lead Information:
${leadInfo}

Respond in JSON format:
{
  "score": <number 0-100>,
  "qualification": "<string>",
  "suggestedNextAction": "<string>",
  "suggestedStatus": "<string>"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a lead qualification AI. Analyze leads and return JSON." },
      { role: "user", content: prompt },
    ],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content || "{}";
  try {
    return JSON.parse(content);
  } catch {
    return {
      score: 0,
      qualification: "Unable to analyze lead at this time.",
      suggestedNextAction: "Manual review recommended.",
      suggestedStatus: "new",
    };
  }
}

/**
 * Generate an AI-powered email reply.
 *
 * @param email - The original email content being replied to
 * @param context - Additional context (customer info, notes, etc.)
 * @param tone - Desired tone (professional, friendly, formal, etc.)
 * @param instructions - Additional instructions for the email generation
 * @returns The generated reply text
 */
export async function generateEmailReply(
  email: { from?: string; subject?: string; body: string },
  context?: string,
  tone?: string,
  instructions?: string
): Promise<string> {
  const openai = getOpenAI();

  const toneInstruction = tone
    ? `Write in a ${tone} tone.`
    : "Write in a professional tone.";

  const contextBlock = context ? `\n\nContext:\n${context}` : "";
  const instructionsBlock = instructions
    ? `\n\nAdditional instructions:\n${instructions}`
    : "";

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are FlowPilot's AI email assistant. You help draft professional email replies for small businesses. ${toneInstruction} Keep replies concise and actionable. Use proper email formatting with a greeting and closing.${contextBlock}${instructionsBlock}`,
      },
      {
        role: "user",
        content: `Draft a reply to this email:\n\nFrom: ${email.from || "Unknown"}\nSubject: ${email.subject || "No subject"}\n\n${email.body}`,
      },
    ],
    temperature: 0.5,
    max_tokens: 1024,
  });

  return response.choices[0]?.message?.content || "";
}

export type { ChatCompletionMessageParam };