"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Bot, MoreHorizontal, Edit, Trash2, Power, Mail, Calendar, MessageSquare, FileText, Search } from "lucide-react";

interface AIEmployee {
  id: string;
  name: string;
  emoji: string;
  role: string;
  personality: string;
  instructions: string;
  active: boolean;
  tools: string[];
  knowledgeSources: number;
  createdAt: string;
}

const initialEmployees: AIEmployee[] = [
  { id: "1", name: "Sarah", emoji: "👩‍💼", role: "Lead Qualifier", personality: "Professional, friendly", instructions: "Qualify incoming leads based on budget, timeline, and fit.", active: true, tools: ["email", "leads"], knowledgeSources: 3, createdAt: "2026-06-15" },
  { id: "2", name: "Alex", emoji: "👨‍💻", role: "Email Assistant", personality: "Concise, helpful", instructions: "Draft and reply to emails. Maintain professional tone.", active: true, tools: ["email"], knowledgeSources: 2, createdAt: "2026-06-20" },
  { id: "3", name: "Emma", emoji: "👩‍🔧", role: "Scheduler", personality: "Organized, punctual", instructions: "Manage appointments, send reminders, handle rescheduling.", active: false, tools: ["calendar", "email"], knowledgeSources: 1, createdAt: "2026-06-22" },
  { id: "4", name: "ReceptionBot", emoji: "📞", role: "Phone Receptionist", personality: "Professional, courteous, knowledgeable", instructions: "Answers incoming calls 24/7, books appointments, captures leads, answers FAQs, and forwards complex calls to human team members.", active: true, tools: ["calendar", "leads", "email", "documents"], knowledgeSources: 4, createdAt: "2026-07-20" },
];

const toolIcons: Record<string, React.ReactNode> = { email: <Mail className="h-3.5 w-3.5" />, leads: <MessageSquare className="h-3.5 w-3.5" />, calendar: <Calendar className="h-3.5 w-3.5" />, documents: <FileText className="h-3.5 w-3.5" /> };

export default function AIEmployeesPage() {
  const [employees, setEmployees] = useState<AIEmployee[]>(initialEmployees);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", emoji: "🤖", role: "", personality: "", instructions: "", tools: [] as string[] });

  const filtered = employees.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()) || e.role.toLowerCase().includes(search.toLowerCase()));
  const handleToggleActive = (id: string) => setEmployees(employees.map(e => e.id === id ? { ...e, active: !e.active } : e));
  const handleDelete = (id: string) => setEmployees(employees.filter(e => e.id !== id));
  const handleCreate = () => {
    setEmployees([{ id: Math.random().toString(36).slice(2), ...formData, active: true, knowledgeSources: 0, createdAt: new Date().toISOString().slice(0, 10) }, ...employees]);
    setFormData({ name: "", emoji: "🤖", role: "", personality: "", instructions: "", tools: [] });
    setCreateOpen(false);
  };
  const toggleTool = (toolId: string) => setFormData(prev => ({ ...prev, tools: prev.tools.includes(toolId) ? prev.tools.filter(t => t !== toolId) : [...prev.tools, toolId] }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">AI Employees</h1>
          <p className="text-muted-foreground">Manage your AI team members and their capabilities.</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/80 transition-colors">
            <Plus className="mr-2 h-4 w-4" /> New AI Employee
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create AI Employee</DialogTitle>
              <DialogDescription>Define your AI employee&apos;s name, personality, and capabilities.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Name</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="col-span-3" placeholder="e.g. Sarah" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Emoji</Label>
                <Input value={formData.emoji} onChange={(e) => setFormData({ ...formData, emoji: e.target.value })} className="col-span-3" placeholder="🤖" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Role</Label>
                <Input value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="col-span-3" placeholder="e.g. Lead Qualifier" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Personality</Label>
                <Input value={formData.personality} onChange={(e) => setFormData({ ...formData, personality: e.target.value })} className="col-span-3" placeholder="e.g. Professional, friendly" />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label className="text-right pt-2">Instructions</Label>
                <Textarea value={formData.instructions} onChange={(e) => setFormData({ ...formData, instructions: e.target.value })} className="col-span-3" placeholder="Describe what this AI employee should do..." rows={4} />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label className="text-right pt-2">Tools</Label>
                <div className="col-span-3 flex flex-wrap gap-2">
                  {[{ id: "email", label: "Email", icon: Mail }, { id: "leads", label: "Leads", icon: MessageSquare }, { id: "calendar", label: "Calendar", icon: Calendar }, { id: "documents", label: "Documents", icon: FileText }].map((tool) => {
                    const Icon = tool.icon;
                    const isSelected = formData.tools.includes(tool.id);
                    return <Button key={tool.id} variant={isSelected ? "default" : "outline"} size="sm" onClick={() => toggleTool(tool.id)} className="gap-1.5"><Icon className="h-3.5 w-3.5" />{tool.label}</Button>;
                  })}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={!formData.name}>Create Employee</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search employees..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-16 text-center">
          <Bot className="h-12 w-12 text-muted-foreground/40" />
          <h3 className="mt-4 text-lg font-semibold">No AI employees {search ? "matching your search" : "yet"}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{search ? "Try a different search term." : "Create your first AI employee to start automating tasks."}</p>
          {!search && <Button onClick={() => setCreateOpen(true)} className="mt-4"><Plus className="mr-2 h-4 w-4" />Create AI Employee</Button>}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((employee) => (
            <Card key={employee.id} className="relative overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10"><AvatarFallback className="bg-primary/10 text-lg">{employee.emoji}</AvatarFallback></Avatar>
                    <div><CardTitle className="text-base">{employee.name}</CardTitle><CardDescription>{employee.role}</CardDescription></div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem><Edit className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(employee.id)}><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="pb-3">
                <p className="text-sm text-muted-foreground line-clamp-2">{employee.instructions}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {employee.tools.map((tool) => (
                    <Badge key={tool} variant="secondary" className="gap-1 px-2 py-0.5 text-xs">{toolIcons[tool]}{tool.charAt(0).toUpperCase() + tool.slice(1)}</Badge>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{employee.knowledgeSources} knowledge sources</span><span>·</span><span>Created {employee.createdAt}</span>
                </div>
              </CardContent>
              <CardFooter className="border-t pt-3">
                <div className="flex w-full items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch checked={employee.active} onCheckedChange={() => handleToggleActive(employee.id)} />
                    <span className="text-sm text-muted-foreground">{employee.active ? "Active" : "Inactive"}</span>
                  </div>
                  <Badge variant={employee.active ? "default" : "secondary"} className="text-xs">
                    {employee.active ? <><Power className="mr-1 h-3 w-3" /> Online</> : "Offline"}
                  </Badge>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}