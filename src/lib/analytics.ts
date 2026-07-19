import { prisma } from "@/lib/prisma";

// ── Types ──────────────────────────────────────────────────────────────

export interface DashboardAnalytics {
  summary: AnalyticsSummary;
  automationStats: AutomationStats;
  leadStats: LeadAnalytics;
  revenueStats: RevenueAnalytics;
  timelineData: TimelineDataPoint[];
  topPerformers: TopPerformer[];
}

export interface AnalyticsSummary {
  totalAutomations: number;
  activeAutomations: number;
  totalAutomationsExecuted: number;
  automationSuccessRate: number;
  totalLeads: number;
  qualifiedLeads: number;
  conversionRate: number;
  totalRevenue: number;
  pendingInvoices: number;
  totalTimeSaved: string;
  tasksAutomated: number;
}

export interface AutomationStats {
  total: number;
  active: number;
  executionsToday: number;
  executionsThisWeek: number;
  executionsThisMonth: number;
  byTrigger: Record<string, number>;
  byStatus: { success: number; failure: number; partial: number };
  avgExecutionTime: number;
}

export interface LeadAnalytics {
  total: number;
  byStatus: Record<string, number>;
  bySource: Record<string, number>;
  newThisWeek: number;
  newThisMonth: number;
  convertedThisMonth: number;
  avgScore: number;
}

export interface RevenueAnalytics {
  total: number;
  invoiced: number;
  paid: number;
  overdue: number;
  pending: number;
  thisMonth: number;
  byStatus: Record<string, number>;
}

export interface TimelineDataPoint {
  date: string;
  leads: number;
  revenue: number;
  automations: number;
}

export interface TopPerformer {
  name: string;
  metric: string;
  value: number;
  trend: "up" | "down" | "stable";
}

// ── Analytics Functions ────────────────────────────────────────────────

/**
 * Get full dashboard analytics for a workspace.
 */
export async function getDashboardAnalytics(
  workspaceId: string,
  dateRange?: { start: Date; end: Date }
): Promise<DashboardAnalytics> {
  const [summary, automationStats, leadStats, revenueStats, timelineData, topPerformers] =
    await Promise.all([
      getAnalyticsSummary(workspaceId, dateRange),
      getAutomationStats(workspaceId, dateRange),
      getLeadAnalytics(workspaceId, dateRange),
      getRevenueAnalytics(workspaceId, dateRange),
      getTimelineData(workspaceId, dateRange),
      getTopPerformers(workspaceId, dateRange),
    ]);

  return { summary, automationStats, leadStats, revenueStats, timelineData, topPerformers };
}

/**
 * Calculate the analytics summary.
 */
async function getAnalyticsSummary(
  workspaceId: string,
  dateRange?: { start: Date; end: Date }
): Promise<AnalyticsSummary> {
  const [automations, leads, invoices, logs] = await Promise.all([
    prisma.automation.findMany({ where: { workspaceId }, select: { isActive: true } }),
    prisma.lead.findMany({ where: { workspaceId }, select: { status: true, score: true } }),
    prisma.invoice.findMany({ where: { workspaceId }, select: { status: true, total: true } }),
    prisma.automationLog.findMany({
      where: { workspaceId },
      select: { status: true, executionTime: true },
    }),
  ]);

  const totalAutomations = automations.length;
  const activeAutomations = automations.filter((a) => a.isActive).length;

  const totalLeads = leads.length;
  const qualifiedLeads = leads.filter((l) => l.status === "qualified" || l.status === "proposal" || l.status === "won").length;
  const conversionRate = totalLeads > 0 ? Math.round((qualifiedLeads / totalLeads) * 100) : 0;

  const totalRevenue = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + Number(i.total), 0);

  const pendingInvoices = invoices.filter((i) => i.status === "draft" || i.status === "sent" || i.status === "overdue").length;

  const totalAutomationsExecuted = logs.length;
  const successfulLogs = logs.filter((l) => l.status === "success").length;
  const automationSuccessRate = totalAutomationsExecuted > 0 ? Math.round((successfulLogs / totalAutomationsExecuted) * 100) : 100;

  // Estimate time saved: each successful automation saves ~5 minutes
  const totalMinutesSaved = successfulLogs * 5;
  const totalTimeSaved = formatTimeSaved(totalMinutesSaved);
  const tasksAutomated = successfulLogs;

  return {
    totalAutomations,
    activeAutomations,
    totalAutomationsExecuted,
    automationSuccessRate,
    totalLeads,
    qualifiedLeads,
    conversionRate,
    totalRevenue,
    pendingInvoices,
    totalTimeSaved,
    tasksAutomated,
  };
}

