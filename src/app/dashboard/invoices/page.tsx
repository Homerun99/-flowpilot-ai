"use client";

import { useState } from "react";
import {
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  X,
  Trash2,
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

// ─── Mock Data ───────────────────────────────────────────────────────────────

const STATUSES = ["draft", "sent", "paid", "overdue", "cancelled"] as const;
type InvoiceStatus = (typeof STATUSES)[number];

interface Invoice {
  id: string;
  number: string;
  client: string;
  email: string;
  amount: number;
  status: InvoiceStatus;
  dueDate: string;
  sentDate: string;
  paidDate?: string;
  notes: string;
  items: { description: string; qty: number; unitPrice: number }[];
  taxRate: number;
}

const mockInvoices: Invoice[] = [
  { id: "INV-001", number: "INV-2026-001", client: "ABC Corp", email: "billing@abccorp.com", amount: 2500, status: "paid", dueDate: "2026-07-15", sentDate: "2026-07-01", paidDate: "2026-07-10", notes: "Monthly retainer - July", items: [{ description: "AI Employee Setup", qty: 1, unitPrice: 1500 }, { description: "Custom Workflow Development", qty: 1, unitPrice: 1000 }], taxRate: 0 },
  { id: "INV-002", number: "INV-2026-002", client: "BuildIt Construction", email: "ap@buildit.com", amount: 4800, status: "sent", dueDate: "2026-07-30", sentDate: "2026-07-05", notes: "Growth plan - Q3", items: [{ description: "Growth Plan (3 months)", qty: 3, unitPrice: 199 }, { description: "Custom Integration", qty: 1, unitPrice: 3000 }, { description: "Data Migration", qty: 1, unitPrice: 1203 }], taxRate: 0 },
  { id: "INV-003", number: "INV-2026-003", client: "Premier Homes Realty", email: "finance@premierhomes.com", amount: 1499, status: "overdue", dueDate: "2026-06-15", sentDate: "2026-05-30", notes: "Scale plan - June", items: [{ description: "Scale Plan (1 month)", qty: 1, unitPrice: 499 }, { description: "Additional AI Employee", qty: 2, unitPrice: 200 }, { description: "Premium Support", qty: 1, unitPrice: 600 }], taxRate: 0 },
  { id: "INV-004", number: "INV-2026-004", client: "Wilson & Associates", email: "invoices@wilsonlaw.com", amount: 790, status: "draft", dueDate: "2026-08-01", sentDate: "", notes: "Proposal - Starter plan", items: [{ description: "Starter Plan (1 month)", qty: 1, unitPrice: 79 }, { description: "Setup Fee", qty: 1, unitPrice: 500 }, { description: "Document Automation Module", qty: 1, unitPrice: 211 }], taxRate: 0 },
  { id: "INV-005", number: "INV-2026-005", client: "Thompson Roofing", email: "billing@thompsonroofing.com", amount: 5994, status: "paid", dueDate: "2026-08-15", sentDate: "2026-07-01", paidDate: "2026-07-12", notes: "Annual Scale plan", items: [{ description: "Scale Plan (12 months)", qty: 12, unitPrice: 499 }, { description: "Custom Branding Setup", qty: 1, unitPrice: 6 }], taxRate: 0 },
  { id: "INV-006", number: "INV-2026-006", client: "Greenfield Medical", email: "ap@greenfieldmed.com", amount: 3500, status: "sent", dueDate: "2026-07-28", sentDate: "2026-07-08", notes: "Patient scheduling automation setup", items: [{ description: "Enterprise Setup Fee", qty: 1, unitPrice: 2000 }, { description: "Patient Intake Automation", qty: 1, unitPrice: 1000 }, { description: "Training Session", qty: 1, unitPrice: 500 }], taxRate: 0 },
  { id: "INV-007", number: "INV-2026-007", client: "Martinez Marketing", email: "finance@martinezmarketing.com", amount: 1299, status: "cancelled", dueDate: "2026-07-20", sentDate: "2026-07-02", notes: "Cancelled - client chose different solution", items: [{ description: "Growth Plan (1 month)", qty: 1, unitPrice: 199 }, { description: "Proposal Template Setup", qty: 2, unitPrice: 550 }], taxRate: 0 },
  { id: "INV-008", number: "INV-2026-008", client: "Kim Law Group", email: "billing@kimlaw.com", amount: 199, status: "draft", dueDate: "2026-08-10", sentDate: "", notes: "Starter plan - August", items: [{ description: "Starter Plan (1 month)", qty: 1, unitPrice: 79 }, { description: "Document Template Setup", qty: 1, unitPrice: 120 }], taxRate: 0 },
];

const statusColors: Record<InvoiceStatus, string> = {
  draft: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
  sent: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  paid: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  overdue: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  cancelled: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-500",
};

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);
}

