"use client";

import { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Clock,
  Bot,
  DollarSign,
  Target,
  Download,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  Cell,
} from "recharts";
import { getAnalytics, getWorkspaces } from "@/lib/api-client";

type TimeRange = "7d" | "30d" | "90d";

interface AnalyticsData {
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
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-card p-3 shadow-sm">
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-sm font-semibold text-foreground" style={{ color: p.color }}>
          {p.name}: {typeof p.value === "number" ? (p.name === "revenue" ? `$${p.value.toLocaleString()}` : p.name === "hours" ? `${p.value} hrs` : p.value.toLocaleString()) : p.value}
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>("30d");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load workspace
  useEffect(() => {
    getWorkspaces()
      .then((workspaces) => {
        if (workspaces.length > 0) setWorkspaceId(workspaces[0].id);
      })
      .catch(() => {});
  }, []);

  // Load analytics data
  useEffect(() => {
    if (!workspaceId) return;
    setLoading(true);
    const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90;
    getAnalytics(workspaceId, days)
      .then((data) => {
        setAnalytics(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [workspaceId, timeRange]);

  // Build chart data from timeline
  const chartData = analytics?.timelineData?.map((d) => ({
    name: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    hours: d.automations,
    tasks: d.leads + d.automations,
    revenue: d.revenue,
    leads: d.leads,
    automations: d.automations,
  })) || [];

  const funnelData = analytics?.leadStats?.byStatus
    ? Object.entries(analytics.leadStats.byStatus).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        fill: name === "won" ? "#34d399" : name === "lost" ? "#f87171" : name === "qualified" ? "#a5b4fc" : name === "proposal" ? "#c7d2fe" : name === "contacted" ? "#818cf8" : "#6366f1",
      }))
    : [];

  const statCards = analytics ? [
    { label: "Time Saved", value: analytics.summary.totalTimeSaved, change: `${analytics.automationStats.executionsThisMonth} runs this month`, up: true, icon: Clock, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Tasks Automated", value: analytics.summary.tasksAutomated.toLocaleString(), change: `${analytics.automationStats.executionsToday} today`, up: true, icon: Bot, color: "text-indigo-600", bg: "bg-indigo-100" },
    { label: "Revenue Generated", value: `$${analytics.summary.totalRevenue.toLocaleString()}`, change: `$${analytics.revenueStats.thisMonth.toLocaleString()} this month`, up: true, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-100" },
    { label: "Lead Conv. Rate", value: `${analytics.summary.conversionRate}%`, change: `${analytics.leadStats.convertedThisMonth} converted this month`, up: analytics.leadStats.convertedThisMonth > 0, icon: Target, color: "text-amber-600", bg: "bg-amber-100" },
  ] : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-muted-foreground">Loading analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-red-500">Failed to load analytics: {error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Performance metrics and insights for your workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
            <SelectTrigger className="w-[120px]">
              <Calendar className="mr-1 h-3.5 w-3.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      {!analytics ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">No analytics data available yet. Create automations and leads to see metrics.</p>
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.label}>
                  <CardContent className="flex items-start justify-between p-6">
                    <div>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                      <p className="mt-1 text-2xl font-bold text-foreground">{stat.value}</p>
                      <div className="mt-1 flex items-center gap-1">
                        {stat.up ? <TrendingUp className="h-3 w-3 text-emerald-500" /> : <TrendingDown className="h-3 w-3 text-red-500" />}
                        <span className={`text-xs font-medium ${stat.up ? "text-emerald-600" : "text-red-600"}`}>{stat.change}</span>
                      </div>
                    </div>
                    <div className={`rounded-lg ${stat.bg} p-2`}>
                      <Icon className={`h-4 w-4 ${stat.color}`} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Automations Executed</CardTitle>
                <CardDescription>Automation runs per period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
                      <YAxis tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="automations" radius={[4, 4, 0, 0]} fill="#6366f1" name="automations" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Leads Over Time</CardTitle>
                <CardDescription>New leads per period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
                      <YAxis tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
                      <Tooltip content={<ChartTooltip />} />
                      <Line type="monotone" dataKey="leads" stroke="#14b8a6" strokeWidth={2} dot={{ fill: "#14b8a6", r: 4 }} activeDot={{ r: 6, fill: "#14b8a6" }} name="leads" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Revenue Generated</CardTitle>
                <CardDescription>Revenue per period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
                      <YAxis tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
                      <Tooltip content={<ChartTooltip />} />
                      <defs>
                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} fill="url(#revenueGradient)" name="revenue" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Lead Status Breakdown</CardTitle>
                <CardDescription>Current lead distribution</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  {funnelData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={funnelData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} stroke="var(--color-muted-foreground)" width={90} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32} name="leads">
                          {funnelData.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No leads yet</div>
                  )}
                </div>
                {funnelData.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {funnelData.map((item: any) => (
                      <div key={item.name} className="flex items-center gap-1.5 text-xs">
                        <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.fill }} />
                        <span className="text-muted-foreground">{item.name}</span>
                        <span className="font-medium text-foreground">{item.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}