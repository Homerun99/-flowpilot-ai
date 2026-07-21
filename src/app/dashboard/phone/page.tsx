"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  Voicemail,
  ArrowUpRight,
  ArrowDownRight,
  Play,
  Download,
  MoreHorizontal,
  Search,
  Filter,
  Copy,
  Check,
  Clock,
  User,
  ChevronDown,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

// Types
interface CallMessage {
  role: "ai" | "caller" | "system";
  text: string;
  timestamp: number;
}

interface Call {
  id: string;
  direction: "inbound" | "outbound";
  status: "completed" | "missed" | "voicemail" | "transferred";
  callerName: string;
  callerCompany: string;
  callerPhone: string;
  aiSummary: string;
  duration: string;
  timestamp: string;
  tags: string[];
  transcript: CallMessage[];
  aiHandled: boolean;
  recordingUrl?: string;
}

const MOCK_CALLS: Call[] = [
  {
    id: "1",
    direction: "inbound",
    status: "completed",
    callerName: "Sarah Chen",
    callerCompany: "Pacific Realty Group",
    callerPhone: "(555) 234-5678",
    aiSummary: "Caller inquired about listing a 3-bedroom property. Qualified lead — has immediate need, pre-approved financing. Appointment scheduled for Thursday 2pm.",
    duration: "4:32",
    timestamp: "Today, 10:23 AM",
    tags: ["lead", "appointment_booked"],
    aiHandled: true,
    transcript: [
      { role: "ai", text: "Thank you for calling Pacific Realty Group. This is the AI receptionist. How can I help you today?", timestamp: 0 },
      { role: "caller", text: "Hi, I'm Sarah Chen. I'm looking to list my property at 452 Oak Street. It's a 3-bedroom, 2-bath.", timestamp: 5 },
      { role: "ai", text: "Great, Sarah! I'd be happy to help with that. Let me get a few details. Are you the sole owner of the property?", timestamp: 12 },
      { role: "caller", text: "Yes, I am. I've had it for about 6 years and I'm ready to sell.", timestamp: 20 },
      { role: "ai", text: "Perfect. I've noted that. Do you have a timeline in mind for when you'd like to list?", timestamp: 25 },
      { role: "caller", text: "Ideally within the next 2-3 weeks. I'm already pre-approved for my next purchase.", timestamp: 32 },
      { role: "ai", text: "Excellent, Sarah. I've scheduled a call with our senior agent for Thursday at 2pm to discuss listings and pricing. You'll receive a confirmation text shortly. Is there anything else I can help with?", timestamp: 45 },
      { role: "caller", text: "No, that's perfect. Thank you so much!", timestamp: 55 },
      { role: "ai", text: "You're welcome, Sarah! Have a great day.", timestamp: 60 },
    ],
  },
  {
    id: "2",
    direction: "inbound",
    status: "missed",
    callerName: "Unknown",
    callerCompany: "",
    callerPhone: "(555) 876-5432",
    aiSummary: "Call went unanswered during business hours. No voicemail left.",
    duration: "0:00",
    timestamp: "Today, 9:15 AM",
    tags: ["missed"],
    aiHandled: false,
    transcript: [],
  },
  {
    id: "3",
    direction: "inbound",
    status: "voicemail",
    callerName: "Mike Johnson",
    callerCompany: "Johnson HVAC Services",
    callerPhone: "(555) 345-6789",
    aiSummary: "Voicemail — caller requesting a quote for commercial HVAC installation. Referred from existing client.",
    duration: "1:15",
    timestamp: "Yesterday, 4:42 PM",
    tags: ["voicemail", "lead"],
    aiHandled: true,
    transcript: [
      { role: "caller", text: "Hi, this is Mike Johnson from Johnson HVAC. I was referred by Dave at Metro Plumbing. I need a quote for a commercial installation — it's a new office building, about 15,000 square feet. Please call me back at 555-345-6789. Thanks!", timestamp: 0 },
      { role: "system", text: "Voicemail transcribed and lead created. Follow-up scheduled.", timestamp: 75 },
    ],
  },
  {
    id: "4",
    direction: "inbound",
    status: "completed",
    callerName: "Lisa Park",
    callerCompany: "GreenLeaf Properties",
    callerPhone: "(555) 456-7890",
    aiSummary: "New lead qualification call. Caller is a first-time homebuyer looking in the $400-500K range. Pre-approved. AI collected contact info and scheduled buyer consultation.",
    duration: "6:18",
    timestamp: "Yesterday, 2:10 PM",
    tags: ["lead", "qualified", "appointment_booked"],
    aiHandled: true,
    transcript: [
      { role: "ai", text: "Pacific Realty Group, this is the AI receptionist. How may I assist you?", timestamp: 0 },
      { role: "caller", text: "Hi, my name is Lisa Park. I'm looking to buy my first home and a friend recommended your agency.", timestamp: 3 },
      { role: "ai", text: "Welcome, Lisa! Congratulations on starting your home buying journey. I'd love to help. What area are you looking in, and do you have a budget range?", timestamp: 10 },
      { role: "caller", text: "I'm looking in the Eastside area, maybe downtown too. My budget is around $400,000 to $500,000.", timestamp: 20 },
      { role: "ai", text: "Those are great neighborhoods. Have you been pre-approved for a mortgage yet?", timestamp: 28 },
      { role: "caller", text: "Yes, I got pre-approved last week through my credit union.", timestamp: 33 },
      { role: "ai", text: "Perfect, that makes things much smoother. I've created your profile and scheduled a buyer consultation with one of our specialists for Monday at 11am. You'll get a confirmation email with everything you need to bring. Is there a good number to reach you at?", timestamp: 40 },
      { role: "caller", text: "555-456-7890 is great. Thank you!", timestamp: 55 },
    ],
  },
  {
    id: "5",
    direction: "outbound",
    status: "completed",
    callerName: "David Kim",
    callerCompany: "Kim Consulting",
    callerPhone: "(555) 567-8901",
    aiSummary: "Outbound follow-up on proposal sent last week. Client confirmed receipt and requested minor revisions. AI noted changes and forwarded to account manager.",
    duration: "3:45",
    timestamp: "Jul 19, 3:30 PM",
    tags: ["follow_up", "proposal"],
    aiHandled: true,
    transcript: [
      { role: "ai", text: "Hello David, this is the AI assistant from FlowPilot following up on the proposal we sent last Tuesday. Do you have a moment to discuss?", timestamp: 0 },
      { role: "caller", text: "Oh, hi! Yes, I was actually meaning to call. I got the proposal — looks good overall but I need a couple changes to the scope.", timestamp: 5 },
      { role: "ai", text: "Of course, I can help with that. What changes do you need?", timestamp: 15 },
      { role: "caller", text: "Can you add social media management to the package and remove the email marketing? Also, can we do a 6-month contract instead of 12?", timestamp: 22 },
      { role: "ai", text: "I've noted those changes: add social media management, remove email marketing, switch to 6-month term. I'll have your account manager send the revised proposal by tomorrow morning. Anything else?", timestamp: 35 },
      { role: "caller", text: "No, that's all. Thanks for being on top of this!", timestamp: 42 },
    ],
  },
  {
    id: "6",
    direction: "inbound",
    status: "transferred",
    callerName: "Rachel Torres",
    callerCompany: "",
    callerPhone: "(555) 678-9012",
    aiSummary: "Caller needed urgent assistance with a billing dispute. AI transferred to human agent after determining issue required manual review.",
    duration: "2:05",
    timestamp: "Jul 18, 11:15 AM",
    tags: ["transferred", "billing"],
    aiHandled: false,
    transcript: [
      { role: "ai", text: "Thank you for calling. How can I help you today?", timestamp: 0 },
      { role: "caller", text: "I have a huge problem with my invoice. You guys charged me twice this month and I need this fixed immediately.", timestamp: 3 },
      { role: "ai", text: "I understand this is frustrating. Let me look into this — can I get your name and account number?", timestamp: 10 },
      { role: "caller", text: "Rachel Torres, account T-4592. Please, I need this sorted out now.", timestamp: 18 },
      { role: "ai", text: "I can see the duplicate charge, Rachel. This requires a manual review by our billing team. Let me transfer you now — they'll have your details pulled up. One moment please.", timestamp: 28 },
      { role: "system", text: "Call transferred to billing department.", timestamp: 45 },
    ],
  },
];

