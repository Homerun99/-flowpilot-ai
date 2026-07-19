"use client";

import { useState } from "react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  MoreHorizontal,
  Video,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// ─── Mock Data ───────────────────────────────────────────────────────────────

const STATUSES = ["scheduled", "confirmed", "completed", "cancelled", "no-show"] as const;
type AppointmentStatus = (typeof STATUSES)[number];

interface Appointment {
  id: string;
  title: string;
  client: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  duration: number;
  type: "video" | "in-person" | "phone";
  status: AppointmentStatus;
  notes: string;
}

const mockAppointments: Appointment[] = [
  { id: "A-001", title: "Demo - Scale Plan", client: "Sarah Johnson", email: "sarah@abccorp.com", phone: "(555) 123-4567", date: "2026-07-14", time: "10:00 AM", duration: 45, type: "video", status: "confirmed", notes: "Show full platform demo focusing on lead automation." },
  { id: "A-002", title: "Onboarding Session", client: "Michael Chen", email: "mchen@buildit.com", phone: "(555) 234-5678", date: "2026-07-14", time: "2:00 PM", duration: 60, type: "video", status: "scheduled", notes: "First onboarding session for new Growth plan customer." },
  { id: "A-003", title: "Discovery Call", client: "Emily Rodriguez", email: "emily@premierhomes.com", phone: "(555) 345-6789", date: "2026-07-15", time: "11:30 AM", duration: 30, type: "phone", status: "confirmed", notes: "Qualify lead and understand needs for real estate automation." },
  { id: "A-004", title: "Proposal Review", client: "James Wilson", email: "jwilson@wilsonlaw.com", phone: "(555) 456-7890", date: "2026-07-16", time: "9:00 AM", duration: 45, type: "video", status: "scheduled", notes: "Review Growth plan proposal and answer questions." },
  { id: "A-005", title: "Quarterly Review", client: "Lisa Thompson", email: "lisa@thompsonroofing.com", phone: "(555) 567-8901", date: "2026-07-12", time: "1:00 PM", duration: 60, type: "in-person", status: "completed", notes: "Q3 review - went well. Discussed expanding to 15 AI employees." },
  { id: "A-006", title: "Follow-up Meeting", client: "David Kim", email: "david@kimlaw.com", phone: "(555) 678-9012", date: "2026-07-10", time: "3:00 PM", duration: 30, type: "phone", status: "cancelled", notes: "Cancelled - client decided not to proceed." },
  { id: "A-007", title: "Technical Setup", client: "Amanda Foster", email: "amanda@greenfieldmed.com", phone: "(555) 789-0123", date: "2026-07-17", time: "10:30 AM", duration: 90, type: "video", status: "scheduled", notes: "Set up patient scheduling automation and integration." },
  { id: "A-008", title: "Strategy Session", client: "Robert Martinez", email: "rob@martinezmarketing.com", phone: "(555) 890-1234", date: "2026-07-18", time: "2:00 PM", duration: 45, type: "video", status: "scheduled", notes: "Discuss proposal automation workflows for marketing agency." },
];

const statusColors: Record<AppointmentStatus, string> = {
  scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  confirmed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  "no-show": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
};

const typeIcons = {
  video: Video,
  "in-person": MapPin,
  phone: Phone,
};

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