/**
 * Get automation-specific statistics.
 */
async function getAutomationStats(
  workspaceId: string,
  dateRange?: { start: Date; end: Date }
): Promise<AutomationStats> {
  const [automations, logs] = await Promise.all([
    prisma.automation.findMany({ where: { workspaceId }, select: { isActive: true, trigger: true } }),
    prisma.automationLog.findMany({
      where: {
        workspaceId,
        ...(dateRange ? { createdAt: { gte: dateRange.start, lte: dateRange.end } } : {}),
      },
    }),
  ]);

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  const byTrigger: Record<string, number> = {};
  for (const a of automations) {
    byTrigger[a.trigger] = (byTrigger[a.trigger] || 0) + 1;
  }

  const byStatus = { success: 0, failure: 0, partial: 0 };
  let totalExecutionTime = 0;

  for (const log of logs) {
    if (log.status === "success") byStatus.success++;
    else if (log.status === "failure") byStatus.failure++;
    else byStatus.partial++;
    totalExecutionTime += log.executionTime;
  }

  const executionsToday = logs.filter((l) => l.createdAt >= today).length;
  const executionsThisWeek = logs.filter((l) => l.createdAt >= weekAgo).length;
  const executionsThisMonth = logs.filter((l) => l.createdAt >= monthAgo).length;
  const avgExecutionTime = logs.length > 0 ? Math.round(totalExecutionTime / logs.length) : 0;

  return {
    total: automations.length,
    active: automations.filter((a) => a.isActive).length,
    executionsToday,
    executionsThisWeek,
    executionsThisMonth,
    byTrigger,
    byStatus,
    avgExecutionTime,
  };
}

/**
 * Get lead analytics data.
 */
async function getLeadAnalytics(
  workspaceId: string,
  dateRange?: { start: Date; end: Date }
): Promise<LeadAnalytics> {
  const where = {
    workspaceId,
    ...(dateRange ? { createdAt: { gte: dateRange.start, lte: dateRange.end } } : {}),
  };

  const leads = await prisma.lead.findMany({ where: { workspaceId }, select: { status: true, source: true, score: true, createdAt: true } });

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const byStatus: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  let totalScore = 0;

  for (const lead of leads) {
    byStatus[lead.status] = (byStatus[lead.status] || 0) + 1;
    if (lead.source) bySource[lead.source] = (bySource[lead.source] || 0) + 1;
    totalScore += lead.score || 0;
  }

  const newThisWeek = leads.filter((l) => l.createdAt >= weekAgo).length;
  const newThisMonth = leads.filter((l) => l.createdAt >= monthAgo).length;
  const convertedThisMonth = leads.filter((l) => (l.status === "won" || l.status === "qualified") && l.createdAt >= monthAgo).length;
  const avgScore = leads.length > 0 ? Math.round(totalScore / leads.length) : 0;

  return {
    total: leads.length,
    byStatus,
    bySource,
    newThisWeek,
    newThisMonth,
    convertedThisMonth,
    avgScore,
  };
}

/**
 * Get revenue analytics.
 */
