// ── API Client ──────────────────────────────────────────────────────────
// Client-side fetch helpers for all FlowPilot API routes.
// Handles auth headers, error handling, and loading states.
// Clerk auth cookies are sent automatically by the browser.

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ── Generic Helpers ──────────────────────────────────────────────────────

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: response.statusText }));
    throw new ApiError(body.error || `Request failed with status ${response.status}`, response.status);
  }
  const json = await response.json();
  if (!json.success) {
    throw new ApiError(json.error || "Unknown error", response.status);
  }
  return json.data as T;
}

function buildUrl(path: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(path, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

// ── AI Employees ─────────────────────────────────────────────────────────

export async function getAIEmployees(workspaceId: string) {
  const res = await fetch(buildUrl("/api/ai-employees", { workspaceId }));
  return handleResponse<Array<{
    id: string; name: string; emoji: string; description: string | null;
    instructions: string; personality: string; temperature: number;
    tools: string; knowledge: string; isActive: boolean; workspaceId: string;
    createdAt: string; updatedAt: string;
  }>>(res);
}

export async function getAIEmployee(id: string) {
  const res = await fetch(buildUrl("/api/ai-employees", { id }));
  return handleResponse<{
    id: string; name: string; emoji: string; description: string | null;
    instructions: string; personality: string; temperature: number;
    tools: string; knowledge: string; isActive: boolean; workspaceId: string;
    createdAt: string; updatedAt: string;
  }>(res);
}

export async function createAIEmployee(data: {
  name: string; description?: string; emoji?: string;
  instructions?: string; personality?: string; temperature?: number;
  tools?: string[]; knowledge?: string[]; workspaceId: string;
}) {
  const res = await fetch("/api/ai-employees", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse<typeof data & { id: string }>(res);
}

export async function updateAIEmployee(data: {
  id: string; name?: string; description?: string; emoji?: string;
  instructions?: string; personality?: string; temperature?: number;
  tools?: string[]; knowledge?: string[]; isActive?: boolean;
}) {
  const res = await fetch("/api/ai-employees", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function deleteAIEmployee(id: string) {
  const res = await fetch(`/api/ai-employees?id=${id}`, { method: "DELETE" });
  return handleResponse<{ id: string }>(res);
}

export async function chatWithAIEmployee(employeeId: string, message: string, conversationHistory?: { role: "user" | "assistant"; content: string }[]) {
  const res = await fetch(`/api/ai-employees/${employeeId}/chat`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, conversationHistory }),
  });
  return handleResponse<{ response: string; employee: { name: string; emoji: string }; sources: { used: boolean; count?: number } }>(res);
}

// ── Automations ──────────────────────────────────────────────────────────

export async function getAutomations(workspaceId: string) {
  const res = await fetch(buildUrl("/api/automations", { workspaceId }));
  return handleResponse<Array<{
    id: string; name: string; description: string | null; trigger: string;
    triggerConfig: string; actions: string; aiEmployeeId: string | null;
    isActive: boolean; workspaceId: string; createdAt: string; updatedAt: string;
  }>>(res);
}

export async function createAutomation(data: {
  name: string; description?: string; trigger: string;
  triggerConfig?: Record<string, unknown>; actions?: Record<string, unknown>[];
  aiEmployeeId?: string; workspaceId: string;
}) {
  const res = await fetch("/api/automations", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function updateAutomation(data: {
  id: string; name?: string; description?: string; trigger?: string;
  triggerConfig?: Record<string, unknown>; actions?: Record<string, unknown>[];
  aiEmployeeId?: string; isActive?: boolean;
}) {
  const res = await fetch("/api/automations", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function deleteAutomation(id: string) {
  const res = await fetch(`/api/automations?id=${id}`, { method: "DELETE" });
  return handleResponse<{ id: string }>(res);
}

// ── Leads ────────────────────────────────────────────────────────────────

export async function getLeads(workspaceId: string, options?: { status?: string; scoreMin?: number; includeActivities?: boolean }) {
  const res = await fetch(buildUrl("/api/leads", { workspaceId, ...options }));
  return handleResponse<Array<{
    id: string; name: string; email: string | null; phone: string | null;
    company: string | null; source: string | null; status: string;
    score: number; customFields: string; workspaceId: string;
    assignedTo: string | null; createdAt: string; updatedAt: string;
  }>>(res);
}

export async function getLead(id: string, includeActivities?: boolean) {
  const res = await fetch(buildUrl("/api/leads", { id, includeActivities }));
  return handleResponse(res);
}

export async function createLead(data: {
  name: string; email?: string; phone?: string; company?: string;
  source?: string; status?: string; customFields?: Record<string, unknown>;
  workspaceId: string; assignedTo?: string; skipScoring?: boolean;
}) {
  const res = await fetch("/api/leads", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function updateLead(data: {
  id: string; name?: string; email?: string; phone?: string; company?: string;
  source?: string; status?: string; score?: number; customFields?: Record<string, unknown>;
  assignedTo?: string; reScore?: boolean;
}) {
  const res = await fetch("/api/leads", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function deleteLead(id: string) {
  const res = await fetch(`/api/leads?id=${id}`, { method: "DELETE" });
  return handleResponse<{ id: string }>(res);
}

export async function scoreLead(leadId: string) {
  const res = await fetch(`/api/leads/${leadId}/score`, { method: "POST" });
  return handleResponse<{ score: number; qualification: string; suggestedNextAction: string; suggestedStatus: string }>(res);
}

// ── Knowledge Base ───────────────────────────────────────────────────────

export async function getKnowledgeBases(workspaceId: string, includeDocs?: boolean) {
  const res = await fetch(buildUrl("/api/knowledge-base", { workspaceId, includeDocs }));
  return handleResponse<Array<{
    id: string; name: string; description: string | null; type: string;
    workspaceId: string; createdAt: string; updatedAt: string;
    _count?: { documents: number };
  }>>(res);
}

export async function createKnowledgeBase(data: { name: string; description?: string; type?: string; workspaceId: string }) {
  const res = await fetch("/api/knowledge-base", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function updateKnowledgeBase(data: { id: string; name?: string; description?: string; type?: string }) {
  const res = await fetch("/api/knowledge-base", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function deleteKnowledgeBase(id: string) {
  const res = await fetch(`/api/knowledge-base?id=${id}`, { method: "DELETE" });
  return handleResponse<{ id: string }>(res);
}

// ── Invoices ─────────────────────────────────────────────────────────────

export async function getInvoices(workspaceId: string, status?: string) {
  const res = await fetch(buildUrl("/api/invoices", { workspaceId, status }));
  return handleResponse<Array<{
    id: string; invoiceNumber: string; status: string;
    subtotal: number; taxRate: number; taxAmount: number; total: number;
    dueDate: string | null; paidAt: string | null; notes: string | null;
    workspaceId: string; leadId: string | null; createdAt: string;
    items?: Array<{ id: string; description: string; quantity: number; unitPrice: number; amount: number }>;
  }>>(res);
}

export async function createInvoice(data: {
  items: Array<{ description: string; quantity: number; unitPrice: number }>;
  taxRate?: number; dueDate?: string; notes?: string;
  workspaceId: string; leadId?: string;
}) {
  const res = await fetch("/api/invoices", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse(res);
}

// ── Proposals ────────────────────────────────────────────────────────────

export async function generateProposal(data: {
  leadId?: string; leadName?: string; leadCompany?: string; leadEmail?: string;
  companyName: string; companyDetails?: string;
  serviceItems: Array<{ name: string; description?: string; quantity?: number; unitPrice?: number }>;
  additionalNotes?: string; tone?: string; workspaceId: string;
}) {
  const res = await fetch("/api/proposals/generate", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  return handleResponse<{ title: string; content: string; totalAmount: number }>(res);
}

// ── Workspaces ───────────────────────────────────────────────────────────

export async function getWorkspaces() {
  const res = await fetch("/api/workspaces");
  return handleResponse<Array<{ id: string; name: string; organizationId: string; createdAt: string }>>(res);
}

export { ApiError };


// ── Analytics ───────────────────────────────────────────────────────────

export async function getAnalytics(workspaceId: string, days?: number) {
  const res = await fetch(buildUrl("/api/analytics", { workspaceId, days }));
  return handleResponse<{
    summary: {
      totalAutomations: number; activeAutomations: number;
      totalAutomationsExecuted: number; automationSuccessRate: number;
      totalLeads: number; qualifiedLeads: number; conversionRate: number;
      totalRevenue: number; pendingInvoices: number;
      totalTimeSaved: string; tasksAutomated: number;
    };
    automationStats: {
      total: number; active: number;
      executionsToday: number; executionsThisWeek: number; executionsThisMonth: number;
      byTrigger: Record<string, number>;
      byStatus: { success: number; failure: number; partial: number };
      avgExecutionTime: number;
    };
    leadStats: {
      total: number; byStatus: Record<string, number>; bySource: Record<string, number>;
      newThisWeek: number; newThisMonth: number; convertedThisMonth: number; avgScore: number;
    };
    revenueStats: {
      total: number; invoiced: number; paid: number; overdue: number; pending: number;
      thisMonth: number; byStatus: Record<string, number>;
    };
    timelineData: Array<{ date: string; leads: number; revenue: number; automations: number }>;
    topPerformers: Array<{ name: string; metric: string; value: number; trend: "up" | "down" | "stable" }>;
  }>(res);
}
