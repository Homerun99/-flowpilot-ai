import { generateEmailReply } from "@/lib/openai";
import OpenAI from "openai";

/**
 * Email categories for automated triage
 */
export type EmailCategory =
  | "urgent"
  | "follow_up"
  | "spam"
  | "inquiry"
  | "support"
  | "sales_lead"
  | "invoice_related"
  | "internal"
  | "newsletter"
  | "other";

/**
 * Smart mode decision for how to handle an email
 */
export type EmailActionMode = "send" | "draft" | "flag" | "ignore";

/**
 * Result of email analysis
 */
export interface EmailAnalysis {
  category: EmailCategory;
  confidence: number;
  summary: string;
  suggestedMode: EmailActionMode;
  priority: "high" | "medium" | "low";
  suggestedReply?: string;
  suggestedTags?: string[];
}

/**
 * Input email structure for analysis
 */
export interface EmailInput {
  from: string;
  to?: string;
  subject: string;
  body: string;
  receivedAt?: string;
  attachments?: { name: string; type: string; size?: number }[];
}

/**
 * Context about the business/workspace for personalization
 */
export interface EmailContext {
  companyName?: string;
  industry?: string;
  senderName?: string;
  knownCustomer?: boolean;
  hasExistingRelationship?: boolean;
  customInstructions?: string;
}

/**
 * Categorize an email and determine the best action mode.
 *
 * @param email - The email to analyze
 * @param context - Optional business context
 * @returns Analysis result with category, suggested action, and optional draft reply
 */
export async function analyzeEmail(
  email: EmailInput,
  context?: EmailContext
): Promise<EmailAnalysis> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "sk-placeholder") {
    return fallbackAnalysis(email, context);
  }

  const openai = new OpenAI({ apiKey });

  const contextInfo = context
    ? `
Company Context:
- Company: ${context.companyName || "Unknown"}
- Industry: ${context.industry || "Unknown"}
- Sender: ${context.senderName || "Unknown"}
- Known Customer: ${context.knownCustomer ? "Yes" : "No"}
- Existing Relationship: ${context.hasExistingRelationship ? "Yes" : "No"}
${context.customInstructions ? `- Custom Instructions: ${context.customInstructions}` : ""}`
    : "";

  const emailContent = `
From: ${email.from}
To: ${email.to || "Unknown"}
Subject: ${email.subject}
Received: ${email.receivedAt || "Unknown"}
${email.attachments?.length ? `Attachments: ${email.attachments.map((a) => a.name).join(", ")}` : ""}

Body:
${email.body.slice(0, 3000)}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are FlowPilot's email AI assistant. Analyze incoming emails for small businesses and categorize them. 

Categories: "urgent", "follow_up", "spam", "inquiry", "support", "sales_lead", "invoice_related", "internal", "newsletter", "other"

Actions: "send" (safe to auto-reply), "draft" (generate draft for review), "flag" (requires human attention), "ignore" (no action needed)

Priority: "high", "medium", "low"

Respond in JSON format:
{
  "category": "<category>",
  "confidence": <0-100>,
  "summary": "<one-line summary>",
  "suggestedMode": "<action>",
  "priority": "<priority>",
  "suggestedTags": ["<tag1>", "<tag2>"],
  "reasoning": "<brief reasoning>"
}${contextInfo}`,
      },
      {
        role: "user",
        content: `Analyze this incoming email:\n\n${emailContent}`,
      },
    ],
    temperature: 0.2,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content || "{}";
  let analysis: Record<string, unknown>;

  try {
    analysis = JSON.parse(content);
  } catch {
    return fallbackAnalysis(email, context);
  }

  const category = (analysis.category as EmailCategory) || "other";
  const confidence = (analysis.confidence as number) || 50;
  const suggestedMode = (analysis.suggestedMode as EmailActionMode) || "flag";

  // Generate a draft reply if mode is "send" or "draft"
  let suggestedReply: string | undefined;
  if (
    (suggestedMode === "send" || suggestedMode === "draft") &&
    category !== "spam" &&
    category !== "newsletter"
  ) {
    try {
      suggestedReply = await generateEmailReply(
        {
          from: email.from,
          subject: email.subject,
          body: email.body,
        },
        context ? JSON.stringify(context) : undefined,
        "professional"
      );
    } catch {
      // Reply generation failed silently
    }
  }

  return {
    category,
    confidence,
    summary: (analysis.summary as string) || email.subject,
    suggestedMode,
    priority: (analysis.priority as "high" | "medium" | "low") || "medium",
    suggestedReply,
    suggestedTags: analysis.suggestedTags as string[] | undefined,
  };
}

/**
 * Generate a draft reply for an email, considering business context.
 *
 * @param email - The original email
 * @param context - Business context for personalization
 * @param tone - Desired tone
 * @returns Draft reply text
 */
export async function generateDraftReply(
  email: EmailInput,
  context?: EmailContext,
  tone?: string
): Promise<string> {
  return generateEmailReply(
    {
      from: email.from,
      subject: email.subject,
      body: email.body,
    },
    context ? JSON.stringify(context) : undefined,
    tone || "professional",
    context?.customInstructions
  );
}

/**
 * Decide whether to auto-send or hold for review based on email analysis.
 *
 * @param analysis - The email analysis result
 * @param autoSendThreshold - Confidence threshold for auto-send (0-100, default: 85)
 * @returns Decision object
 */