// ─── Month Calendar ──────────────────────────────────────────────────────────

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function CalendarGrid({
  appointments,
  onSelectDate,
  selectedDate,
}: {
  appointments: Appointment[];
  onSelectDate: (date: string) => void;
  selectedDate: string | null;
}) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const monthName = new Date(year, month).toLocaleString("default", { month: "long", year: "numeric" });

  const prevMonth = () => {
    if (month === 0) { setYear(year - 1); setMonth(11); }
    else { setMonth(month - 1); }
  };

  const nextMonth = () => {
    if (month === 11) { setYear(year + 1); setMonth(0); }
    else { setMonth(month + 1); }
  };

  const getApptsForDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return appointments.filter((a) => a.date === dateStr);
  };

  const cells = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push(<div key={`empty-${i}`} className="h-24 rounded-lg border border-transparent" />);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayAppts = getApptsForDay(day);
    const isToday =
      day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    const isSelected = selectedDate === dateStr;

    cells.push(
      <button
        key={day}
        onClick={() => onSelectDate(dateStr)}
        className={`h-24 rounded-lg border p-1.5 text-left text-xs transition-all hover:bg-muted/50 ${
          isSelected
            ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
            : isToday
              ? "border-primary/30 bg-primary/[0.03]"
              : "border-border"
        }`}
      >
        <span
          className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium ${
            isToday ? "bg-primary text-primary-foreground" : "text-foreground"
          }`}
        >
          {day}
        </span>
        <div className="mt-1 space-y-0.5">
          {dayAppts.slice(0, 2).map((appt) => (
            <div
              key={appt.id}
              className={`truncate rounded px-1 py-0.5 text-[10px] font-medium ${
                appt.status === "completed"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                  : appt.status === "cancelled" || appt.status === "no-show"
                    ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400"
              }`}
            >
              {appt.time} {appt.title}
            </div>
          ))}
          {dayAppts.length > 2 && (
            <span className="px-1 text-[10px] text-muted-foreground">
              +{dayAppts.length - 2} more
            </span>
          )}
        </div>
      </button>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Button variant="ghost" size="icon-sm" onClick={prevMonth}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h3 className="text-base font-semibold text-foreground">{monthName}</h3>
        <Button variant="ghost" size="icon-sm" onClick={nextMonth}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-px">
        {DAYS.map((d) => (
          <div key={d} className="px-1.5 py-2 text-center text-xs font-medium text-muted-foreground">
            {d}
          </div>
        ))}
        {cells}
      </div>
    </div>
  );
}

// ─── Book Appointment Dialog ─────────────────────────────────────────────────

function BookAppointmentDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book Appointment</DialogTitle>
          <DialogDescription>
            Schedule a new appointment with a client or lead.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Title</label>
            <Input placeholder="e.g. Demo Call, Onboarding Session" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Client Name</label>
              <Input placeholder="Full name" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Client Email</label>
              <Input placeholder="email@example.com" type="email" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Date</label>
              <Input type="date" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Time</label>
              <Input type="time" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Duration</label>
              <Select>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Type</label>
              <Select>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Video Call</SelectItem>
                  <SelectItem value="in-person">In Person</SelectItem>
                  <SelectItem value="phone">Phone Call</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Notes</label>
            <textarea
              className="h-20 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="Any notes or agenda..."
            />
          </div>
        </div>
        <DialogFooter showCloseButton>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onOpenChange(false)}>Book Appointment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AppointmentsPage() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [bookDialogOpen, setBookDialogOpen] = useState(false);

  const filteredAppointments = selectedDate
    ? mockAppointments.filter((a) => a.date === selectedDate)
    : mockAppointments;

  const upcomingAppointments = mockAppointments
    .filter((a) => a.status === "scheduled" || a.status === "confirmed")
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .slice(0, 5);

  return (
    <div>
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Appointments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage scheduled appointments and bookings.
          </p>
        </div>
        <Button onClick={() => setBookDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Book Appointment
        </Button>
      </div>

      {/* Calendar + Appointments */}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* Calendar */}
        <Card>
          <CardHeader>
            <CardTitle>Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <CalendarGrid
              appointments={mockAppointments}
              onSelectDate={setSelectedDate}
              selectedDate={selectedDate}
            />
          </CardContent>
        </Card>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Appointments for selected date */}
          <Card>
            <CardHeader>
              <CardTitle>
                {selectedDate
                  ? new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
                  : "All Appointments"}
              </CardTitle>
              <CardDescription>
                {filteredAppointments.length} appointment{filteredAppointments.length !== 1 && "s"}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {filteredAppointments.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-muted-foreground">
                  No appointments for this date.
                </div>
              ) : (
                <div className="divide-y">
                  {filteredAppointments.map((appt) => {
                    const TypeIcon = typeIcons[appt.type];
                    return (
                      <div key={appt.id} className="px-6 py-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-foreground">{appt.title}</span>
                              <Badge className={statusColors[appt.status]}>
                                {appt.status.charAt(0).toUpperCase() + appt.status.slice(1).replace("-", " ")}
                              </Badge>
                            </div>
                            <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {appt.time} ({appt.duration} min)
                              </span>
                              <span className="flex items-center gap-1">
                                <TypeIcon className="h-3 w-3" />
                                {appt.type === "video" ? "Video" : appt.type === "in-person" ? "In Person" : "Phone"}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                              <User className="h-3 w-3" />
                              {appt.client}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Appointments */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming</CardTitle>
              <CardDescription>Next scheduled appointments</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {upcomingAppointments.map((appt) => (
                  <div key={appt.id} className="flex items-center gap-3 px-6 py-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Calendar className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{appt.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(appt.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })} at {appt.time} &middot; {appt.client}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Book Appointment Dialog */}
      <BookAppointmentDialog open={bookDialogOpen} onOpenChange={setBookDialogOpen} />
    </div>
  );
}