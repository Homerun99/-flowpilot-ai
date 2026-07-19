"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  Active,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  ArrowLeft,
  Zap,
  UserPlus,
  Mail,
  MessageSquare,
  Clock,
  Webhook,
  Send,
  Brain,
  CreditCard,
  Bell,
  Plus,
  Trash2,
  GripVertical,
  Settings,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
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
} from "@/components/ui/dialog";

// ─── Types ──────────────────────────────────────────────────────────────────

interface TriggerConfig {
  type: string;
  label: string;
  config: Record<string, string>;
}

interface ActionConfig {
  type: string;
  label: string;
  config: Record<string, string>;
}

interface WorkflowNode {
  id: string;
  type: "trigger" | "action";
  componentType: string;
  label: string;
  config: Record<string, string>;
}

// ─── Component Definitions ──────────────────────────────────────────────────

const triggerDefinitions = [
  { type: "new_lead", label: "New Lead Created", icon: UserPlus, color: "bg-blue-500", fields: [{ key: "source", label: "Lead Source", placeholder: "Any source" }] },
  { type: "email_received", label: "Email Received", icon: Mail, color: "bg-purple-500", fields: [{ key: "subject", label: "Subject Contains", placeholder: "Any subject" }] },
  { type: "form_submitted", label: "Form Submitted", icon: MessageSquare, color: "bg-cyan-500", fields: [{ key: "form_id", label: "Form ID", placeholder: "Any form" }] },
  { type: "scheduled", label: "Scheduled (Cron)", icon: Clock, color: "bg-amber-500", fields: [{ key: "interval", label: "Interval", placeholder: "Every day at 9 AM" }] },
  { type: "webhook", label: "Webhook", icon: Webhook, color: "bg-rose-500", fields: [{ key: "url", label: "Webhook URL", placeholder: "https://..." }] },
];

const actionDefinitions = [
  { type: "send_email", label: "Send Email", icon: Send, color: "bg-indigo-500", fields: [{ key: "to", label: "To Address", placeholder: "{{lead.email}}" }, { key: "subject", label: "Subject", placeholder: "Your subject" }, { key: "body", label: "Body Template", placeholder: "Hi {{lead.name}}..." }] },
  { type: "ai_response", label: "Generate AI Response", icon: Brain, color: "bg-emerald-500", fields: [{ key: "prompt", label: "AI Prompt", placeholder: "Write a friendly follow-up..." }, { key: "model", label: "Model", placeholder: "gpt-4o" }] },
  { type: "update_crm", label: "Update CRM", icon: UserPlus, color: "bg-violet-500", fields: [{ key: "field", label: "Field to Update", placeholder: "Status" }, { key: "value", label: "Value", placeholder: "Contacted" }] },
  { type: "create_invoice", label: "Create Invoice", icon: CreditCard, color: "bg-orange-500", fields: [{ key: "amount", label: "Amount", placeholder: "{{proposal.amount}}" }, { key: "due_days", label: "Due In (days)", placeholder: "30" }] },
  { type: "send_sms", label: "Send SMS", icon: MessageSquare, color: "bg-pink-500", fields: [{ key: "to", label: "Phone Number", placeholder: "{{lead.phone}}" }, { key: "message", label: "Message", placeholder: "Your appointment..." }] },
  { type: "notify_slack", label: "Notify Slack", icon: Bell, color: "bg-red-500", fields: [{ key: "channel", label: "Channel", placeholder: "#leads" }, { key: "message", label: "Message", placeholder: "New lead: {{lead.name}}" }] },
];

function getDefinition(type: string, kind: "trigger" | "action") {
  if (kind === "trigger") return triggerDefinitions.find((t) => t.type === type);
  return actionDefinitions.find((t) => t.type === type);
}

function getIcon(type: string, kind: "trigger" | "action") {
  const def = getDefinition(type, kind);
  if (!def) return <Zap className="h-4 w-4" />;
  const Icon = def.icon;
  return <Icon className="h-4 w-4" />;
}

// ─── Draggable Palette Item ─────────────────────────────────────────────────