const statusConfig: Record<string, { icon: typeof Phone; color: string; bg: string; label: string }> = {
  completed: { icon: Phone, color: "text-green-700", bg: "bg-green-50", label: "Completed" },
  missed: { icon: PhoneMissed, color: "text-red-700", bg: "bg-red-50", label: "Missed" },
  voicemail: { icon: Voicemail, color: "text-amber-700", bg: "bg-amber-50", label: "Voicemail" },
  transferred: { icon: ArrowUpRight, color: "text-blue-700", bg: "bg-blue-50", label: "Transferred" },
};

export default function PhoneCallLogsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [directionFilter, setDirectionFilter] = useState<string>("all");
  const [expandedCall, setExpandedCall] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredCalls = MOCK_CALLS.filter((c) => {
    const matchesSearch = c.callerName.toLowerCase().includes(search.toLowerCase()) || c.callerPhone.includes(search) || c.aiSummary.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesDirection = directionFilter === "all" || c.direction === directionFilter;
    return matchesSearch && matchesStatus && matchesDirection;
  });

  const stats = {
    total: MOCK_CALLS.length,
    completed: MOCK_CALLS.filter((c) => c.status === "completed").length,
    avgDuration: "3:39",
    missed: MOCK_CALLS.filter((c) => c.status === "missed").length,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Call Logs</h1>
          <p className="text-sm text-gray-500">View and manage all incoming and outgoing calls</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Calls Today", value: stats.total, icon: Phone, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Completed", value: stats.completed, icon: PhoneIncoming, color: "text-green-600", bg: "bg-green-50" },
          { label: "Avg Duration", value: stats.avgDuration, icon: Clock, color: "text-purple-600", bg: "bg-purple-50" },
          { label: "Missed", value: stats.missed, icon: PhoneMissed, color: "text-red-600", bg: "bg-red-50" },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.bg}`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search calls..." className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="missed">Missed</SelectItem>
            <SelectItem value="voicemail">Voicemail</SelectItem>
            <SelectItem value="transferred">Transferred</SelectItem>
          </SelectContent>
        </Select>
        <Select value={directionFilter} onValueChange={setDirectionFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="inbound">Inbound</SelectItem>
            <SelectItem value="outbound">Outbound</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Empty state */}
      {filteredCalls.length === 0 && (
        <Card className="p-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <Phone className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">No calls found</h3>
          <p className="mt-1 text-sm text-gray-500">Try adjusting your search or filters</p>
        </Card>
      )}

      {/* Call list */}
      <div className="space-y-3">
        <AnimatePresence>
          {filteredCalls.map((call) => {
            const s = statusConfig[call.status] || statusConfig.completed;
            const isExpanded = expandedCall === call.id;

            return (
              <motion.div key={call.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <Card className="overflow-hidden">
                  <button onClick={() => setExpandedCall(isExpanded ? null : call.id)} className="w-full p-4 text-left transition-colors hover:bg-gray-50">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <Avatar className="h-10 w-10 flex-shrink-0">
                        <div className={`flex h-full w-full items-center justify-center text-sm font-medium ${s.bg} ${s.color}`}>
                          {call.callerName === "Unknown" ? <User className="h-5 w-5" /> : call.callerName.charAt(0)}
                        </div>
                      </Avatar>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900 truncate">{call.callerName}</span>
                          {call.callerCompany && <span className="text-sm text-gray-400 truncate">· {call.callerCompany}</span>}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-sm text-gray-500">
                          <span>{call.callerPhone}</span>
                          <span>·</span>
                          <span className="truncate">{call.aiSummary.slice(0, 60)}...</span>
                        </div>
                      </div>

                      {/* Meta */}
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <Badge variant="outline" className={`${s.bg} ${s.color} border-0 text-xs`}>
                          {call.aiHandled && <AlertCircle className="mr-1 h-3 w-3" />}
                          {s.label}
                        </Badge>
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                          <span>{call.timestamp}</span>
                          <span>·</span>
                          <span>{call.duration}</span>
                        </div>
                      </div>

                      {/* Chevron */}
                      <ChevronRight className={`h-5 w-5 flex-shrink-0 text-gray-400 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                    </div>

                    {/* Tags */}
                    {call.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2 ml-14">
                        {call.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs capitalize">
                            {tag.replace(/_/g, " ")}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </button>

                  {/* Expanded transcript */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                        <Separator />
                        <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
                          {/* Actions */}
                          <div className="flex items-center gap-2 pb-2">
                            {call.recordingUrl && (
                              <Button variant="outline" size="sm" className="gap-1.5">
                                <Play className="h-3.5 w-3.5" />
                                Play Recording
                              </Button>
                            )}
                            <Button variant="outline" size="sm" className="gap-1.5">
                              <Download className="h-3.5 w-3.5" />
                              Export
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>Create Lead</DropdownMenuItem>
                                <DropdownMenuItem>Schedule Follow-up</DropdownMenuItem>
                                <DropdownMenuItem>Mark as Spam</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          {/* Transcript messages */}
                          {call.transcript.length > 0 ? (
                            <div className="space-y-3">
                              {call.transcript.map((msg, i) => (
                                <div key={i} className={`flex gap-3 ${msg.role === "ai" ? "flex-row" : "flex-row-reverse"}`}>
                                  <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-medium ${msg.role === "ai" ? "bg-blue-100 text-blue-700" : msg.role === "system" ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-700"}`}>
                                    {msg.role === "ai" ? "AI" : msg.role === "system" ? "SYS" : <User className="h-4 w-4" />}
                                  </div>
                                  <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${msg.role === "ai" ? "bg-blue-50 text-gray-800" : msg.role === "system" ? "bg-amber-50 text-amber-800" : "bg-gray-100 text-gray-800"}`}>
                                    <p>{msg.text}</p>
                                    <p className="mt-1 text-xs text-gray-400">{Math.floor(msg.timestamp / 60)}:{String(msg.timestamp % 60).padStart(2, "0")}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-center text-sm text-gray-400 py-4">No transcript available for this call.</p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