async function getRevenueAnalytics(
  workspaceId: string,
  dateRange?: { start: Date; end: Date }
): Promise<RevenueAnalytics> {
  const where = {
    workspaceId,
    ...(dateRange ? { createdAt: { gte: dateRange.start, lte: dateRange.end } } : {}),
  };

  const invoices = await prisma.invoice.findMany({
    where: { workspaceId },
    select: { status: true, total: true, createdAt: true },
  });

  const byStatus: Record<string, number> = {};
  let total = 0;
  let invoiced = 0;
  let paid = 0;
  let overdue = 0;
  let pending = 0;

  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  let thisMonth = 0;

  for (const inv of invoices) {
    const amt = Number(inv.total);
    total += amt;
    byStatus[inv.status] = (byStatus[inv.status] || 0) + amt;

    switch (inv.status) {
      case "sent": invoiced += amt; pending += amt; break;
      case "paid": paid += amt; break;
      case "overdue": overdue += amt; pending += amt; break;
      case "draft": invoiced += amt; break;
    }

    if (inv.createdAt >= monthAgo) thisMonth += amt;
  }

  return { total, invoiced, paid, overdue, pending, thisMonth, byStatus };
}

/**
 * Get timeline data for charts (daily aggregation).
 */
async function getTimelineData(
  workspaceId: string,
  dateRange?: { start: Date; end: Date }
): Promise<TimelineDataPoint[]> {
  const endDate = dateRange?.end || new Date();
  const startDate = dateRange?.start || new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [leads, invoices, logs] = await Promise.all([
    prisma.lead.findMany({
      where: { workspaceId, createdAt: { gte: startDate, lte: endDate } },
      select: { createdAt: true },
    }),
    prisma.invoice.findMany({
      where: { workspaceId, createdAt: { gte: startDate, lte: endDate }, status: "paid" },
      select: { createdAt: true, total: true },
    }),
    prisma.automationLog.findMany({
      where: { workspaceId, createdAt: { gte: startDate, lte: endDate } },
      select: { createdAt: true },
    }),
  ]);

  // Build daily buckets
  const dataMap = new Map<string, { leads: number; revenue: number; automations: number }>();

  let current = new Date(startDate);
  while (current <= endDate) {
    const key = current.toISOString().slice(0, 10);
    dataMap.set(key, { leads: 0, revenue: 0, automations: 0 });
    current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
  }

  for (const lead of leads) {
    const key = lead.createdAt.toISOString().slice(0, 10);
    const bucket = dataMap.get(key);
    if (bucket) bucket.leads++;
  }

  for (const inv of invoices) {
    const key = inv.createdAt.toISOString().slice(0, 10);
    const bucket = dataMap.get(key);
    if (bucket) bucket.revenue += Number(inv.total);
  }

  for (const log of logs) {
    const key = log.createdAt.toISOString().slice(0, 10);
    const bucket = dataMap.get(key);
    if (bucket) bucket.automations++;
  }

  return Array.from(dataMap.entries()).map(([date, data]) => ({
    date,
    ...data,
    revenue: Math.round(data.revenue * 100) / 100,
  }));
}

/**
 * Get top-performing items for the dashboard.
 */
async function getTopPerformers(
  workspaceId: string,
  dateRange?: { start: Date; end: Date }
): Promise<TopPerformer[]> {
  const performers: TopPerformer[] = [];

  // Top automations by execution count
  const logs = await prisma.automationLog.findMany({
    where: { workspaceId },
    select: { automationName: true, status: true },
  });

  const executionCounts: Record<string, number> = {};
  for (const log of logs) {
    executionCounts[log.automationName] = (executionCounts[log.automationName] || 0) + 1;
  }

  const topAutomations = Object.entries(executionCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3);

  for (const [name, count] of topAutomations) {
    performers.push({ name, metric: "executions", value: count, trend: count > 10 ? "up" : "stable" });
  }

  // Top leads by score
  const topLeads = await prisma.lead.findMany({
    where: { workspaceId },
    orderBy: { score: "desc" },
    take: 3,
    select: { name: true, score: true },
  });

  for (const lead of topLeads) {
    if (lead.score > 0) {
      performers.push({ name: lead.name, metric: "lead score", value: lead.score, trend: "up" });
    }
  }

  return performers;
}

// ── Helpers ────────────────────────────────────────────────────────────

/**
 * Format minutes saved into a human-readable string.
 */
function formatTimeSaved(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours >= 40) {
    const weeks = Math.floor(hours / 40);
    const remainingHours = hours % 40;
    return `${weeks}wk ${remainingHours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}
