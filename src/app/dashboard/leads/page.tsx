"use client";

import { useState } from "react";
import {
  Search,
  Plus,
  Filter,
  ChevronDown,
  ChevronUp,
  Phone,
  Mail,
  Building2,
  Globe,
  Calendar,
  Star,
  MoreHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// ─── Mock Data ───────────────────────────────────────────────────────────────

const STATUSES = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;
type LeadStatus = (typeof STATUSES)[number];

const SOURCES = ["Website", "Referral", "LinkedIn", "Cold Call", "Email", "Partner", "Other"];

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  source: string;
  status: LeadStatus;
  score: number;
  created: string;
  notes: string;
  activity: { date: string; action: string }[];
}

const mockLeads: Lead[] = [
  { id: "L-001", name: "Sarah Johnson", email: "sarah@abccorp.com", phone: "(555) 123-4567", company: "ABC Corp", source: "Website", status: "new", score: 85, created: "2026-07-10", notes: "Interested in enterprise plan. Follow up with demo.", activity: [{ date: "2026-07-10", action: "Lead created via website form" }] },
  { id: "L-002", name: "Michael Chen", email: "mchen@buildit.com", phone: "(555) 234-5678", company: "BuildIt Construction", source: "Referral", status: "contacted", score: 72, created: "2026-07-09", notes: "Referred by John at TechCo. Called but didn't pick up.", activity: [{ date: "2026-07-09", action: "Initial outreach call attempted" }, { date: "2026-07-09", action: "Lead created via referral" }] },
  { id: "L-003", name: "Emily Rodriguez", email: "emily@premierhomes.com", phone: "(555) 345-6789", company: "Premier Homes Realty", source: "LinkedIn", status: "qualified", score: 91, created: "2026-07-08", notes: "Hot lead. Multiple listings. Interested in AI lead follow-up.", activity: [{ date: "2026-07-08", action: "Qualified during discovery call" }, { date: "2026-07-08", action: "LinkedIn outreach responded" }] },
  { id: "L-004", name: "James Wilson", email: "jwilson@wilsonlaw.com", phone: "(555) 456-7890", company: "Wilson & Associates", source: "Website", status: "proposal", score: 78, created: "2026-07-07", notes: "Sent proposal for Growth plan. Waiting for decision.", activity: [{ date: "2026-07-07", action: "Proposal sent - Growth plan" }, { date: "2026-07-06", action: "Demo completed" }] },
  { id: "L-005", name: "Lisa Thompson", email: "lisa@thompsonroofing.com", phone: "(555) 567-8901", company: "Thompson Roofing", source: "Partner", status: "won", score: 95, created: "2026-07-05", notes: "Signed up for Scale plan. Onboarded successfully.", activity: [{ date: "2026-07-05", action: "Contract signed - Scale plan" }, { date: "2026-07-04", action: "Final proposal presentation" }] },
  { id: "L-006", name: "David Kim", email: "david@kimlaw.com", phone: "(555) 678-9012", company: "Kim Law Group", source: "Cold Call", status: "lost", score: 35, created: "2026-07-04", notes: "Not interested at this time. Budget constraints.", activity: [{ date: "2026-07-04", action: "Lead lost - budget constraints" }, { date: "2026-07-03", action: "Follow-up call" }] },
  { id: "L-007", name: "Amanda Foster", email: "amanda@greenfieldmed.com", phone: "(555) 789-0123", company: "Greenfield Medical", source: "Email", status: "new", score: 60, created: "2026-07-11", notes: "Inbound email inquiry about patient scheduling automation.", activity: [{ date: "2026-07-11", action: "Lead created via email inquiry" }] },
  { id: "L-008", name: "Robert Martinez", email: "rob@martinezmarketing.com", phone: "(555) 890-1234", company: "Martinez Marketing", source: "Website", status: "contacted", score: 68, created: "2026-07-06", notes: "Agency owner. Looking for proposal automation.", activity: [{ date: "2026-07-06", action: "Initial email sent" }, { date: "2026-07-06", action: "Lead created via website form" }] },
];