// ─── Create Invoice Dialog ────────────────────────────────────────────────────

function CreateInvoiceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [lineItems, setLineItems] = useState([{ description: "", qty: 1, unitPrice: 0 }]);
  const [taxRate, setTaxRate] = useState(0);

  const subtotal = lineItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax;

  const addLineItem = () => setLineItems([...lineItems, { description: "", qty: 1, unitPrice: 0 }]);
  const removeLineItem = (i: number) => setLineItems(lineItems.filter((_, idx) => idx !== i));
  const updateLineItem = (i: number, field: "description" | "qty" | "unitPrice", value: string | number) => {
    const updated = [...lineItems];
    (updated[i] as any)[field] = value;
    setLineItems(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Invoice</DialogTitle>
          <DialogDescription>
            Fill in the invoice details. Line items and tax will be calculated automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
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
              <label className="text-sm font-medium">Due Date</label>
              <Input type="date" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tax Rate (%)</label>
              <Input
                type="number"
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                min={0}
                max={100}
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Line Items</label>
              <Button variant="outline" size="sm" onClick={addLineItem}>
                <Plus className="h-3 w-3" />
                Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {lineItems.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder="Description"
                    className="flex-1"
                    value={item.description}
                    onChange={(e) => updateLineItem(i, "description", e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Qty"
                    className="w-16"
                    value={item.qty}
                    min={1}
                    onChange={(e) => updateLineItem(i, "qty", Number(e.target.value))}
                  />
                  <Input
                    type="number"
                    placeholder="Price"
                    className="w-24"
                    value={item.unitPrice}
                    min={0}
                    onChange={(e) => updateLineItem(i, "unitPrice", Number(e.target.value))}
                  />
                  <span className="w-20 text-right text-sm text-muted-foreground">
                    {formatCurrency(item.qty * item.unitPrice)}
                  </span>
                  {lineItems.length > 1 && (
                    <Button variant="ghost" size="icon-xs" onClick={() => removeLineItem(i)}>
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Totals */}
          <div className="space-y-1 text-right text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {taxRate > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax ({taxRate}%)</span>
                <span>{formatCurrency(tax)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold text-foreground">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Notes</label>
            <textarea
              className="h-20 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="Any notes or payment instructions..."
            />
          </div>
        </div>

        <DialogFooter showCloseButton>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onOpenChange(false)}>Create Invoice</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function InvoicesPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const filteredInvoices = mockInvoices.filter((inv) => {
    const matchesSearch =
      !search ||
      inv.number.toLowerCase().includes(search.toLowerCase()) ||
      inv.client.toLowerCase().includes(search.toLowerCase()) ||
      inv.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalOutstanding = filteredInvoices
    .filter((inv) => inv.status === "sent" || inv.status === "overdue")
    .reduce((sum, inv) => sum + inv.amount, 0);

  return (
    <div>
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Invoices</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, send, and track invoices and payments.
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Invoice
        </Button>
      </div>

      {/* Stats Row */}
      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Invoices", value: mockInvoices.length, color: "text-foreground" },
          { label: "Paid", value: mockInvoices.filter((i) => i.status === "paid").length, color: "text-emerald-600 dark:text-emerald-400" },
          { label: "Outstanding", value: `$${totalOutstanding.toLocaleString()}`, color: "text-amber-600 dark:text-amber-400" },
          { label: "Overdue", value: mockInvoices.filter((i) => i.status === "overdue").length, color: "text-red-600 dark:text-red-400" },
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
            placeholder="Search invoices..."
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
          {filteredInvoices.length} invoice{filteredInvoices.length !== 1 && "s"}
        </span>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                    No invoices found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredInvoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>
                      <span className="font-medium text-foreground">{inv.number}</span>
                    </TableCell>
                    <TableCell>
                      <div>
                        <span className="text-foreground">{inv.client}</span>
                        <p className="text-xs text-muted-foreground">{inv.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-foreground">
                      {formatCurrency(inv.amount)}
                    </TableCell>
                    <TableCell>
                      <Badge className={statusColors[inv.status]}>
                        {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{inv.dueDate}</TableCell>
                    <TableCell>
                      {inv.status === "paid" ? (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400">
                          Paid {inv.paidDate}
                        </span>
                      ) : inv.status === "sent" ? (
                        <span className="text-xs text-blue-600 dark:text-blue-400">Awaiting payment</span>
                      ) : inv.status === "overdue" ? (
                        <span className="text-xs text-red-600 dark:text-red-400">Overdue</span>
                      ) : inv.status === "draft" ? (
                        <span className="text-xs text-muted-foreground">Not sent</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Cancelled</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon-xs">
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon-xs">
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Create Invoice Dialog */}
      <CreateInvoiceDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
    </div>
  );
}