function PaletteItem({
  type,
  label,
  icon: Icon,
  color,
  kind,
}: {
  type: string;
  label: string;
  icon: React.ElementType;
  color: string;
  kind: "trigger" | "action";
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${kind}-${type}`,
    data: { kind, type, label },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`flex cursor-grab items-center gap-2.5 rounded-lg border bg-card p-2.5 text-sm transition-all hover:border-primary/40 hover:shadow-sm ${
        isDragging ? "opacity-50 shadow-lg" : ""
      }`}
    >
      <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <div className={`flex h-7 w-7 items-center justify-center rounded-md ${color} text-white`}>
        <Icon className="h-3.5 w-3.5" />
      </div>
      <span className="font-medium text-foreground">{label}</span>
    </div>
  );
}

// ─── Droppable Canvas Zone ───────────────────────────────────────────────────

function CanvasZone({
  children,
  id,
}: {
  children: React.ReactNode;
  id: string;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`min-h-[300px] rounded-xl border-2 border-dashed p-4 transition-all ${
        isOver
          ? "border-primary/60 bg-primary/5"
          : "border-muted-foreground/20"
      }`}
    >
      {children}
    </div>
  );
}

// ─── Workflow Node ───────────────────────────────────────────────────────────

function WorkflowNodeCard({
  node,
  index,
  isSelected,
  total,
  onSelect,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  node: WorkflowNode;
  index: number;
  isSelected: boolean;
  total: number;
  onSelect: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const def = getDefinition(node.componentType, node.type);
  const Icon = def?.icon || Zap;
  const color = def?.color || "bg-gray-500";

  return (
    <div className="relative flex items-center gap-3">
      {/* Connector line */}
      {index > 0 && (
        <div className="absolute -top-8 left-6 h-8 w-px bg-border" />
      )}

      {/* Node card */}
      <div
        onClick={onSelect}
        className={`relative flex flex-1 cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 transition-all hover:shadow-sm ${
          isSelected ? "border-primary ring-1 ring-primary/20" : "border-border"
        }`}
      >
        {/* Drag handle */}
        <div className="flex h-8 w-8 shrink-0 items-center justify-center">
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color} text-white`}>
            <Icon className="h-4 w-4" />
          </div>
        </div>

        {/* Label + summary */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{node.label}</span>
            <Badge variant="outline" className="text-[10px] uppercase">
              {node.type}
            </Badge>
          </div>
          {Object.keys(node.config).length > 0 && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {Object.entries(node.config)
                .map(([k, v]) => `${k}: ${v}`)
                .join(" · ")}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-0.5">
          {index > 0 && (
            <button onClick={(e) => { e.stopPropagation(); onMoveUp(); }} className="rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted">
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
          )}
          {index < total - 1 && (
            <button onClick={(e) => { e.stopPropagation(); onMoveDown(); }} className="rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted">
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          )}
          <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="rounded p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Arrow below (except last) */}
      {index < total - 1 && (
        <div className="flex justify-center py-1">
          <div className="flex h-5 w-5 items-center justify-center rounded-full border border-border">
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Config Panel ────────────────────────────────────────────────────────────

function ConfigPanel({
  node,
  onUpdateConfig,
  onClose,
}: {
  node: WorkflowNode;
  onUpdateConfig: (key: string, value: string) => void;
  onClose: () => void;
}) {
  const def = getDefinition(node.componentType, node.type);
  if (!def) return null;
  const Icon = def.icon;

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`flex h-7 w-7 items-center justify-center rounded-md ${def.color} text-white`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-semibold text-foreground">{node.label}</span>
        </div>
        <Button variant="ghost" size="icon-xs" onClick={onClose}>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </div>

      <Separator className="my-3" />

      <div className="space-y-3">
        {def.fields.map((field) => (
          <div key={field.key} className="space-y-1.5">
            <Label className="text-xs">{field.label}</Label>
            <Input
              placeholder={field.placeholder}
              value={node.config[field.key] || ""}
              onChange={(e) => onUpdateConfig(field.key, e.target.value)}
              className="h-8 text-xs"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Builder Page ────────────────────────────────────────────────────────

export default function AutomationBuilderPage() {
  const [nodes, setNodes] = useState<WorkflowNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [draggedItem, setDraggedItem] = useState<{ kind: "trigger" | "action"; type: string; label: string } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragStart = useCallback((event: any) => {
    const { active: draggable } = event;
    const data = draggable.data.current;
    if (data?.kind && data?.type) {
      setDraggedItem({ kind: data.kind, type: data.type, label: data.label });
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: any) => {
      setDraggedItem(null);
      const { active: draggable, over } = event;
      if (!over) return;
      const data = draggable.data.current;
      if (!data?.kind || !data?.type) return;

      const newNode: WorkflowNode = {
        id: `${data.type}-${Date.now()}`,
        type: data.kind,
        componentType: data.type,
        label: data.label,
        config: {},
      };

      // For triggers, replace existing trigger
      if (data.kind === "trigger") {
        const existingTriggerIdx = nodes.findIndex((n) => n.type === "trigger");
        if (existingTriggerIdx >= 0) {
          setNodes((prev) => {
            const updated = [...prev];
            updated[existingTriggerIdx] = newNode;
            return updated;
          });
        } else {
          setNodes((prev) => [newNode, ...prev]);
        }
      } else {
        // Add action after the last node
        setNodes((prev) => [...prev, newNode]);
      }

      setSelectedNodeId(newNode.id);
    },
    [nodes]
  );

  const handleDragCancel = useCallback(() => {
    setDraggedItem(null);
  }, []);

  const addComponentByClick = (kind: "trigger" | "action", type: string, label: string) => {
    const newNode: WorkflowNode = {
      id: `${type}-${Date.now()}`,
      type: kind,
      componentType: type,
      label,
      config: {},
    };

    if (kind === "trigger") {
      const existingTriggerIdx = nodes.findIndex((n) => n.type === "trigger");
      if (existingTriggerIdx >= 0) {
        setNodes((prev) => {
          const updated = [...prev];
          updated[existingTriggerIdx] = newNode;
          return updated;
        });
      } else {
        setNodes((prev) => [newNode, ...prev]);
      }
    } else {
      setNodes((prev) => [...prev, newNode]);
    }
    setSelectedNodeId(newNode.id);
  };

  const removeNode = (id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const moveNodeUp = (index: number) => {
    if (index <= 0) return;
    setNodes((prev) => {
      const updated = [...prev];
      [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
      return updated;
    });
  };

  const moveNodeDown = (index: number) => {
    if (index >= nodes.length - 1) return;
    setNodes((prev) => {
      const updated = [...prev];
      [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
      return updated;
    });
  };

  const updateConfig = (nodeId: string, key: string, value: string) => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId ? { ...n, config: { ...n.config, [key]: value } } : n
      )
    );
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const trigger = nodes.find((n) => n.type === "trigger");
  const actions = nodes.filter((n) => n.type === "action");

  const handleSave = () => {
    if (!name || !trigger) return;
    setSaveDialogOpen(true);
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between border-b bg-card px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/automations"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
              <Zap className="h-3.5 w-3.5 text-primary" />
            </div>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Automation name..."
              className="h-7 w-56 border-none bg-transparent px-0 text-sm font-semibold text-foreground placeholder:text-muted-foreground focus-visible:ring-0"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch checked={active} onCheckedChange={setActive} id="active-toggle" />
            <Label htmlFor="active-toggle" className="text-xs text-muted-foreground cursor-pointer">
              {active ? "Active" : "Inactive"}
            </Label>
          </div>
          <Button size="sm" onClick={handleSave} disabled={!name || !trigger}>
            <Check className="mr-1.5 h-3.5 w-3.5" />
            Save
          </Button>
        </div>
      </div>

      {/* ── Main 3-Column Layout ── */}
      <div className="flex flex-1 overflow-hidden">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          {/* ── Left Panel: Component Palette ── */}
          <div className="w-64 shrink-0 overflow-y-auto border-r bg-card p-3">
            <div className="mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Triggers
              </h3>
              <div className="mt-2 space-y-1.5">
                {triggerDefinitions.map((t) => (
                  <div key={t.type} className="relative">
                    <PaletteItem
                      type={t.type}
                      label={t.label}
                      icon={t.icon}
                      color={t.color}
                      kind="trigger"
                    />
                    <button
                      onClick={() => addComponentByClick("trigger", t.type, t.label)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground opacity-0 hover:bg-muted hover:text-foreground group-hover:opacity-100 transition-opacity"
                      title="Add to canvas"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <Separator className="my-3" />

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Actions
              </h3>
              <div className="mt-2 space-y-1.5">
                {actionDefinitions.map((a) => (
                  <div key={a.type} className="relative group">
                    <PaletteItem
                      type={a.type}
                      label={a.label}
                      icon={a.icon}
                      color={a.color}
                      kind="action"
                    />
                    <button
                      onClick={() => addComponentByClick("action", a.type, a.label)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-muted hover:text-foreground transition-opacity"
                      title="Add to canvas"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Center: Canvas ── */}
          <div className="flex-1 overflow-y-auto bg-muted/30 p-6">
            <CanvasZone id="workflow-canvas">
              {nodes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                    <Zap className="h-8 w-8 text-primary/60" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    Build Your Workflow
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                    Drag a trigger from the left panel, or click the <Plus className="inline h-3 w-3" /> button to add it here. Then add actions to define what happens.
                  </p>

                  {/* Quick add buttons */}
                  <div className="mt-6 flex flex-wrap gap-2">
                    {triggerDefinitions.slice(0, 3).map((t) => (
                      <Button
                        key={t.type}
                        variant="outline"
                        size="sm"
                        onClick={() => addComponentByClick("trigger", t.type, t.label)}
                        className="gap-1.5"
                      >
                        <t.icon className="h-3.5 w-3.5" />
                        {t.label}
                      </Button>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {actionDefinitions.slice(0, 4).map((a) => (
                      <Button
                        key={a.type}
                        variant="outline"
                        size="sm"
                        onClick={() => addComponentByClick("action", a.type, a.label)}
                        className="gap-1.5"
                      >
                        <a.icon className="h-3.5 w-3.5" />
                        {a.label}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-lg space-y-0">
                  {nodes.map((node, index) => (
                    <WorkflowNodeCard
                      key={node.id}
                      node={node}
                      index={index}
                      total={nodes.length}
                      isSelected={selectedNodeId === node.id}
                      onSelect={() => setSelectedNodeId(node.id)}
                      onRemove={() => removeNode(node.id)}
                      onMoveUp={() => moveNodeUp(index)}
                      onMoveDown={() => moveNodeDown(index)}
                    />
                  ))}

                  {/* Add action button at bottom */}
                  <div className="mt-3 flex justify-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        // Open a quick select for adding actions
                        // For now, just highlight the palette
                        document.querySelector(".overflow-y-auto")?.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="gap-1 text-muted-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Action
                    </Button>
                  </div>
                </div>
              )}
            </CanvasZone>
          </div>

          {/* ── Right Panel: Config ── */}
          <div className="w-72 shrink-0 overflow-y-auto border-l bg-card p-3">
            {selectedNode ? (
              <ConfigPanel
                node={selectedNode}
                onUpdateConfig={(key, value) => updateConfig(selectedNode.id, key, value)}
                onClose={() => setSelectedNodeId(null)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Settings className="h-8 w-8 text-muted-foreground/40" />
                <p className="mt-3 text-sm text-muted-foreground">
                  Select a node on the canvas to configure it
                </p>
              </div>
            )}
          </div>

          {/* Drag Overlay */}
          <DragOverlay>
            {draggedItem ? (
              <div className="flex items-center gap-2.5 rounded-lg border bg-card p-2.5 shadow-lg text-sm">
                {getIcon(draggedItem.type, draggedItem.kind)}
                <span className="font-medium text-foreground">{draggedItem.label}</span>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* ── Save Success Dialog ── */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Automation Saved</DialogTitle>
            <DialogDescription>
              Your automation &ldquo;{name}&rdquo; has been saved successfully.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/20 p-3 text-sm">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <Check className="h-4 w-4" />
                <span className="font-medium">Workflow Summary</span>
              </div>
              <div className="mt-2 space-y-1 text-emerald-600 dark:text-emerald-300">
                {trigger && (
                  <p>Trigger: {trigger.label}</p>
                )}
                {actions.length > 0 && (
                  <p>Actions: {actions.map((a) => a.label).join(" → ")}</p>
                )}
                <p>Status: {active ? "Active" : "Inactive"}</p>
              </div>
            </div>
          </div>
          <DialogFooter showCloseButton>
            <Link href="/dashboard/automations">
              <Button variant="outline">Back to Automations</Button>
            </Link>
            <Button onClick={() => setSaveDialogOpen(false)}>Continue Editing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}