"use client";

import { useState } from "react";
import {
  Phone,
  PhoneForwarded,
  Clock,
  MessageSquare,
  Play,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  RefreshCw,
  PhoneCall,
  PhoneOff,
  Settings2,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { cn } from "@/lib/utils";

// ─── Mock Data ───────────────────────────────────────────────────────────────

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

interface BusinessHour {
  day: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

const defaultBusinessHours: BusinessHour[] = [
  { day: "Monday", enabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "Tuesday", enabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "Wednesday", enabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "Thursday", enabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "Friday", enabled: true, startTime: "09:00", endTime: "17:00" },
  { day: "Saturday", enabled: false, startTime: "10:00", endTime: "15:00" },
  { day: "Sunday", enabled: false, startTime: "10:00", endTime: "15:00" },
];

const timeSlots = [];
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m += 30) {
    const hour = h.toString().padStart(2, "0");
    const min = m.toString().padStart(2, "0");
    timeSlots.push(`${hour}:${min}`);
  }
}

// ─── Phone Number Section ────────────────────────────────────────────────────

function PhoneNumberSection() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [purchasing, setPurchasing] = useState(false);
  const [purchasedNumber, setPurchasedNumber] = useState<string | null>(null);
  const [buyDialogOpen, setBuyDialogOpen] = useState(false);
  const [selectedAreaCode, setSelectedAreaCode] = useState("");
  const [availableNumbers] = useState([
    "+1 (415) 555-0123",
    "+1 (415) 555-0145",
    "+1 (415) 555-0178",
    "+1 (628) 555-0201",
    "+1 (650) 555-0342",
    "+1 (408) 555-0489",
  ]);

  const handleBuyNumber = (number: string) => {
    setPurchasing(true);
    // Simulate API call
    setTimeout(() => {
      setPurchasedNumber(number);
      setPhoneNumber(number);
      setPurchasing(false);
      setBuyDialogOpen(false);
    }, 1500);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="h-5 w-5 text-indigo-500" />
          Phone Number
        </CardTitle>
        <CardDescription>
          Configure your AI phone receptionist number. Purchase a new number or
          use an existing one.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {purchasedNumber ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                  Active Number
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-900 dark:text-emerald-200">
                  {purchasedNumber}
                </p>
              </div>
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                <Check className="mr-1 h-3 w-3" />
                Active
              </Badge>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-muted-foreground/30 p-6 text-center">
            <Phone className="mx-auto h-10 w-10 text-muted-foreground/40" />
            <h3 className="mt-3 text-sm font-semibold text-foreground">
              No phone number configured
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Purchase a new number or connect an existing one to get started.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <Dialog open={buyDialogOpen} onOpenChange={setBuyDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Buy Number
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Purchase a Phone Number</DialogTitle>
                    <DialogDescription>
                      Select a phone number for your AI receptionist. Numbers
                      are provisioned via Twilio.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>Area Code (optional)</Label>
                      <Input
                        placeholder="e.g. 415"
                        value={selectedAreaCode}
                        onChange={(e) => setSelectedAreaCode(e.target.value)}
                        className="mt-1.5"
                        maxLength={3}
                      />
                    </div>
                    <div>
                      <Label className="mb-2 block">Available Numbers</Label>
                      <div className="max-h-48 space-y-1 overflow-y-auto">
                        {availableNumbers
                          .filter(
                            (n) =>
                              !selectedAreaCode ||
                              n.includes(selectedAreaCode)
                          )
                          .map((number) => (
                            <button
                              key={number}
                              onClick={() => handleBuyNumber(number)}
                              disabled={purchasing}
                              className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors hover:border-primary/50 hover:bg-muted/50"
                            >
                              <span className="font-mono font-medium">
                                {number}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                $1.00/mo
                              </span>
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setBuyDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button variant="outline">Connect Existing</Button>
            </div>
          </div>
        )}

        {purchasedNumber && (
          <>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Enter existing number to forward..."
                value={phoneNumber !== purchasedNumber ? phoneNumber : ""}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBuyDialogOpen(true)}
              >
                <RefreshCw className="mr-1 h-3.5 w-3.5" />
                Change
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Call Forwarding Section ──────────────────────────────────────────────────

function CallForwardingSection() {
  const [forwardingEnabled, setForwardingEnabled] = useState(false);
  const [forwardNumbers, setForwardNumbers] = useState<string[]>([]);
  const [newForwardNumber, setNewForwardNumber] = useState("");
  const [forwardAfterRings, setForwardAfterRings] = useState("4");

  const addForwardNumber = () => {
    if (newForwardNumber && !forwardNumbers.includes(newForwardNumber)) {
      setForwardNumbers([...forwardNumbers, newForwardNumber]);
      setNewForwardNumber("");
    }
  };

  const removeForwardNumber = (num: string) => {
    setForwardNumbers(forwardNumbers.filter((n) => n !== num));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PhoneForwarded className="h-5 w-5 text-indigo-500" />
          Call Forwarding
        </CardTitle>
        <CardDescription>
          Forward calls to human team members when the AI can&apos;t handle the
          request.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div>
            <p className="text-sm font-medium text-foreground">
              Enable Call Forwarding
            </p>
            <p className="text-xs text-muted-foreground">
              Route calls to a human when needed
            </p>
          </div>
          <Switch
            checked={forwardingEnabled}
            onCheckedChange={setForwardingEnabled}
          />
        </div>

        {forwardingEnabled && (
          <>
            <div>
              <Label>Forward After</Label>
              <Select
                value={forwardAfterRings}
                onValueChange={setForwardAfterRings}
              >
                <SelectTrigger className="mt-1.5 w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2 rings</SelectItem>
                  <SelectItem value="3">3 rings</SelectItem>
                  <SelectItem value="4">4 rings</SelectItem>
                  <SelectItem value="5">5 rings</SelectItem>
                  <SelectItem value="6">6 rings</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Forward To Numbers</Label>
              <div className="mt-1.5 space-y-2">
                {forwardNumbers.map((num) => (
                  <div
                    key={num}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <span className="font-mono text-sm">{num}</span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => removeForwardNumber(num)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="+1 (555) 000-0000"
                    value={newForwardNumber}
                    onChange={(e) => setNewForwardNumber(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && addForwardNumber()
                    }
                  />
                  <Button variant="outline" onClick={addForwardNumber}>
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Business Hours Section ───────────────────────────────────────────────────

function BusinessHoursSection() {
  const [hours, setHours] = useState<BusinessHour[]>(defaultBusinessHours);
  const [afterHoursMessage, setAfterHoursMessage] = useState(
    "We're currently closed. Our business hours are Monday-Friday, 9am-5pm. Please leave a message and we'll get back to you."
  );

  const toggleDay = (day: string) => {
    setHours(
      hours.map((h) => (h.day === day ? { ...h, enabled: !h.enabled } : h))
    );
  };

  const updateTime = (
    day: string,
    field: "startTime" | "endTime",
    value: string
  ) => {
    setHours(
      hours.map((h) => (h.day === day ? { ...h, [field]: value } : h))
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-indigo-500" />
          Business Hours
        </CardTitle>
        <CardDescription>
          Set when the AI receptionist should handle calls and when to play the
          after-hours message.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          {hours.map((hour) => (
            <div
              key={hour.day}
              className={cn(
                "flex items-center gap-4 rounded-lg border px-4 py-2.5 transition-colors",
                !hour.enabled && "opacity-50"
              )}
            >
              <Switch
                checked={hour.enabled}
                onCheckedChange={() => toggleDay(hour.day)}
                className="shrink-0"
              />
              <span className="w-24 text-sm font-medium">{hour.day}</span>
              {hour.enabled ? (
                <div className="flex items-center gap-2">
                  <Select
                    value={hour.startTime}
                    onValueChange={(v) => updateTime(hour.day, "startTime", v)}
                  >
                    <SelectTrigger className="w-[110px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {timeSlots.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">to</span>
                  <Select
                    value={hour.endTime}
                    onValueChange={(v) => updateTime(hour.day, "endTime", v)}
                  >
                    <SelectTrigger className="w-[110px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {timeSlots.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">Closed</span>
              )}
            </div>
          ))}
        </div>

        <Separator />

        <div>
          <Label>After-Hours Message</Label>
          <p className="text-xs text-muted-foreground mt-1">
            This message will be played to callers outside your business hours.
          </p>
          <Textarea
            value={afterHoursMessage}
            onChange={(e) => setAfterHoursMessage(e.target.value)}
            className="mt-2"
            rows={3}
          />
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Welcome Message Section ──────────────────────────────────────────────────

function WelcomeMessageSection() {
  const [greeting, setGreeting] = useState(
    "Thank you for calling {company}. This is FlowPilot's AI receptionist. How can I help you today?"
  );
  const [voice, setVoice] = useState("female-1");
  const [speakingRate, setSpeakingRate] = useState("normal");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-indigo-500" />
          Welcome Message &amp; Voice
        </CardTitle>
        <CardDescription>
          Customize the greeting callers hear and the AI voice settings.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Welcome Greeting</Label>
          <p className="text-xs text-muted-foreground mt-1">
            Use {"{company}"} to insert your company name automatically.
          </p>
          <Textarea
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            className="mt-2"
            rows={3}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Voice</Label>
            <Select value={voice} onValueChange={setVoice}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="female-1">Female - Professional</SelectItem>
                <SelectItem value="female-2">Female - Warm</SelectItem>
                <SelectItem value="male-1">Male - Professional</SelectItem>
                <SelectItem value="male-2">Male - Friendly</SelectItem>
                <SelectItem value="neutral-1">Neutral - Natural</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Speaking Rate</Label>
            <Select value={speakingRate} onValueChange={setSpeakingRate}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="slow">Slow</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="fast">Fast</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Test Call Section ────────────────────────────────────────────────────────

function TestCallSection() {
  const [testPhone, setTestPhone] = useState("");
  const [calling, setCalling] = useState(false);
  const [callResult, setCallResult] = useState<
    "success" | "error" | null
  >(null);

  const handleTestCall = () => {
    if (!testPhone) return;
    setCalling(true);
    setCallResult(null);
    // Simulate a test call
    setTimeout(() => {
      setCalling(false);
      setCallResult("success");
    }, 3000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PhoneCall className="h-5 w-5 text-indigo-500" />
          Test Call
        </CardTitle>
        <CardDescription>
          Place a test call to verify your phone setup is working correctly.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Your Phone Number</Label>
          <p className="text-xs text-muted-foreground mt-1">
            We&apos;ll call this number so you can test the AI receptionist.
          </p>
          <Input
            placeholder="+1 (555) 000-0000"
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            className="mt-2 max-w-sm"
          />
        </div>

        <Button
          onClick={handleTestCall}
          disabled={!testPhone || calling}
          className="gap-2"
        >
          {calling ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Calling...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Make Test Call
            </>
          )}
        </Button>

        {callResult === "success" && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
            <Check className="h-4 w-4" />
            Test call completed successfully! Check your phone.
          </div>
        )}

        {callResult === "error" && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle className="h-4 w-4" />
            Test call failed. Please check your phone number and try again.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Main Phone Settings Page ─────────────────────────────────────────────────

export default function PhoneSettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Phone Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure your AI phone receptionist — manage numbers, business hours,
          greetings, and call forwarding.
        </p>
      </div>

      <div className="space-y-6">
        <PhoneNumberSection />
        <CallForwardingSection />
        <BusinessHoursSection />
        <WelcomeMessageSection />
        <TestCallSection />
      </div>
    </div>
  );
}
