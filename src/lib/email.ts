import { prisma } from "@/lib/prisma";

// ── Types ──────────────────────────────────────────────────────────────

export interface EmailOptions {
  to: string;
  subject: string;
  body: string;
  template?: string;
  workspaceId: string;
  cc?: string[];
  bcc?: string[];
  attachments?: Array<{ filename: string; content: string; contentType?: string }>;
}

export interface EmailResult {
  messageId: string;
  status: "sent" | "queued" | "logged" | "failed";
  to: string;
  subject: string;
  error?: string;
}

export interface EmailTemplate {
  name: string;
  subject: string;
  body: string;
}

// ── Default Templates ──────────────────────────────────────────────────

export const EMAIL_TEMPLATES: Record<string, EmailTemplate> = {
  "lead-follow-up": {
    name: "Lead Follow-Up",
    subject: "Thanks for your interest, {{leadName}}!",
    body: "Hi {{leadName}},\n\nThank you for reaching out to {{companyName}}. We received your inquiry and would love to learn more about how we can help.\n\nHere's what happens next:\n1. One of our team members will review your request\n2. We'll reach out within 24 hours\n3. We'll discuss how we can best serve your needs\n\nIn the meantime, feel free to reply to this email with any questions.\n\nBest regards,\nThe {{companyName}} Team",
  },
  "invoice-reminder": {
    name: "Invoice Reminder",
    subject: "Invoice {{invoiceNumber}} - Payment Reminder",
    body: "Hi {{clientName}},\n\nThis is a friendly reminder that invoice {{invoiceNumber}} for {{amount}} is due on {{dueDate}}.\n\nYou can view and pay your invoice by logging into your account or replying to this email.\n\nIf you've already made the payment, please disregard this notice.\n\nThank you for your business!\n\nBest regards,\nThe {{companyName}} Team",
  },
  "appointment-confirmation": {
    name: "Appointment Confirmation",
    subject: "Appointment Confirmation - {{appointmentTitle}}",
    body: "Hi {{clientName}},\n\nYour appointment has been confirmed!\n\nDetails:\n- Date: {{appointmentDate}}\n- Time: {{appointmentTime}}\n- Duration: {{appointmentDuration}}\n- Location: {{appointmentLocation}}\n\nIf you need to reschedule or cancel, please let us know at least 24 hours in advance.\n\nWe look forward to meeting with you!\n\nBest regards,\nThe {{companyName}} Team",
  },
  "lead-welcome": {
    name: "Lead Welcome",
    subject: "Welcome to {{companyName}}!",
    body: "Hi {{leadName}},\n\nWelcome to {{companyName}}! We're excited to have you on board.\n\nWe'll be in touch shortly to help you get started.\n\nWe're here to help you succeed!\n\nBest regards,\nThe {{companyName}} Team",
  },
  "proposal-sent": {
    name: "Proposal Sent",
    subject: "Your Proposal from {{companyName}}",
    body: "Hi {{clientName}},\n\nWe've prepared a proposal for you!\n\nProposal Summary:\n- Title: {{proposalTitle}}\n- Total Amount: {{proposalAmount}}\n\nIf you have any questions, feel free to reply to this email.\n\nWe look forward to working with you!\n\nBest regards,\nThe {{companyName}} Team",
  },
};

// ── Email Sending ──────────────────────────────────────────────────────

export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    // Check if Knock is configured
    const knockConfigured = process.env.KNOCK_API_KEY && process.env.KNOCK_API_KEY !== "sk_placeholder";

    if (knockConfigured) {
      return await sendViaKnock(options, messageId);
    }

    return await logEmail(options, messageId);
  } catch (error) {
    console.error("Failed to send email:", error);
    return {
      messageId,
      status: "failed",
      to: options.to,
      subject: options.subject,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function sendViaKnock(options: EmailOptions, messageId: string): Promise<EmailResult> {
  // Knock SDK integration placeholder
  // In production with @knocklabs/node: 
  //   const { Knock } = await import("@knocklabs/node");
  //   const knock = new Knock(process.env.KNOCK_API_KEY);
  //   await knock.workflows.trigger("in-app-email", { ... });
  console.log(`[Knock] Would send via Knock: To=${options.to}, Subject=${options.subject}`);
  return logEmail(options, messageId);
}

async function logEmail(options: EmailOptions, messageId: string): Promise<EmailResult> {
  console.log(`[Email Log] To: ${options.to} | Subject: ${options.subject}`);
  console.log(`[Email Log] Body: ${options.body.slice(0, 200)}...`);

  return { messageId, status: "logged", to: options.to, subject: options.subject };
}

export async function sendTemplatedEmail(
  templateName: string,
  variables: Record<string, string>,
  options: Omit<EmailOptions, "subject" | "body">
): Promise<EmailResult> {
  const template = EMAIL_TEMPLATES[templateName];
  if (!template) {
    throw new Error(`Email template "${templateName}" not found`);
  }

  const subject = replaceVariables(template.subject, variables);
  const body = replaceVariables(template.body, variables);

  return sendEmail({ ...options, subject, body, template: templateName });
}

function replaceVariables(template: string, variables: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, name) => {
    return variables[name] !== undefined ? variables[name] : match;
  });
}

export async function sendLeadFollowUp(
  lead: { id?: string; name?: string; email?: string; company?: string },
  companyName: string,
  workspaceId: string
): Promise<EmailResult> {
  return sendTemplatedEmail("lead-follow-up", {
    leadName: lead.name || "there",
    companyName,
  }, { to: lead.email || "", workspaceId });
}

export async function sendInvoiceReminder(
  invoice: { invoiceNumber: string; total: number; dueDate?: Date | null },
  clientName: string,
  companyName: string,
  workspaceId: string
): Promise<EmailResult> {
  return sendTemplatedEmail("invoice-reminder", {
    clientName,
    invoiceNumber: invoice.invoiceNumber,
    amount: "$" + Number(invoice.total).toFixed(2),
    dueDate: invoice.dueDate ? invoice.dueDate.toLocaleDateString() : "N/A",
    companyName,
  }, { to: "", workspaceId });
}
