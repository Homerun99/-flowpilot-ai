"use client";

import { useState } from "react";
import {
  Building2,
  Users,
  CreditCard,
  Key,
  Plus,
  Copy,
  Trash2,
  Check,
  X,
  Shield,
  UserPlus,
  ExternalLink,
  Eye,
  EyeOff,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// ─── Mock Data ───────────────────────────────────────────────────────────────

const teamMembers = [
  { id: "1", name: "Alex Morgan", email: "alex@flowpilot.ai", role: "Admin", avatar: "" },
  { id: "2", name: "Jamie Chen", email: "jamie@flowpilot.ai", role: "Editor", avatar: "" },
  { id: "3", name: "Taylor Reed", email: "taylor@flowpilot.ai", role: "Viewer", avatar: "" },
  { id: "4", name: "Jordan Kim", email: "jordan@flowpilot.ai", role: "Editor", avatar: "" },
];

const paymentHistory = [
  { id: "pay-1", date: "Jul 1, 2026", plan: "Scale Plan", amount: "$499", status: "Paid" },
  { id: "pay-2", date: "Jun 1, 2026", plan: "Scale Plan", amount: "$499", status: "Paid" },
  { id: "pay-3", date: "May 1, 2026", plan: "Growth Plan", amount: "$199", status: "Paid" },
  { id: "pay-4", date: "Apr 1, 2026", plan: "Growth Plan", amount: "$199", status: "Paid" },
];

const apiKeys = [
  { id: "key-1", name: "Production API Key", key: "fp_live_xxxxxxxxxxxxx...", created: "Jul 5, 2026", lastUsed: "Today", active: true },
  { id: "key-2", name: "Development API Key", key: "fp_test_xxxxxxxxxxxxx...", created: "Jun 20, 2026", lastUsed: "3 days ago", active: true },
  { id: "key-3", name: "Staging API Key", key: "fp_test_xxxxxxxxxxxxx...", created: "May 15, 2026", lastUsed: "Never", active: false },
];

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

// ─── General Tab ────────────────────────────────────────────────────────────

function GeneralTab() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Workspace Name</CardTitle>
          <CardDescription>This is the name of your workspace on FlowPilot.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Input defaultValue="FlowPilot AI Workspace" className="max-w-md" />
            <Button size="sm">Save</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Logo</CardTitle>
          <CardDescription>Upload a logo for your workspace. Recommended size: 256x256px.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/30">
              <Building2 className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <Button variant="outline" size="sm">Upload Logo</Button>
              <p className="text-xs text-muted-foreground">PNG, JPG or SVG. Max 2MB.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Default Currency</CardTitle>
          <CardDescription>Set your default currency for invoices and billing.</CardDescription>
        </CardHeader>
        <CardContent>
          <Select defaultValue="usd">
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="usd">USD - US Dollar</SelectItem>
              <SelectItem value="eur">EUR - Euro</SelectItem>
              <SelectItem value="gbp">GBP - British Pound</SelectItem>
              <SelectItem value="cad">CAD - Canadian Dollar</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timezone</CardTitle>
          <CardDescription>Set your workspace timezone for scheduling and reporting.</CardDescription>
        </CardHeader>
        <CardContent>
          <Select defaultValue="eastern">
            <SelectTrigger className="w-[250px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="eastern">Eastern Time (ET)</SelectItem>
              <SelectItem value="central">Central Time (CT)</SelectItem>
              <SelectItem value="mountain">Mountain Time (MT)</SelectItem>
              <SelectItem value="pacific">Pacific Time (PT)</SelectItem>
              <SelectItem value="utc">UTC</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Team Tab ────────────────────────────────────────────────────────────────

function TeamTab() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Team Members</CardTitle>
              <CardDescription>Manage who has access to your workspace.</CardDescription>
            </div>
            <Button size="sm">
              <UserPlus className="h-3.5 w-3.5" />
              Invite Member
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {teamMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between px-6 py-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                      {getInitials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-foreground">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select defaultValue={member.role.toLowerCase()}>
                    <SelectTrigger className="w-[110px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon-xs">
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Billing Tab ─────────────────────────────────────────────────────────────

const plans = [
  { name: "Starter", price: "$79", period: "month", features: ["2 AI employees", "Basic automation", "1 workspace"] },
  { name: "Growth", price: "$199", period: "month", features: ["10 AI employees", "Full automation builder", "5 team seats"] },
  { name: "Scale", price: "$499", period: "month", features: ["Unlimited AI employees", "All features", "25+ team seats", "Custom branding"] },
];

function BillingTab() {
  const [currentPlan, setCurrentPlan] = useState("Scale");

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <Card>
        <CardHeader>
          <CardTitle>Current Plan</CardTitle>
          <CardDescription>You are currently on the <strong>{currentPlan}</strong> plan.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            {plans.map((plan) => {
              const isCurrent = plan.name === currentPlan;
              return (
                <div
                  key={plan.name}
                  className={`rounded-xl border p-4 transition-all ${
                    isCurrent
                      ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                      : "border-border hover:border-primary/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">{plan.name}</h3>
                    {isCurrent && (
                      <Badge className="bg-primary/10 text-primary text-[10px]">Current</Badge>
                    )}
                  </div>
                  <p className="mt-2 text-2xl font-bold text-foreground">
                    {plan.price}
                    <span className="text-xs font-normal text-muted-foreground">/{plan.period}</span>
                  </p>
                  <ul className="mt-3 space-y-1.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Check className="h-3 w-3 text-emerald-500" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {!isCurrent && (
                    <Button
                      variant={plan.name === "Starter" ? "outline" : "default"}
                      size="sm"
                      className="mt-3 w-full"
                      onClick={() => setCurrentPlan(plan.name)}
                    >
                      {plan.name === "Starter" ? "Downgrade" : "Upgrade"}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
          <CardDescription>View your past invoices and payments.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {paymentHistory.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between px-6 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{payment.plan}</p>
                  <p className="text-xs text-muted-foreground">{payment.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-foreground">{payment.amount}</span>
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                    {payment.status}
                  </Badge>
                  <Button variant="ghost" size="icon-xs">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── API Keys Tab ────────────────────────────────────────────────────────────

function ApiKeysTab() {
  const [showKey, setShowKey] = useState<string | null>(null);
  const [keys, setKeys] = useState(apiKeys);

  const revokeKey = (id: string) => {
    setKeys(keys.map((k) => (k.id === id ? { ...k, active: false } : k)));
  };

  const deleteKey = (id: string) => {
    setKeys(keys.filter((k) => k.id !== id));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>API Keys</CardTitle>
              <CardDescription>
                Manage your API keys for programmatic access to FlowPilot.
              </CardDescription>
            </div>
            <Button size="sm">
              <Plus className="h-3.5 w-3.5" />
              Generate Key
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {keys.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-muted-foreground">
                No API keys yet. Generate one to get started.
              </div>
            ) : (
              keys.map((apiKey) => (
                <div key={apiKey.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{apiKey.name}</span>
                      {apiKey.active ? (
                        <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[10px]">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          Revoked
                        </Badge>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground font-mono">
                        {showKey === apiKey.id ? apiKey.key : apiKey.key.slice(0, 12) + "..."}
                      </code>
                      <button
                        onClick={() => setShowKey(showKey === apiKey.id ? null : apiKey.id)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        {showKey === apiKey.id ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      </button>
                      <button className="text-muted-foreground hover:text-foreground">
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Created {apiKey.created} &middot; Last used {apiKey.lastUsed}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {apiKey.active ? (
                      <Button variant="ghost" size="icon-xs" onClick={() => revokeKey(apiKey.id)}>
                        <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    ) : (
                      <Button variant="ghost" size="icon-xs" onClick={() => deleteKey(apiKey.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Main Settings Page ──────────────────────────────────────────────────────

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account, workspace, and billing settings.
        </p>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="general">
            <Building2 className="h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="team">
            <Users className="h-4 w-4" />
            Team
          </TabsTrigger>
          <TabsTrigger value="billing">
            <CreditCard className="h-4 w-4" />
            Billing
          </TabsTrigger>
          <TabsTrigger value="api">
            <Key className="h-4 w-4" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="phone" onClick={(e) => { e.preventDefault(); window.location.href = "/dashboard/settings/phone"; }}>
            <Phone className="h-4 w-4" />
            Phone
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <GeneralTab />
        </TabsContent>
        <TabsContent value="team">
          <TeamTab />
        </TabsContent>
        <TabsContent value="billing">
          <BillingTab />
        </TabsContent>
        <TabsContent value="api">
          <ApiKeysTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}