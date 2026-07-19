import { prisma } from "@/lib/prisma";
import { generateChatResponse } from "@/lib/openai";
import { sendEmail } from "@/lib/email";

// ── Types ──────────────────────────────────────────────────────────────

export type AutomationTrigger =
  | "new_lead"
  | "email_received"
  | "form_submitted"
  | "scheduled"
  | "webhook";

export type AutomationActionType =
  | "send_email"
  | "generate_ai_response"
  | "update_crm"
  | "create_invoice"
  | "send_sms"
  | "notify_slack";

export interface AutomationAction {
  id: string;
  type: AutomationActionType;
  config: Record<string, unknown>;
}

export interface ExecutionResult {
  automationId: string;
  automationName: string;
  trigger: string;
  status: "success" | "failure" | "partial";
  actionsCount: number;
  actionsSucceeded: number;
  actionsFailed: number;
  errorMessage?: string;
  executionTime: number;
  resultData: Record<string, unknown>;
  workspaceId: string;
}

// ── Core Engine ─────────────────────────────────────────────────────────

export async function executeAutomation(
  automationId: string,
  triggerContext: Record<string, unknown> = {}
): Promise<ExecutionResult> {
  const startTime = Date.now();

  try {
    const automation = await prisma.automation.findUnique({
      where: { id: automationId },
      include: { aiEmployee: true },
    });

    if (!automation) throw new Error(`Automation "${automationId}" not found`);
    if (!automation.isActive) throw new Error(`Automation "${automation.name}" is inactive`);

    let actions: AutomationAction[] = [];
    try { actions = JSON.parse(automation.actions); } catch {
      throw new Error(`Invalid actions JSON for automation "${automation.name}"`);
    }

    if (actions.length === 0) {
      return buildResult(automation, "success", 0, 0, 0, startTime, { note: "No actions to execute" });
    }

    let succeeded = 0;
    let failed = 0;
    const actionResults: Record<string, unknown>[] = [];
    let overallStatus: "success" | "partial" | "failure" = "success";

    for (const action of actions) {
      try {
        const result = await executeAction(action, automation, triggerContext);
        succeeded++;
        actionResults.push({ actionId: action.id, type: action.type, status: "success", result });
      } catch (error) {
        failed++;
        actionResults.push({
          actionId: action.id,
          type: action.type,
          status: "failure",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    if (failed > 0 && succeeded > 0) overallStatus = "partial";
    else if (failed > 0) overallStatus = "failure";

    return buildResult(automation, overallStatus, actions.length, succeeded, failed, startTime, { actionResults, triggerContext });
  } catch (error) {
    const automation = await prisma.automation.findUnique({ where: { id: automationId } }).catch(() => null);
    return {
      automationId,
      automationName: automation?.name || "Unknown",
      trigger: automation?.trigger || "unknown",
      status: "failure",
      actionsCount: 0, actionsSucceeded: 0, actionsFailed: 0,
      errorMessage: error instanceof Error ? error.message : String(error),
      executionTime: Date.now() - startTime,
      resultData: { error: String(error) },
      workspaceId: automation?.workspaceId || "",
    };
  }
}

async function executeAction(
  action: AutomationAction,
  automation: { id: string; name: string; aiEmployeeId?: string | null; aiEmployee?: { instructions?: string; personality?: string; temperature?: number } | null; workspaceId: string },
  context: Record<string, unknown>
): Promise<Record<string, unknown>> {
  switch (action.type) {
    case "send_email": return executeSendEmail(action.config, context, automation.workspaceId);
    case "generate_ai_response": return executeGenerateAiResponse(action.config, context, automation);
    case "update_crm": return executeUpdateCrm(action.config, context);
    case "create_invoice": return executeCreateInvoice(action.config, context, automation.workspaceId);
    case "send_sms": return executeSendSms(action.config, context);
    case "notify_slack": return executeNotifySlack(action.config, context);
    default: throw new Error(`Unknown action type: ${action.type}`);
  }
}

async function executeSendEmail(config: Record<string, unknown>, context: Record<string, unknown>, workspaceId: string): Promise<Record<string, unknown>> {
  const to = resolveTemplate(config.to as string, context);
  const subject = resolveTemplate(config.subject as string, context);
  const body = resolveTemplate(config.body as string, context);
  const template = config.template as string | undefined;
  if (!to) throw new Error("Email recipient is required");
  const result = await sendEmail({ to, subject: subject || "No subject", body, template, workspaceId });
  return { recipient: to, subject, messageId: result.messageId, status: result.status };
}

async function executeGenerateAiResponse(config: Record<string, unknown>, context: Record<string, unknown>, automation: { aiEmployee?: { instructions?: string; personality?: string; temperature?: number } | null }): Promise<Record<string, unknown>> {
  const prompt = resolveTemplate(config.prompt as string || "", context);
  const instructions = (config.instructions as string) || automation.aiEmployee?.instructions || "";
  const personality = (config.personality as string) || automation.aiEmployee?.personality || "professional";
  const temperature = (config.temperature as number) || automation.aiEmployee?.temperature || 0.7;
  if (!prompt) throw new Error("AI prompt is required");
  const response = await generateChatResponse([{ role: "user", content: prompt }], instructions, undefined, personality, temperature);
  return { prompt, response, length: response.length };
}

async function executeUpdateCrm(config: Record<string, unknown>, context: Record<string, unknown>): Promise<Record<string, unknown>> {
  const leadId = resolveTemplate(config.leadId as string, context) || (context.leadId as string);
  const entityType = config.entityType as string || "lead";
  const field = config.field as string;
  const value = resolveTemplate(config.value as string, context);
  if (entityType === "lead" && leadId && field) {
    const updateData: Record<string, unknown> = {};
    updateData[field] = value;
    if (field === "status" && value) {
      const validStatuses = ["new", "contacted", "qualified", "proposal", "won", "lost"];
      if (validStatuses.includes(value as string)) {
        updateData.status = value;
        await prisma.leadActivity.create({ data: { type: "status_change", summary: `Status changed by automation to "${value}"`, leadId } }).catch(() => {});
      }
    }
    await prisma.lead.update({ where: { id: leadId }, data: updateData });
    return { entityType, entityId: leadId, field, newValue: value };
  }
  return { entityType, note: "No update performed" };
}

async function executeCreateInvoice(config: Record<string, unknown>, context: Record<string, unknown>, workspaceId: string): Promise<Record<string, unknown>> {
  const leadId = resolveTemplate(config.leadId as string, context) || (context.leadId as string);
  const items = config.items as Array<{ description: string; quantity: number; unitPrice: number }> || [];
  const taxRate = (config.taxRate as number) || 0;
  const notes = resolveTemplate(config.notes as string || "", context);
  if (items.length === 0) throw new Error("Invoice must have at least one item");
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const taxAmount = subtotal * (taxRate / 100);
  const total = subtotal + taxAmount;
  const count = await prisma.invoice.count();
  const invoiceNumber = `INV-${String(count + 1).padStart(4, "0")}`;
  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber, status: "draft", subtotal, taxRate, taxAmount, total, notes, workspaceId,
      ...(leadId ? { leadId } : {}),
      items: { create: items.map((item) => ({ description: item.description, quantity: item.quantity, unitPrice: item.unitPrice, amount: item.unitPrice * item.quantity })) },
    },
    include: { items: true },
  });
  return { invoiceId: invoice.id, invoiceNumber, subtotal, taxAmount, total, itemCount: items.length };
}

async function executeSendSms(config: Record<string, unknown>, context: Record<string, unknown>): Promise<Record<string, unknown>> {
  const to = resolveTemplate(config.to as string, context);
  const message = resolveTemplate(config.message as string, context);
  if (!to) throw new Error("SMS recipient is required");
  if (!message) throw new Error("SMS message body is required");
  console.log(`[SMS] Would send to ${to}: ${message}`);
  return { recipient: to, message: message.slice(0, 100), status: "logged", note: "SMS sending requires Twilio integration" };
}

async function executeNotifySlack(config: Record<string, unknown>, context: Record<string, unknown>): Promise<Record<string, unknown>> {
  const channel = resolveTemplate(config.channel as string, context) || "#general";
  const message = resolveTemplate(config.message as string, context);
  if (!message) throw new Error("Slack message is required");
  console.log(`[Slack] Would notify ${channel}: ${message}`);
  return { channel, message: message.slice(0, 200), status: "logged", note: "No webhook configured" };
}

export async function evaluateTrigger(
  automation: { trigger: string; triggerConfig: string; isActive: boolean },
  eventType: AutomationTrigger,
  eventData: Record<string, unknown>
): Promise<boolean> {
  if (!automation.isActive) return false;
  if (automation.trigger !== eventType) return false;
  let triggerConfig: Record<string, unknown> = {};
  try { triggerConfig = JSON.parse(automation.triggerConfig); } catch { return true; }
  if (triggerConfig.conditions && typeof triggerConfig.conditions === "object") {
    const conditions = triggerConfig.conditions as Record<string, unknown>;
    for (const [key, expectedValue] of Object.entries(conditions)) {
      if (eventData[key] !== expectedValue) return false;
    }
  }
  return true;
}

export async function fireTrigger(eventType: AutomationTrigger, eventData: Record<string, unknown>): Promise<ExecutionResult[]> {
  const workspaceId = eventData.workspaceId as string;
  if (!workspaceId) { console.error("fireTrigger called without workspaceId"); return []; }
  const automations = await prisma.automation.findMany({
    where: { workspaceId, trigger: eventType, isActive: true },
    include: { aiEmployee: true },
  });
  const results: ExecutionResult[] = [];
  for (const automation of automations) {
    if (!await evaluateTrigger(automation, eventType, eventData)) continue;
    results.push(await executeAutomation(automation.id, eventData));
  }
  return results;
}

async function buildResult(
  automation: { id: string; name: string; trigger: string; workspaceId: string },
  status: "success" | "failure" | "partial",
  totalActions: number, succeeded: number, failed: number,
  startTime: number, data: Record<string, unknown>
): Promise<ExecutionResult> {
  const executionTime = Date.now() - startTime;
  const result: ExecutionResult = {
    automationId: automation.id, automationName: automation.name, trigger: automation.trigger,
    status, actionsCount: totalActions, actionsSucceeded: succeeded, actionsFailed: failed,
    executionTime, resultData: data, workspaceId: automation.workspaceId,
  };
  try {
    await prisma.automationLog.create({
      data: {
        automationId: automation.id, automationName: automation.name, trigger: automation.trigger,
        status, actionsCount: totalActions, actionsSucceeded: succeeded, actionsFailed: failed,
        errorMessage: status === "failure" ? (data.error as string) || undefined : undefined,
        executionTime, resultData: JSON.stringify(data), workspaceId: automation.workspaceId,
      },
    });
  } catch (error) { console.error("Failed to persist automation log:", error); }
  return result;
}

export function resolveTemplate(template: string, context: Record<string, unknown>): string {
  return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, path) => {
    const value = getNestedValue(context, path as string);
    return value !== undefined ? String(value) : match;
  });
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const keys = path.split(".");
  let current: unknown = obj;
  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}
