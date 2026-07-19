// ── Organization & User ──

export type OrgRole = "admin" | "member";

export interface OrgMemberWithUser {
  id: string;
  role: OrgRole;
  userId: string;
  organizationId: string;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  };
}

// ── Workspace ──

export interface WorkspaceWithCounts {
  id: string;
  name: string;
  organizationId: string;
  createdAt: Date;
  _count: {
    aiEmployees: number;
    automations: number;
    leads: number;
  };
}

// ── AI Employee ──

export interface AIEmployeeCreateInput {
  name: string;
  description?: string;
  emoji?: string;
  instructions?: string;
  personality?: string;
  temperature?: number;
  tools?: string[];
  workspaceId: string;
}

export interface AIEmployeeUpdateInput extends Partial<AIEmployeeCreateInput> {
  isActive?: boolean;
}

// ── Automation ──

export interface AutomationStep {
  id: string;
  type: "send_email" | "update_lead" | "create_invoice" | "send_slack" | "webhook" | "ai_action";
  config: Record<string, unknown>;
}

export interface AutomationCreateInput {
  name: string;
  description?: string;
  trigger: string;
  triggerConfig?: Record<string, unknown>;
  actions: AutomationStep[];
  aiEmployeeId?: string;
  workspaceId: string;
}

// ── Lead ──

export type LeadStatus = "new" | "contacted" | "qualified" | "proposal" | "won" | "lost";

export interface LeadCreateInput {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  source?: string;
  status?: LeadStatus;
  customFields?: Record<string, unknown>;
  workspaceId: string;
  assignedTo?: string;
}

// ── Invoice ──

export interface InvoiceItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceCreateInput {
  items: InvoiceItemInput[];
  taxRate?: number;
  dueDate?: Date;
  notes?: string;
  workspaceId: string;
  leadId?: string;
}

// ── Subscription ──

export type PlanSlug = "starter" | "growth" | "scale" | "enterprise";

export interface PlanWithFeatures {
  id: string;
  name: string;
  slug: PlanSlug;
  description: string | null;
  priceMonthly: number;
  maxAiEmployees: number;
  maxTeamSeats: number;
  maxWorkspaces: number;
  features: string[];
}

// ── API Responses ──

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