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
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  PhoneForwarded,
  Clock3,
  ExternalLink,
  Play,
  MessageSquare,
  ChevronDown,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
          {p.name}: {typeof p.value === "number" ? (p.name === "revenue" ? `${p.value.toLocaleString()}` : p.name === "hours" ? `${p.value} hrs` : p.value.toLocaleString()) : p.value}
        </p>
      ))}
    </div>
  );
}

// ─── Call Logs Mock Data ──────────────────────────────────────────────────────

const callLogs = [
  { id: "call-1", from: "+1 (415) 555-0123", to: "+1 (415) 555-1000", direction: "incoming" as const, duration: "2:34", status: "completed" as const, date: "Jul 21, 2026 - 10:23 AM", transcript: "Caller asked about business hours and service pricing. AI receptionist provided pricing tiers and scheduled a callback.", aiHandled: true },
  { id: "call-2", from: "+1 (628) 555-8765", to: "+1 (415) 555-1000", direction: "incoming" as const, duration: "1:12", status: "completed" as const, date: "Jul 21, 2026 - 9:45 AM", transcript: "Caller wanted to book an appointment for roof inspection. AI scheduled for July 23 at 2pm.", aiHandled: true },
  { id: "call-3", from: "Unknown", to: "+1 (415) 555-1000", direction: "incoming" as const, duration: "0:05", status: "missed" as const, date: "Jul 21, 2026 - 8:02 AM", transcript: "Call outside business hours. After-hours message played. Caller hung up.", aiHandled: true },
  { id: "call-4", from: "+1 (650) 555-3456", to: "+1 (415) 555-1000", direction: "incoming" as const, duration: "4:51", status: "forwarded" as const, date: "Jul 20, 2026 - 3:15 PM", transcript: "Complex legal question about contract terms. AI transferred to human agent Alex Morgan for assistance.", aiHandled: false },
  { id: "call-5", from: "+1 (408) 555-7890", to: "+1 (415) 555-1000", direction: "incoming" as const, duration: "3:02", status: "completed" as const, date: "Jul 20, 2026 - 11:30 AM", transcript: "Caller requested invoice payment link. AI sent SMS with payment portal link.", aiHandled: true },
  { id: "call-6", from: "+1 (415) 555-4321", to: "+1 (415) 555-1000", direction: "incoming" as const, duration: "1:45", status: "completed" as const, date: "Jul 19, 2026 - 4:52 PM", transcript: "New lead inquiry about marketing services. AI captured contact info and created lead in CRM.", aiHandled: true },
  { id: "call-7", from: "+1 (415) 555-1000", to: "+1 (650) 555-3456", direction: "outgoing" as const, duration: "0:58", status: "completed" as const, date: "Jul 19, 2026 - 2:00 PM", transcript: "Automated appointment reminder call. Confirmed appointment for July 20.", aiHandled: true },
  { id: "call-8", from: "+1 (628) 555-1111", to: "+1 (415) 555-1000", direction: "incoming" as const, duration: "0:12", status: "voicemail" as const, date: "Jul 18, 2026 - 7:33 PM", transcript: "Caller left voicemail: 'Hi, this is Mark from Bay Area Contractors. Please call me back about a large project estimate.'", aiHandled: true },
];

const callStats = {
  totalCalls: 47,
  answeredCalls: 38,
  missedCalls: 5,
  voicemails: 4,
  avgDuration: "2:18",
  aiHandled: 32,
  forwarded: 6,
};

function CallLogsSection() {
  const [selectedCall, setSelectedCall] = useState<string | null>(null);

  const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
    completed: { icon: <PhoneIncoming className="h-4 w-4" />, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", label: "Completed" },
    missed: { icon: <PhoneMissed className="h-4 w-4" />, color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", label: "Missed" },
    forwarded: { icon: <PhoneForwarded className="h-4 w-4" />, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", label: "Forwarded" },
    voicemail: { icon: <MessageSquare className="h-4 w-4" />, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", label: "Voicemail" },
  };

  const selectedLog = selectedCall ? callLogs.find((l) => l.id === selectedCall) : null;

  return (
    <div className="space-y-6">
      {/* Call Stats */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total Calls", value: callStats.totalCalls, icon: Phone, color: "text-indigo-600", bg: "bg-indigo-100" },
          { label: "Answered", value: callStats.answeredCalls, icon: PhoneIncoming, color: "text-emerald-600", bg: "bg-emerald-100" },
          { label: "Missed", value: callStats.missedCalls, icon: PhoneMissed, color: "text-red-600", bg: "bg-red-100" },
          { label: "Voicemails", value: callStats.voicemails, icon: MessageSquare, color: "text-blue-600", bg: "bg-blue-100" },
          { label: "AI Handled", value: callStats.aiHandled, icon: Bot, color: "text-violet-600", bg: "bg-violet-100" },
          { label: "Avg Duration", value: callStats.avgDuration, icon: Clock3, color: "text-amber-600", bg: "bg-amber-100" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="mt-0.5 text-xl font-bold text-foreground">{stat.value}</p>
                </div>
                <div className={`rounded-lg ${stat.bg} p-1.5`}>
                  <Icon className={`h-3.5 w-3.5 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Call Logs Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Calls</CardTitle>
              <CardDescription>Last 7 days of call activity</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select defaultValue="all">
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Calls</SelectItem>
                  <SelectItem value="incoming">Incoming</SelectItem>
                  <SelectItem value="outgoing">Outgoing</SelectItem>
                  <SelectItem value="missed">Missed</SelectItem>
                  <SelectItem value="voicemail">Voicemail</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm">
                <Download className="h-3.5 w-3.5" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {callLogs.map((call) => {
              const status = statusConfig[call.status];
              return (
                <div key={call.id} className="group">
                  <button
                    onClick={() => setSelectedCall(selectedCall === call.id ? null : call.id)}
                    className="flex w-full items-center gap-4 px-6 py-3 text-left transition-colors hover:bg-muted/50"
                  >
                    <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", status.color)}>
                      {call.direction === "outgoing" ? <PhoneOutgoing className="h-3.5 w-3.5" /> : status.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground truncate">{call.from}</span>
                        <Badge className={cn("text-[10px] px-1.5 py-0", status.color)}>
                          {status.label}
                        </Badge>
                        {call.aiHandled && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            <Bot className="mr-0.5 h-2.5 w-2.5" />
                            AI
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span>{call.date}</span>
                        <span>·</span>
                        <span>{call.duration}</span>
                        {call.direction === "outgoing" && <span>· Outgoing</span>}
                      </div>
                    </div>
                    <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", selectedCall === call.id && "rotate-180")} />
                  </button>
                  {selectedCall === call.id && (
                    <div className="border-t bg-muted/20 px-6 py-4">
                      <div className="flex items-center gap-2 mb-2">
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                        <h4 className="text-sm font-semibold text-foreground">Call Transcript</h4>
                      </div>
                      <div className="rounded-lg border bg-card p-4">
                        <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                          {call.transcript}
                        </p>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button variant="outline" size="sm">
                          <Play className="mr-1 h-3.5 w-3.5" />
                          Play Recording
                        </Button>
                        <Button variant="outline" size="sm">
                          <ExternalLink className="mr-1 h-3.5 w-3.5" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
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

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="overview">
            <BarChart3 className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="call-logs">
            <Phone className="h-4 w-4" />
            Call Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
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
        </TabsContent>

        <TabsContent value="call-logs">
          <CallLogsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}