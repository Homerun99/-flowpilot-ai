"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Zap, Plus, Play, Settings } from "lucide-react";

interface Automation {
  id: string;
  name: string;
  description: string;
  trigger: string;
  actions: string[];
  active: boolean;
  runCount: number;
  lastRun: string | null;
}

const mockAutomations: Automation[] = [
  {
    id: "1",
    name: "New Lead Follow-Up",
    description: "Send welcome email when a new lead is captured",
    trigger: "New Lead",
    actions: ["Send Email", "Update CRM"],
    active: true,
    runCount: 142,
    lastRun: "2 hours ago",
  },
  {
    id: "2",
    name: "Invoice Reminder",
    description: "Send payment reminders for overdue invoices",
    trigger: "Scheduled",
    actions: ["Send Email"],
    active: true,
    runCount: 89,
    lastRun: "1 day ago",
  },
  {
    id: "3",
    name: "Meeting Prep",
    description: "Prepare meeting notes and send agenda",
    trigger: "Calendar Booking",
    actions: ["Generate AI Response", "Send Email"],
    active: false,
    runCount: 34,
    lastRun: "3 days ago",
  },
];

export default function AutomationsPage() {
  const [automations] = useState<Automation[]>(mockAutomations);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Automations</h1>
          <p className="text-muted-foreground">
            Build and manage your automated workflows
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Automation
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {automations.map((automation) => (
          <Card key={automation.id} className="relative">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Zap className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{automation.name}</CardTitle>
                    <CardDescription>{automation.description}</CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Play className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Settings className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">
                  Trigger: {automation.trigger}
                </Badge>
                {automation.actions.map((action) => (
                  <Badge key={action} variant="outline" className="text-xs">
                    {action}
                  </Badge>
                ))}
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3">
              <div className="flex items-center gap-2">
                <Switch checked={automation.active} />
                <span className="text-sm text-muted-foreground">
                  {automation.active ? "Enabled" : "Disabled"}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                {automation.runCount} runs
                {automation.lastRun && <> &middot; Last {automation.lastRun}</>}
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
