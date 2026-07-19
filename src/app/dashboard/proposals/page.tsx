"use client";

import { useState } from "react";
import {
  Plus,
  Search,
  Filter,
  FileText,
  Download,
  Eye,
  MoreHorizontal,
  Calendar,
  DollarSign,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// ─── Mock Data ───────────────────────────────────────────────────────────────

const STATUSES = ["draft", "sent", "accepted", "rejected"] as const;
type ProposalStatus = (typeof STATUSES)[number];

interface Proposal {
  id: string;
  title: string;
  client: string;
  email: string;
  amount: number;
  status: ProposalStatus;
  date: string;
  validUntil: string;
  description: string;
  services: { name: string; price: number }[];
}

const mockProposals: Proposal[] = [
  { id: "P-001", title: "Enterprise Automation Suite", client: "ABC Corp", email: "sarah@abccorp.com", amount: 12500, status: "sent", date: "2026-07-10", validUntil: "2026-08-10", description: "Full enterprise automation package including AI employees, custom workflows, and dedicated support.", services: [{ name: "Enterprise Plan (12 months)", price: 9600 }, { name: "Custom Integration Setup", price: 2000 }, { name: "Dedicated Support", price: 900 }] },
  { id: "P-002", title: "Growth Plan - Q3", client: "BuildIt Construction", email: "mchen@buildit.com", amount: 5997, status: "draft", date: "2026-07-09", validUntil: "2026-08-09", description: "Growth plan subscription for Q3 with custom workflow automation for construction project management.", services: [{ name: "Growth Plan (3 months)", price: 597 }, { name: "Project Management Automation", price: 3000 }, { name: "Data Migration Service", price: 1200 }, { name: "Training & Onboarding", price: 1200 }] },
  { id: "P-003", title: "Real Estate Lead Automation", client: "Premier Homes Realty", email: "emily@premierhomes.com", amount: 8990, status: "sent", date: "2026-07-08", validUntil: "2026-08-08", description: "Comprehensive lead follow-up automation for real estate listings and client management.", services: [{ name: "Scale Plan (6 months)", price: 2994 }, { name: "Lead Qualification Engine", price: 2500 }, { name: "Listing Automation Suite", price: 2500 }, { name: "CRM Integration", price: 996 }] },
  { id: "P-004", title: "Legal Document Automation", client: "Wilson & Associates", email: "jwilson@wilsonlaw.com", amount: 4800, status: "accepted", date: "2026-07-07", validUntil: "2026-08-07", description: "Document automation and client intake system for the law firm.", services: [{ name: "Growth Plan (6 months)", price: 1194 }, { name: "Document Template Engine", price: 2000 }, { name: "Client Intake Portal", price: 1106 }, { name: "Training", price: 500 }] },
  { id: "P-005", title: "Annual Scale Partnership", client: "Thompson Roofing", email: "lisa@thompsonroofing.com", amount: 11988, status: "accepted", date: "2026-07-05", validUntil: "2026-08-05", description: "Annual Scale plan with custom branding and unlimited AI employees.", services: [{ name: "Scale Plan (12 months)", price: 5988 }, { name: "Custom Branding Package", price: 3000 }, { name: "Estimate Automation", price: 2000 }, { name: "Priority Support", price: 1000 }] },
  { id: "P-006", title: "Patient Scheduling System", client: "Greenfield Medical", email: "amanda@greenfieldmed.com", amount: 7200, status: "sent", date: "2026-07-11", validUntil: "2026-08-11", description: "Patient scheduling and appointment management automation system.", services: [{ name: "Growth Plan (12 months)", price: 2388 }, { name: "Patient Scheduling Module", price: 3000 }, { name: "HIPAA Compliance Setup", price: 1000 }, { name: "Staff Training", price: 812 }] },
  { id: "P-007", title: "Marketing Agency Tools", client: "Martinez Marketing", email: "rob@martinezmarketing.com", amount: 3600, status: "rejected", date: "2026-07-06", validUntil: "2026-08-06", description: "Proposal automation and client communication tools for the agency.", services: [{ name: "Growth Plan (3 months)", price: 597 }, { name: "Proposal Template Builder", price: 1500 }, { name: "Client Portal", price: 1003 }, { name: "Integration Setup", price: 500 }] },
  { id: "P-008", title: "Starter Plan - Legal Intake", client: "Kim Law Group", email: "david@kimlaw.com", amount: 2200, status: "draft", date: "2026-07-04", validUntil: "2026-08-04", description: "Starter plan with legal intake form automation.", services: [{ name: "Starter Plan (6 months)", price: 474 }, { name: "Client Intake Form Builder", price: 1000 }, { name: "Document Assembly", price: 726 }] },
];

const statusColors: Record<ProposalStatus, string> = {
  draft: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
  sent: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  accepted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  rejected: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const statusIcons: Record<ProposalStatus, any> = {
  draft: FileText,
  sent: Send,
  accepted: CheckCircle2,
  rejected: XCircle,
};

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

// ─── Create Proposal Dialog ──────────────────────────────────────────────────

function CreateProposalDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [services, setServices] = useState([{ name: "", price: 0 }]);

  const total = services.reduce((sum, s) => sum + s.price, 0);

  const addService = () => setServices([...services, { name: "", price: 0 }]);
  const removeService = (i: number) => setServices(services.filter((_, idx) => idx !== i));
  const updateService = (i: number, field: "name" | "price", value: string | number) => {
    const updated = [...services];
    (updated[i] as any)[field] = value;
    setServices(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Proposal</DialogTitle>
          <DialogDescription>
            Create a new proposal for a client. Add services and pricing.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Proposal Title</label>
            <Input placeholder="e.g. Enterprise Automation Suite" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Client Name</label>
              <Input placeholder="Client name" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Client Email</label>
              <Input placeholder="client@company.com" type="email" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Date</label>
              <Input type="date" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Valid Until</label>
              <Input type="date" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Description</label>
            <textarea
              className="h-20 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="Brief description of the proposal..."
            />
          </div>

          <Separator />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Services</label>
              <Button variant="outline" size="sm" onClick={addService}>
                <Plus className="h-3 w-3" />
                Add Service
              </Button>
            </div>
            <div className="space-y-2">
              {services.map((service, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder="Service name"
                    className="flex-1"
                    value={service.name}
                    onChange={(e) => updateService(i, "name", e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Price"
                    className="w-28"
                    value={service.price}
                    min={0}
                    onChange={(e) => updateService(i, "price", Number(e.target.value))}
                  />
                  {services.length > 1 && (
                    <Button variant="ghost" size="icon-xs" onClick={() => removeService(i)}>
                      <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="flex justify-between text-base font-semibold text-foreground">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>

        <DialogFooter showCloseButton>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onOpenChange(false)}>Create Proposal</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ProposalsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const filteredProposals = mockProposals.filter((p) => {
    const matchesSearch =
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.client.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalValue = filteredProposals.reduce((sum, p) => sum + p.amount, 0);
  const acceptedCount = filteredProposals.filter((p) => p.status === "accepted").length;
  const sentCount = filteredProposals.filter((p) => p.status === "sent").length;

  return (
    <div>
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Proposals</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and send professional proposals to your leads.
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Proposal
        </Button>
      </div>

      {/* Stats Row */}
      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Proposals", value: mockProposals.length, color: "text-foreground" },
          { label: "Sent", value: sentCount, color: "text-blue-600 dark:text-blue-400" },
          { label: "Accepted", value: acceptedCount, color: "text-emerald-600 dark:text-emerald-400" },
          { label: "Total Value", value: formatCurrency(totalValue), color: "text-foreground" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border bg-card p-3">
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className={`mt-1 text-xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search proposals..."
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
          {filteredProposals.length} proposal{filteredProposals.length !== 1 && "s"}
        </span>
      </div>

      {/* Proposals List */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]"></TableHead>
                <TableHead>Proposal</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Valid Until</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProposals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                    No proposals found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredProposals.map((proposal) => {
                  const StatusIcon = statusIcons[proposal.status];
                  return (
                    <TableRow key={proposal.id}>
                      <TableCell>
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-foreground">{proposal.title}</span>
                      </TableCell>
                      <TableCell>
                        <div>
                          <span className="text-foreground">{proposal.client}</span>
                          <p className="text-xs text-muted-foreground">{proposal.email}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-foreground">
                        {formatCurrency(proposal.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[proposal.status]}>
                          <StatusIcon className="mr-1 h-3 w-3" />
                          {proposal.status.charAt(0).toUpperCase() + proposal.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{proposal.date}</TableCell>
                      <TableCell className="text-muted-foreground">{proposal.validUntil}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon-xs">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon-xs">
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon-xs">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Create Proposal Dialog */}
      <CreateProposalDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
    </div>
  );
}