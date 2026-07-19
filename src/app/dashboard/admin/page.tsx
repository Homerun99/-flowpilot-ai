"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageTransition } from "@/components/layout/page-transition";
import {
  Search, Building2, Users, CreditCard, Activity, ArrowUpRight,
  Shield, TrendingUp, DollarSign, Mail, CheckCircle, XCircle,
  AlertTriangle, Download, Clock
} from "lucide-react";

interface Workspace {
  id: string; name: string; owner: string; email: string;
  plan: "starter" | "growth" | "scale" | "enterprise";
  status: "active" | "past_due" | "canceled" | "trial";
  users: number; aiEmployees: number; automations: number;
  storage: string; created: string; mrr: number;
  usage: { leads: number; emails: number; appointments: number; invoices: number };
}

const workspaces: Workspace[] = [
  { id: "ws_001", name: "Acme Realty", owner: "John Smith", email: "john@acmerealty.com", plan: "growth", status: "active", users: 5, aiEmployees: 4, automations: 8, storage: "2.1 GB", created: "2026-05-15", mrr: 199, usage: { leads: 342, emails: 1289, appointments: 56, invoices: 23 } },
  { id: "ws_002", name: "Pinnacle Roofing", owner: "Sarah Johnson", email: "sarah@pinnacleroofing.com", plan: "starter", status: "active", users: 2, aiEmployees: 2, automations: 3, storage: "856 MB", created: "2026-06-01", mrr: 79, usage: { leads: 89, emails: 445, appointments: 12, invoices: 8 } },
  { id: "ws_003", name: "Miller & Associates", owner: "David Miller", email: "david@millerlaw.com", plan: "scale", status: "active", users: 12, aiEmployees: 8, automations: 15, storage: "4.7 GB", created: "2026-04-20", mrr: 499, usage: { leads: 567, emails: 2341, appointments: 89, invoices: 45 } },
  { id: "ws_004", name: "Sunshine Medical", owner: "Dr. Lisa Chen", email: "lisa@sunshinemed.com", plan: "growth", status: "past_due", users: 8, aiEmployees: 6, automations: 10, storage: "3.2 GB", created: "2026-05-01", mrr: 199, usage: { leads: 234, emails: 1567, appointments: 178, invoices: 34 } },
  { id: "ws_005", name: "Creative Spark", owner: "Mike Torres", email: "mike@creativespark.com", plan: "starter", status: "trial", users: 1, aiEmployees: 1, automations: 1, storage: "234 MB", created: "2026-07-01", mrr: 0, usage: { leads: 12, emails: 67, appointments: 3, invoices: 1 } },
  { id: "ws_006", name: "BuildRight Construction", owner: "Tom Wilson", email: "tom@buildright.com", plan: "enterprise", status: "active", users: 25, aiEmployees: 15, automations: 22, storage: "8.9 GB", created: "2026-03-10", mrr: 1200, usage: { leads: 891, emails: 3456, appointments: 234, invoices: 89 } },
  { id: "ws_007", name: "Coastal Properties", owner: "Emily Davis", email: "emily@coastalprop.com", plan: "growth", status: "canceled", users: 0, aiEmployees: 0, automations: 0, storage: "0 B", created: "2026-02-15", mrr: 0, usage: { leads: 0, emails: 0, appointments: 0, invoices: 0 } },
];

const auditLogs = [
  { id: "1", user: "John Smith", action: "Upgraded plan to Growth", workspace: "Acme Realty", time: "2 hours ago", type: "plan_change" },
  { id: "2", user: "Sarah Johnson", action: "Created new AI employee", workspace: "Pinnacle Roofing", time: "4 hours ago", type: "employee" },
  { id: "3", user: "David Miller", action: "Added 5 team seats", workspace: "Miller & Associates", time: "6 hours ago", type: "team" },
  { id: "4", user: "System", action: "Invoice payment failed", workspace: "Sunshine Medical", time: "1 day ago", type: "billing" },
  { id: "5", user: "Tom Wilson", action: "Exported audit log", workspace: "BuildRight Construction", time: "1 day ago", type: "security" },
  { id: "6", user: "Emily Davis", action: "Canceled subscription", workspace: "Coastal Properties", time: "3 days ago", type: "billing" },
  { id: "7", user: "Mike Torres", action: "Started 14-day trial", workspace: "Creative Spark", time: "5 days ago", type: "signup" },
  { id: "8", user: "John Smith", action: "Created automation", workspace: "Acme Realty", time: "6 days ago", type: "automation" },
];

