"use client";

import { useState, useMemo } from "react";
import { format, formatDistanceToNow } from "date-fns";
import {
  Search,
  Mail,
  MailOpen,
  Star,
  Reply,
  Send,
  Trash2,
  Archive,
  AlertCircle,
  Clock,
  MessageSquare,
  Sparkles,
  Paperclip,
  ChevronDown,
  ChevronLeft,
  Inbox,
  Filter,
  MoreHorizontal,
  X,
  PenSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { analyzeEmail, type EmailCategory, type EmailAnalysis, type EmailInput } from "@/lib/email-ai";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ── Mock Data ──────────────────────────────────────────────────────────

interface MockEmail {
  id: string;
  from: string;
  fromName: string;
  to: string;
  subject: string;
  body: string;
  preview: string;
  date: Date;
  read: boolean;
  starred: boolean;
  category: EmailCategory;
  tags: string[];
  hasAttachments: boolean;
}

const mockEmails: MockEmail[] = [
  {
    id: "1",
    from: "sarah.johnson@abccorp.com",
    fromName: "Sarah Johnson",
    to: "hello@flowpilot.ai",
    subject: "Interested in your AI automation services",
    body: "Hi there,\n\nI came across FlowPilot AI while researching automation solutions for our real estate agency. We handle over 200 leads per month and are drowning in follow-up emails and appointment scheduling.\n\nCould you share more information about your pricing and how the AI employees work? We have a team of 15 agents and need something that can scale.\n\nLooking forward to hearing from you.\n\nBest,\nSarah Johnson\nABC Realty Group",
    preview: "I came across FlowPilot AI while researching automation solutions...",
    date: new Date(Date.now() - 1000 * 60 * 12),
    read: false,
    starred: true,
    category: "inquiry",
    tags: ["lead", "real-estate"],
    hasAttachments: false,
  },
  {
    id: "2",
    from: "mike@rooftech.com",
    fromName: "Mike Torres",
    to: "hello@flowpilot.ai",
    subject: "URGENT: System down - can't send invoices",
    body: "Hey team,\n\nOur invoice system has been down since this morning. We have clients waiting for their invoices and we're losing money by the hour.\n\nCan someone please look into this ASAP? I've tried restarting but nothing works.\n\nThis is urgent - please get back to me immediately.\n\nMike",
    preview: "Our invoice system has been down since this morning...",
    date: new Date(Date.now() - 1000 * 60 * 45),
    read: false,
    starred: false,
    category: "urgent",
    tags: ["urgent", "support"],
    hasAttachments: false,
  },
  {
    id: "3",
    from: "newsletter@techweekly.com",
    fromName: "Tech Weekly",
    to: "hello@flowpilot.ai",
    subject: "This Week in AI: New Models, New Possibilities",
    body: "Welcome to Tech Weekly's AI Edition!\n\nThis week we're covering:\n- OpenAI releases GPT-5 with improved reasoning\n- New AI tools for small businesses\n- Industry trends to watch\n\nRead the full stories on our website.\n\nHappy reading!\nTech Weekly Team",
    preview: "Welcome to Tech Weekly's AI Edition! This week we're covering...",
    date: new Date(Date.now() - 1000 * 60 * 60 * 3),
    read: true,
    starred: false,
    category: "newsletter",
    tags: ["newsletter"],
    hasAttachments: false,
  },
  {
    id: "4",
    from: "jennifer@smithlaw.com",
    fromName: "Jennifer Smith",
    to: "hello@flowpilot.ai",
    subject: "Following up on our conversation",
    body: "Hi,\n\nHope you're doing well! I wanted to follow up on our call last week regarding the document automation features.\n\nWe're particularly interested in:\n1. Auto-generating client intake forms\n2. Document summarization for case files\n3. Automated billing reminders\n\nCould you set up a demo for our team of 5 attorneys? We'd love to see it in action.\n\nBest,\nJennifer Smith\nSmith & Associates Law",
    preview: "Hope you're doing well! I wanted to follow up on our call last week...",
    date: new Date(Date.now() - 1000 * 60 * 60 * 24),
    read: true,
    starred: false,
    category: "follow_up",
    tags: ["follow-up", "demo"],
    hasAttachments: false,
  },
  {
    id: "5",
    from: "billing@stripe.com",
    fromName: "Stripe Billing",
    to: "hello@flowpilot.ai",
    subject: "Invoice #INV-0042 - Payment Received",
    body: "Hi there,\n\nThis is a confirmation that we've received your payment of $199.00 for invoice INV-0042.\n\nPayment Details:\n- Invoice: INV-0042\n- Amount: $199.00\n- Date: Paid\n- Method: Visa **** 4242\n\nThank you for your business!\nStripe Billing Team",
    preview: "This is a confirmation that we've received your payment...",
    date: new Date(Date.now() - 1000 * 60 * 60 * 48),
    read: true,
    starred: true,
    category: "invoice_related",
    tags: ["invoice", "payment"],
    hasAttachments: false,
  },
  {
    id: "6",
    from: "support@cloudhost.com",
    fromName: "CloudHost Support",
    to: "hello@flowpilot.ai",
    subject: "Ticket #89231: Server performance issues",
    body: "Hello,\n\nWe've received your support ticket regarding server performance.\n\nOur team has identified the issue and is working on a fix. Here's what we know so far:\n- CPU usage spiked to 95% during peak hours\n- We're scaling up resources\n- Expected resolution: within 4 hours\n\nWe'll keep you updated on the progress.\n\nBest,\nCloudHost Support Team",
    preview: "We've received your support ticket regarding server performance...",
    date: new Date(Date.now() - 1000 * 60 * 60 * 72),
    read: false,
    starred: false,
    category: "support",
    tags: ["support", "server"],
    hasAttachments: false,
  },
  {
    id: "7",
    from: "marketing@leadsgen.com",
    fromName: "LeadGen Marketing",
    to: "hello@flowpilot.ai",
    subject: "Exclusive offer: Double your leads!",
    body: "Hi there,\n\nCongratulation! You have been specially selected for our exclusive offer! \n\nFor a limited time only, you can double your lead generation with our proven system. Click here to claim your spot now!\n\nThis offer expires soon - act now!\n\nYour friends at LeadGen Marketing",
    preview: "Congratulation! You have been specially selected for our exclusive...",
    date: new Date(Date.now() - 1000 * 60 * 60 * 96),
    read: true,
    starred: false,
    category: "spam",
    tags: ["spam"],
    hasAttachments: false,
  },
  {
    id: "8",
    from: "david@precisionroofing.com",
    fromName: "David Chen",
    to: "hello@flowpilot.ai",
    subject: "New customer inquiry - Estimate request",
    body: "Hello,\n\nI'm looking for help automating our roofing estimate process. We currently do everything manually and it takes about 2 hours per estimate.\n\nI heard FlowPilot AI can help with this. Can you tell me more about how the AI employees work for roofing companies specifically?\n\nThanks,\nDavid Chen\nPrecision Roofing & Construction",
    preview: "I'm looking for help automating our roofing estimate process...",
    date: new Date(Date.now() - 1000 * 60 * 60 * 120),
    read: true,
    starred: false,
    category: "sales_lead",
    tags: ["lead", "roofing"],
    hasAttachments: true,
  },
];

// ── Category Badge Config ────────────────────────────────────────────

const categoryConfig: Record<EmailCategory, { label: string; color: string }> = {
  urgent: { label: "Urgent", color: "bg-red-100 text-red-700 border-red-200" },
  follow_up: { label: "Follow-Up", color: "bg-amber-100 text-amber-700 border-amber-200" },
  spam: { label: "Spam", color: "bg-gray-100 text-gray-500 border-gray-200" },
  inquiry: { label: "Inquiry", color: "bg-blue-100 text-blue-700 border-blue-200" },
  support: { label: "Support", color: "bg-purple-100 text-purple-700 border-purple-200" },
  sales_lead: { label: "Sales Lead", color: "bg-green-100 text-green-700 border-green-200" },
  invoice_related: { label: "Invoice", color: "bg-teal-100 text-teal-700 border-teal-200" },
  internal: { label: "Internal", color: "bg-slate-100 text-slate-700 border-slate-200" },
  newsletter: { label: "Newsletter", color: "bg-pink-100 text-pink-700 border-pink-200" },
  other: { label: "Other", color: "bg-gray-100 text-gray-600 border-gray-200" },
};

// ── Component ────────────────────────────────────────────────────────

export default function EmailPage() {
  const [emails, setEmails] = useState(mockEmails);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showCompose, setShowCompose] = useState(false);
  const [showAiSuggestion, setShowAiSuggestion] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const selectedEmail = emails.find((e) => e.id === selectedId);

  const filteredEmails = useMemo(() => {
    return emails.filter((email) => {
      const matchesSearch =
        searchQuery === "" ||
        email.fromName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        email.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        email.from.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === "all" || email.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [emails, searchQuery, categoryFilter]);

  const unreadCount = emails.filter((e) => !e.read).length;

  function handleSelect(id: string) {
    setSelectedId(id);
    setEmails((prev) => prev.map((e) => (e.id === id ? { ...e, read: true } : e)));
    setShowAiSuggestion(false);
    setAiSuggestion("");
  }

  function handleToggleStar(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setEmails((prev) => prev.map((m) => (m.id === id ? { ...m, starred: !m.starred } : m)));
  }

  async function handleAiSuggestion() {
    if (!selectedEmail) return;
    setAiLoading(true);
    setShowAiSuggestion(true);

    try {
      const emailInput: EmailInput = {
        from: selectedEmail.from,
        subject: selectedEmail.subject,
        body: selectedEmail.body,
        receivedAt: selectedEmail.date.toISOString(),
      };

      const analysis: EmailAnalysis = await analyzeEmail(emailInput, {
        companyName: "FlowPilot AI",
        industry: "AI Automation",
        senderName: selectedEmail.fromName,
      });

      setAiSuggestion(
        analysis.suggestedReply || "No AI reply generated. Consider drafting a manual response."
      );
    } catch {
      // Fallback: generate a simple suggestion
      setAiSuggestion(
        `Thank you for your email regarding "${selectedEmail.subject}". We've received your inquiry and our team will get back to you within 24 hours. In the meantime, feel free to check our dashboard for more information.\n\nBest regards,\nThe FlowPilot AI Team`
      );
    } finally {
      setAiLoading(false);
    }
  }

  function getInitials(name: string) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  const categories = Object.entries(categoryConfig) as [EmailCategory, typeof categoryConfig[EmailCategory]][];

  return (
    <div className="flex h-[calc(100vh-3.5rem)] -mx-6 -mb-6">
      {/* ── Left Panel: Email List ── */}
      <div className={cn("flex w-full flex-col border-r border-gray-200 bg-white lg:w-[420px] xl:w-[480px]", selectedId && "hidden lg:flex")}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <Inbox className="h-5 w-5 text-gray-700" />
            <h1 className="text-base font-semibold text-gray-900">Inbox</h1>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="rounded-full px-2 py-0.5 text-xs">
                {unreadCount}
              </Badge>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={() => setShowCompose(true)} className="text-gray-600">
            <PenSquare className="h-4 w-4" />
          </Button>
        </div>

        {/* Search + Filters */}
        <div className="border-b border-gray-100 p-3 space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search emails..."
              className="pl-9 h-9 text-sm bg-gray-50 border-gray-200"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setCategoryFilter("all")}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                categoryFilter === "all"
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              All
            </button>
            {categories.map(([key, config]) => (
              <button
                key={key}
                onClick={() => setCategoryFilter(key)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors border",
                  categoryFilter === key
                    ? config.color + " border-current"
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                )}
              >
                {config.label}
              </button>
            ))}
          </div>
        </div>

        {/* Email List */}
        <div className="flex-1 overflow-y-auto">
          {filteredEmails.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <MailOpen className="h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm text-gray-500">No emails found</p>
              <p className="text-xs text-gray-400">Try a different search or filter</p>
            </div>
          ) : (
            filteredEmails.map((email) => {
              const catConfig = categoryConfig[email.category] || categoryConfig.other;
              return (
                <button
                  key={email.id}
                  onClick={() => handleSelect(email.id)}
                  className={cn(
                    "flex w-full items-start gap-3 border-b border-gray-50 px-4 py-3.5 text-left transition-colors hover:bg-gray-50",
                    selectedId === email.id && "bg-blue-50/50 hover:bg-blue-50/70",
                    !email.read && "bg-blue-50/20"
                  )}
                >
                  <Avatar className="h-9 w-9 shrink-0 mt-0.5">
                    <AvatarFallback className="text-xs font-medium bg-blue-100 text-blue-700">
                      {getInitials(email.fromName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("text-sm truncate", !email.read ? "font-semibold text-gray-900" : "text-gray-700")}>
                        {email.fromName}
                      </span>
                      <span className="shrink-0 text-xs text-gray-400">
                        {formatDistanceToNow(email.date, { addSuffix: true })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={cn("text-sm truncate", !email.read ? "font-medium text-gray-900" : "text-gray-600")}>
                        {email.subject}
                      </span>
                      {email.starred && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500 line-clamp-1">{email.preview}</p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border", catConfig.color)}>
                        {catConfig.label}
                      </span>
                      {email.hasAttachments && (
                        <span className="text-gray-400">
                          <Paperclip className="h-3 w-3" />
                        </span>
                      )}
                      {!email.read && <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── Right Panel: Email Detail ── */}
      <div className={cn("flex-1 flex flex-col bg-white", !selectedId && "hidden lg:flex")}>
        {selectedEmail ? (
          <>
            {/* Detail Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-3">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSelectedId(null)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={(e) => handleToggleStar(selectedEmail.id, e as any)}>
                  <Star className={cn("h-4 w-4", selectedEmail.starred ? "fill-amber-400 text-amber-400" : "text-gray-400")} />
                </Button>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon"><Archive className="h-4 w-4 text-gray-500" /></Button>
                <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-gray-500" /></Button>
                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4 text-gray-500" /></Button>
              </div>
            </div>

            {/* Email Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="flex items-start gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="text-sm font-medium bg-blue-100 text-blue-700">
                    {getInitials(selectedEmail.fromName)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-gray-900">{selectedEmail.subject}</h2>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">{selectedEmail.fromName}</span>
                    <span className="text-xs text-gray-500">&lt;{selectedEmail.from}&gt;</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border", categoryConfig[selectedEmail.category].color)}>
                      {categoryConfig[selectedEmail.category].label}
                    </span>
                    <span className="text-xs text-gray-400">
                      {format(selectedEmail.date, "MMM d, yyyy 'at' h:mm a")}
                    </span>
                    {selectedEmail.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-[10px] px-1.5 py-0">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                {selectedEmail.body}
              </div>

              {/* AI Reply Suggestion */}
              <div className="mt-6 border-t border-gray-100 pt-4">
                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAiSuggestion}
                    disabled={aiLoading}
                    className="gap-2 text-blue-700 border-blue-200 hover:bg-blue-50"
                  >
                    <Sparkles className={cn("h-4 w-4", aiLoading && "animate-pulse")} />
                    {aiLoading ? "Generating..." : "AI Reply Suggestion"}
                  </Button>
                  <Button variant="ghost" size="sm" className="gap-2 text-gray-600">
                    <Reply className="h-4 w-4" />
                    Reply
                  </Button>
                </div>

                {showAiSuggestion && (
                  <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="h-4 w-4 text-blue-600" />
                      <span className="text-xs font-semibold text-blue-700">AI-Generated Reply</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-gray-700">
                      {aiLoading ? "Thinking..." : aiSuggestion}
                    </p>
                    {!aiLoading && (
                      <div className="mt-3 flex items-center gap-2">
                        <Button size="sm" className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white">
                          <Send className="h-3.5 w-3.5" />
                          Send
                        </Button>
                        <Button size="sm" variant="outline" className="gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5" />
                          Edit Draft
                        </Button>
                        <Button size="sm" variant="ghost" className="gap-1.5 text-gray-500" onClick={() => setShowAiSuggestion(false)}>
                          <X className="h-3.5 w-3.5" />
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <MailOpen className="mx-auto h-12 w-12 text-gray-300" />
              <h3 className="mt-4 text-base font-medium text-gray-900">Select an email</h3>
              <p className="mt-1 text-sm text-gray-500">Choose an email from your inbox to read it</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Compose Dialog ── */}
      <Dialog open={showCompose} onOpenChange={setShowCompose}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Compose New Email</DialogTitle>
            <DialogDescription>
              Send an email to a lead, client, or team member.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
              <Input placeholder="recipient@example.com" className="text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <Input placeholder="Email subject..." className="text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                rows={8}
                placeholder="Write your message..."
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompose(false)}>Cancel</Button>
            <Button className="gap-2">
              <Send className="h-4 w-4" />
              Send Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}