const statusColors: Record<LeadStatus, string> = {
  new: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  contacted: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  qualified: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  proposal: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  won: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  lost: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

// ─── Add Lead Dialog ─────────────────────────────────────────────────────────

function AddLeadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Lead</DialogTitle>
          <DialogDescription>
            Enter the lead&apos;s details below. They&apos;ll be added to your pipeline.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Full Name</label>
              <Input placeholder="John Smith" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Email</label>
              <Input placeholder="john@company.com" type="email" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Phone</label>
              <Input placeholder="(555) 000-0000" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Company</label>
              <Input placeholder="Company Inc." />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Source</label>
              <Select>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select source" />
                </SelectTrigger>
                <SelectContent>
                  {SOURCES.map((s) => (
                    <SelectItem key={s} value={s.toLowerCase()}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Status</label>
              <Select>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Notes</label>
            <textarea
              className="h-20 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Any additional notes..."
            />
          </div>
        </div>
        <DialogFooter showCloseButton>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onOpenChange(false)}>Add Lead</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Lead Detail Panel ────────────────────────────────────────────────────────

function LeadDetailPanel({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
              {getInitials(lead.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold text-foreground">{lead.name}</h3>
            <p className="text-sm text-muted-foreground">{lead.company}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon-xs" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <Separator className="my-4" />

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Mail className="h-3.5 w-3.5" />
          <span>{lead.email}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Phone className="h-3.5 w-3.5" />
          <span>{lead.phone}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Building2 className="h-3.5 w-3.5" />
          <span>{lead.company}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Globe className="h-3.5 w-3.5" />
          <span>{lead.source}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          <span>Created {lead.created}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Star className="h-3.5 w-3.5" />
          <span>Score: {lead.score}/100</span>
        </div>
      </div>

      <Separator className="my-4" />

      <div>
        <h4 className="mb-2 text-sm font-medium text-foreground">Notes</h4>
        <p className="text-sm text-muted-foreground">{lead.notes}</p>
      </div>

      <Separator className="my-4" />

      <div>
        <h4 className="mb-2 text-sm font-medium text-foreground">Activity</h4>
        <div className="space-y-2">
          {lead.activity.map((a, i) => (
            <div key={i} className="flex items-start gap-2 text-sm">
              <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
              <div className="flex-1">
                <p className="text-foreground">{a.action}</p>
                <p className="text-xs text-muted-foreground">{a.date}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const filteredLeads = mockLeads.filter((lead) => {
    const matchesSearch =
      !search ||
      lead.name.toLowerCase().includes(search.toLowerCase()) ||
      lead.email.toLowerCase().includes(search.toLowerCase()) ||
      lead.company.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div>
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Leads</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track, qualify, and manage your sales leads.
          </p>
        </div>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Lead
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search leads..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="text-sm text-muted-foreground">
          {filteredLeads.length} lead{filteredLeads.length !== 1 && "s"}
        </span>
      </div>

      {/* Table + Detail Panel */}
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        {/* Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Score</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                      No leads found matching your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLeads.map((lead) => (
                    <TableRow
                      key={lead.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedLead(selectedLead?.id === lead.id ? null : lead)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-medium">
                              {getInitials(lead.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-foreground">{lead.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{lead.email}</TableCell>
                      <TableCell className="text-muted-foreground">{lead.company}</TableCell>
                      <TableCell>
                        <span className="text-muted-foreground">{lead.source}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[lead.status]}>
                          {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                            lead.score >= 80
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                              : lead.score >= 60
                                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          }`}
                        >
                          {lead.score}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{lead.created}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Detail Panel */}
        {selectedLead && (
          <LeadDetailPanel lead={selectedLead} onClose={() => setSelectedLead(null)} />
        )}
      </div>

      {/* Add Lead Dialog */}
      <AddLeadDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} />
    </div>
  );
}