export function decideSendMode(
  analysis: EmailAnalysis,
  autoSendThreshold: number = 85
): {
  shouldAutoSend: boolean;
  reason: string;
} {
  // Never auto-send spam, newsletters, or flagged emails
  if (
    analysis.category === "spam" ||
    analysis.category === "newsletter" ||
    analysis.suggestedMode === "ignore"
  ) {
    return {
      shouldAutoSend: false,
      reason: `Email categorized as "${analysis.category}" — no action needed.`,
    };
  }

  // Always flag urgent and high-priority for human review
  if (analysis.suggestedMode === "flag" || analysis.priority === "high") {
    return {
      shouldAutoSend: false,
      reason: `Email requires human attention (priority: ${analysis.priority}).`,
    };
  }

  // Auto-send only if confidence is high enough and mode is "send"
  if (
    analysis.suggestedMode === "send" &&
    analysis.confidence >= autoSendThreshold
  ) {
    return {
      shouldAutoSend: true,
      reason: `High confidence (${analysis.confidence}%) — auto-replying with generated draft.`,
    };
  }

  // Default: draft for review
  return {
    shouldAutoSend: false,
    reason: `Confidence ${analysis.confidence}% is below auto-send threshold (${autoSendThreshold}%) — draft generated for review.`,
  };
}

/**
 * Fallback email analysis when OpenAI is not configured.
 * Uses simple rule-based heuristics.
 */
function fallbackAnalysis(
  email: EmailInput,
  context?: EmailContext
): EmailAnalysis {
  const subjectLower = email.subject.toLowerCase();
  const bodyLower = email.body.toLowerCase();
  const fromLower = email.from.toLowerCase();

  // Spam detection
  const spamKeywords = [
    "unsubscribe",
    "click here",
    "limited time",
    "act now",
    "free",
    "congratulations",
    "winner",
  ];
  const spamScore = spamKeywords.filter((kw) =>
    bodyLower.includes(kw)
  ).length;

  if (spamScore >= 3 || fromLower.includes("marketing") || fromLower.includes("newsletter")) {
    return {
      category: "spam",
      confidence: 70,
      summary: "Possible spam detected",
      suggestedMode: "ignore",
      priority: "low",
      suggestedTags: ["spam"],
    };
  }

  // Urgent detection
  const urgentKeywords = ["urgent", "asap", "immediately", "emergency", "deadline"];
  const urgentScore = urgentKeywords.filter(
    (kw) => subjectLower.includes(kw) || bodyLower.includes(kw)
  ).length;

  if (urgentScore >= 2) {
    return {
      category: "urgent",
      confidence: 60,
      summary: "Potentially urgent email",
      suggestedMode: "flag",
      priority: "high",
      suggestedTags: ["urgent"],
    };
  }

  // Sales lead detection
  if (
    bodyLower.includes("quote") ||
    bodyLower.includes("pricing") ||
    bodyLower.includes("interested in") ||
    bodyLower.includes("services") ||
    (context?.industry && bodyLower.includes(context.industry.toLowerCase()))
  ) {
    return {
      category: "sales_lead",
      confidence: 50,
      summary: "Potential sales inquiry",
      suggestedMode: "draft",
      priority: "medium",
      suggestedTags: ["lead"],
    };
  }

  // Invoice related
  if (
    subjectLower.includes("invoice") ||
    subjectLower.includes("payment") ||
    subjectLower.includes("billing") ||
    bodyLower.includes("invoice") ||
    bodyLower.includes("paid") ||
    bodyLower.includes("receipt")
  ) {
    return {
      category: "invoice_related",
      confidence: 65,
      summary: "Invoice or payment related",
      suggestedMode: "draft",
      priority: "medium",
      suggestedTags: ["invoice"],
    };
  }

  // Support
  if (
    subjectLower.includes("help") ||
    subjectLower.includes("support") ||
    subjectLower.includes("issue") ||
    subjectLower.includes("problem") ||
    subjectLower.includes("question") ||
    bodyLower.includes("not working") ||
    bodyLower.includes("error") ||
    bodyLower.includes("bug")
  ) {
    return {
      category: "support",
      confidence: 55,
      summary: "Support request",
      suggestedMode: "draft",
      priority: "medium",
      suggestedTags: ["support"],
    };
  }

  // Follow-up
  if (
    subjectLower.includes("follow") ||
    subjectLower.includes("checking") ||
    subjectLower.includes("following up") ||
    bodyLower.includes("just checking") ||
    bodyLower.includes("haven't heard")
  ) {
    return {
      category: "follow_up",
      confidence: 55,
      summary: "Follow-up email",
      suggestedMode: "draft",
      priority: "medium",
      suggestedTags: ["follow-up"],
    };
  }

  // Inquiry
  if (
    subjectLower.includes("question") ||
    subjectLower.includes("inquiry") ||
    subjectLower.includes("information") ||
    bodyLower.includes("could you") ||
    bodyLower.includes("I'd like") ||
    bodyLower.includes("I would like")
  ) {
    return {
      category: "inquiry",
      confidence: 50,
      summary: "General inquiry",
      suggestedMode: "draft",
      priority: "low",
      suggestedTags: ["inquiry"],
    };
  }

  return {
    category: "other",
    confidence: 40,
    summary: email.subject,
    suggestedMode: "flag",
    priority: "low",
    suggestedTags: [],
  };
}