export default function AdminPortalPage() {
  const [search, setSearch] = useState("");
  const [selectedWs, setSelectedWs] = useState<Workspace | null>(null);
  const [wsDetailOpen, setWsDetailOpen] = useState(false);

  const filteredWs = workspaces.filter(w => w.name.toLowerCase().includes(search.toLowerCase()) || w.owner.toLowerCase().includes(search.toLowerCase()));
  const totalMrr = workspaces.filter(w => w.status === "active").reduce((s, w) => s + w.mrr, 0);
  const activeCount = workspaces.filter(w => w.status === "active" || w.status === "trial").length;

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Portal</h1>
            <p className="text-muted-foreground">Manage all client workspaces, subscriptions, and usage.</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1 px-3 py-1.5"><Shield className="h-3.5 w-3.5" /> Admin</Badge>
            <Button variant="outline" size="sm"><Download className="mr-1.5 h-3.5 w-3.5" /> Export</Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardHeader className="pb-2"><CardDescription>Active Workspaces</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{activeCount}</div><p className="text-xs text-muted-foreground">out of {workspaces.length} total</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Monthly Recurring Revenue</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">${totalMrr.toLocaleString()}</div><p className="text-xs text-green-600 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> +12% from last month</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Total Users</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{workspaces.reduce((s, w) => s + w.users, 0)}</div><p className="text-xs text-muted-foreground">across all workspaces</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>AI Employees</CardDescription></CardHeader><CardContent><div className="text-3xl font-bold">{workspaces.reduce((s, w) => s + w.aiEmployees, 0)}</div><p className="text-xs text-muted-foreground">{workspaces.reduce((s, w) => s + w.automations, 0)} automations</p></CardContent></Card>
        </div>

        <Tabs defaultValue="workspaces" className="space-y-4">
          <TabsList>
            <TabsTrigger value="workspaces"><Building2 className="mr-1.5 h-4 w-4" /> Workspaces</TabsTrigger>
            <TabsTrigger value="audit"><Activity className="mr-1.5 h-4 w-4" /> Audit Log</TabsTrigger>
            <TabsTrigger value="billing"><CreditCard className="mr-1.5 h-4 w-4" /> Billing</TabsTrigger>
          </TabsList>

          <TabsContent value="workspaces" className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search workspaces..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <div className="rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Workspace</TableHead><TableHead>Owner</TableHead><TableHead>Plan</TableHead><TableHead>Status</TableHead><TableHead>Users</TableHead><TableHead>AI</TableHead><TableHead>MRR</TableHead><TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWs.map((ws) => (
                    <TableRow key={ws.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedWs(ws); setWsDetailOpen(true); }}>
                      <TableCell className="font-medium">{ws.name}</TableCell>
                      <TableCell className="text-muted-foreground">{ws.owner}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{ws.plan}</Badge></TableCell>
                      <TableCell>
                        <Badge variant={ws.status === "active" ? "default" : ws.status === "past_due" ? "destructive" : "secondary"} className="text-xs">
                          {ws.status === "active" && <><CheckCircle className="mr-1 h-3 w-3" /> Active</>}
                          {ws.status === "past_due" && <><AlertTriangle className="mr-1 h-3 w-3" /> Past Due</>}
                          {ws.status === "canceled" && <><XCircle className="mr-1 h-3 w-3" /> Canceled</>}
                          {ws.status === "trial" && "Trial"}
                        </Badge>
                      </TableCell>
                      <TableCell>{ws.users}</TableCell>
                      <TableCell>{ws.aiEmployees}</TableCell>
                      <TableCell className="font-medium">{ws.mrr > 0 ? `$${ws.mrr}` : "—"}</TableCell>
                      <TableCell><Button variant="ghost" size="icon" className="h-8 w-8"><ArrowUpRight className="h-4 w-4" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="audit" className="space-y-4">
            <div className="rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow><TableHead>User</TableHead><TableHead>Action</TableHead><TableHead>Workspace</TableHead><TableHead>Time</TableHead><TableHead>Type</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium">{log.user}</TableCell>
                      <TableCell>{log.action}</TableCell>
                      <TableCell className="text-muted-foreground">{log.workspace}</TableCell>
                      <TableCell className="text-muted-foreground">{log.time}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs capitalize">{log.type.replace("_", " ")}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="billing" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Card><CardHeader className="pb-2"><CardDescription>Total MRR</CardDescription></CardHeader><CardContent><div className="text-2xl font-bold">${totalMrr.toLocaleString()}</div></CardContent></Card>
              <Card><CardHeader className="pb-2"><CardDescription>Annual Run Rate</CardDescription></CardHeader><CardContent><div className="text-2xl font-bold">${(totalMrr * 12).toLocaleString()}</div></CardContent></Card>
              <Card><CardHeader className="pb-2"><CardDescription>At-Risk Revenue</CardDescription></CardHeader><CardContent><div className="text-2xl font-bold text-destructive">${workspaces.filter(w => w.status === "past_due").reduce((s, w) => s + w.mrr, 0)}</div></CardContent></Card>
            </div>
          </TabsContent>
        </Tabs>

        <Dialog open={wsDetailOpen} onOpenChange={setWsDetailOpen}>
          <DialogContent className="sm:max-w-[650px]">
            {selectedWs && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" /> {selectedWs.name}</DialogTitle>
                  <DialogDescription>Manage workspace: {selectedWs.owner} ({selectedWs.email})</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div><p className="text-sm text-muted-foreground">Plan</p><Badge variant="outline" className="mt-1 capitalize">{selectedWs.plan}</Badge></div>
                    <div><p className="text-sm text-muted-foreground">Status</p><Badge variant={selectedWs.status === "active" ? "default" : "destructive"} className="mt-1">{selectedWs.status}</Badge></div>
                    <div><p className="text-sm text-muted-foreground">Users</p><p className="font-medium">{selectedWs.users} seats</p></div>
                    <div><p className="text-sm text-muted-foreground">AI Employees</p><p className="font-medium">{selectedWs.aiEmployees}</p></div>
                    <div><p className="text-sm text-muted-foreground">MRR</p><p className="font-medium">${selectedWs.mrr}/mo</p></div>
                    <div><p className="text-sm text-muted-foreground">Storage</p><p className="font-medium">{selectedWs.storage}</p></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Usage (30 days)</p>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="rounded-lg bg-muted p-2"><Mail className="h-4 w-4 mx-auto text-muted-foreground" /><p className="text-xs mt-1">{selectedWs.usage.emails}</p><p className="text-[10px] text-muted-foreground">Emails</p></div>
                      <div className="rounded-lg bg-muted p-2"><Users className="h-4 w-4 mx-auto text-muted-foreground" /><p className="text-xs mt-1">{selectedWs.usage.leads}</p><p className="text-[10px] text-muted-foreground">Leads</p></div>
                      <div className="rounded-lg bg-muted p-2"><Clock className="h-4 w-4 mx-auto text-muted-foreground" /><p className="text-xs mt-1">{selectedWs.usage.appointments}</p><p className="text-[10px] text-muted-foreground">Appts</p></div>
                      <div className="rounded-lg bg-muted p-2"><DollarSign className="h-4 w-4 mx-auto text-muted-foreground" /><p className="text-xs mt-1">{selectedWs.usage.invoices}</p><p className="text-[10px] text-muted-foreground">Invoices</p></div>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Subscription Actions</p>
                    <div className="flex flex-wrap gap-2">
                      <Select defaultValue={selectedWs.plan}>
                        <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="starter">Starter ($79/mo)</SelectItem>
                          <SelectItem value="growth">Growth ($199/mo)</SelectItem>
                          <SelectItem value="scale">Scale ($499/mo)</SelectItem>
                          <SelectItem value="enterprise">Enterprise (Custom)</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm">Upgrade / Downgrade</Button>
                      <Button variant="destructive" size="sm">Cancel Subscription</Button>
                    </div>
                  </div>
                </div>
                <DialogFooter><Button onClick={() => setWsDetailOpen(false)}>Close</Button></DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
}