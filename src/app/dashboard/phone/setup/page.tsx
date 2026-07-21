"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Phone,
  Clock,
  MessageSquare,
  Settings2,
  Copy,
  Check,
  Play,
  PhoneCall,
  PhoneOff,
  Mic,
  Volume2,
  Save,
  RotateCcw,
  Zap,
  Globe,
  Sun,
  Moon,
  ChevronDown,
  AlertCircle,
} from "lucide-react";

const VOICES = [
  { id: "alloy", name: "Alloy", description: "Neutral and balanced" },
  { id: "echo", name: "Echo", description: "Warm and natural" },
  { id: "fable", name: "Fable", description: "Expressive and British" },
  { id: "onyx", name: "Onyx", description: "Deep and authoritative" },
  { id: "nova", name: "Nova", description: "Friendly and energetic" },
  { id: "shimmer", name: "Shimmer", description: "Clear and professional" },
];

const LANGUAGES = [
  { id: "en", name: "English" },
  { id: "es", name: "Spanish" },
  { id: "fr", name: "French" },
];

type TestCallState = "idle" | "calling" | "connected" | "completed";

export default function PhoneSetupPage() {
  const [active, setActive] = useState(true);
  const [phoneNumber] = useState("+1 (555) 012-3456");
  const [voice, setVoice] = useState("nova");
  const [language, setLanguage] = useState("en");
  const [businessName, setBusinessName] = useState("FlowPilot Demo");
  const [welcomeMessage, setWelcomeMessage] = useState("Thank you for calling {business}. This is {ai_name}, how can I help you today?");
  const [voicemailMessage, setVoicemailMessage] = useState("Sorry we missed your call! {business} is currently closed. Please leave your name and number and we'll get back to you right away.");
  const [recording, setRecording] = useState(true);
  const [transcription, setTranscription] = useState(true);
  const [autoSMS, setAutoSMS] = useState(true);
  const [maxDuration, setMaxDuration] = useState("15");
  const [copied, setCopied] = useState(false);
  const [testCallState, setTestCallState] = useState<TestCallState>("idle");
  const [testCallOpen, setTestCallOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Business hours
  const [hours, setHours] = useState([
    { day: "Monday", open: "09:00", close: "17:00", enabled: true },
    { day: "Tuesday", open: "09:00", close: "17:00", enabled: true },
    { day: "Wednesday", open: "09:00", close: "17:00", enabled: true },
    { day: "Thursday", open: "09:00", close: "17:00", enabled: true },
    { day: "Friday", open: "09:00", close: "17:00", enabled: true },
    { day: "Saturday", open: "10:00", close: "14:00", enabled: false },
    { day: "Sunday", open: "10:00", close: "14:00", enabled: false },
  ]);

  const isBusinessHours = () => {
    const now = new Date();
    const day = now.toLocaleDateString("en-US", { weekday: "long" });
    const hour = now.getHours();
    const today = hours.find((h) => h.day === day);
    if (!today || !today.enabled) return false;
    const openH = parseInt(today.open.split(":")[0]);
    const closeH = parseInt(today.close.split(":")[0]);
    return hour >= openH && hour < closeH;
  };

  const handleTestCall = async () => {
    setTestCallOpen(true);
    setTestCallState("calling");
    await new Promise((r) => setTimeout(r, 2000));
    setTestCallState("connected");
    await new Promise((r) => setTimeout(r, 4000));
    setTestCallState("completed");
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1000));
    setSaving(false);
    setHasChanges(false);
  };

  const copyPhone = () => {
    navigator.clipboard.writeText(phoneNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header with status */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Phone Setup</h1>
          <p className="text-sm text-gray-500">Configure your AI phone receptionist</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${isBusinessHours() ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
            <div className={`h-2 w-2 rounded-full ${isBusinessHours() ? "bg-green-500" : "bg-amber-500"}`} />
            {isBusinessHours() ? "Business Hours" : "After Hours"}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">{active ? "Active" : "Offline"}</span>
            <Switch checked={active} onCheckedChange={setActive} />
          </div>
        </div>
      </div>

      {/* Phone number */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
              <Phone className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Phone Number</p>
              <p className="text-lg font-semibold text-gray-900">{phoneNumber}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={copyPhone} className="gap-1.5">
            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general" className="gap-2">
            <Settings2 className="h-4 w-4" /> General
          </TabsTrigger>
          <TabsTrigger value="hours" className="gap-2">
            <Clock className="h-4 w-4" /> Business Hours
          </TabsTrigger>
          <TabsTrigger value="greetings" className="gap-2">
            <MessageSquare className="h-4 w-4" /> Greetings
          </TabsTrigger>
          <TabsTrigger value="advanced" className="gap-2">
            <Zap className="h-4 w-4" /> Advanced
          </TabsTrigger>
        </TabsList>

        {/* General Tab */}
        <TabsContent value="general" className="mt-4 space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Business Name</label>
              <Input value={businessName} onChange={(e) => { setBusinessName(e.target.value); setHasChanges(true); }} placeholder="Your business name" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">AI Voice</label>
              <Select value={voice} onValueChange={(v) => { setVoice(v); setHasChanges(true); }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VOICES.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      <div className="flex items-center gap-2">
                        <Volume2 className="h-4 w-4" />
                        <span>{v.name}</span>
                        <span className="text-xs text-gray-400">- {v.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Language</label>
              <Select value={language} onValueChange={(v) => { setLanguage(v); setHasChanges(true); }}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        {l.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="pt-2">
              <Button onClick={handleTestCall} className="gap-2" variant="secondary">
                <PhoneCall className="h-4 w-4" />
                Make Test Call
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Business Hours Tab */}
        <TabsContent value="hours" className="mt-4 space-y-4">
          <Card className="p-6">
            <p className="text-sm text-gray-500 mb-4">Set the hours when your AI receptionist is active. Calls outside these hours go to voicemail.</p>
            <div className="space-y-3">
              {hours.map((h, i) => (
                <div key={h.day} className="flex items-center gap-4 rounded-lg border p-3">
                  <Switch checked={h.enabled} onValueChange={(v) => { const nh = [...hours]; nh[i].enabled = v; setHours(nh); setHasChanges(true); }} />
                  <span className="w-24 text-sm font-medium text-gray-700">{h.day}</span>
                  {h.enabled ? (
                    <div className="flex items-center gap-2">
                      <Select value={h.open} onValueChange={(v) => { const nh = [...hours]; nh[i].open = v; setHours(nh); setHasChanges(true); }}>
                        <SelectTrigger className="w-[100px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 24 }, (_, j) => `${String(j).padStart(2, "0")}:00`).map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <span className="text-gray-400">to</span>
                      <Select value={h.close} onValueChange={(v) => { const nh = [...hours]; nh[i].close = v; setHours(nh); setHasChanges(true); }}>
                        <SelectTrigger className="w-[100px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 24 }, (_, j) => `${String(j).padStart(2, "0")}:00`).map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">Closed</span>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* Greetings Tab */}
        <TabsContent value="greetings" className="mt-4 space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Welcome Message</label>
              <p className="text-xs text-gray-400 mb-2">Played when the AI answers an incoming call during business hours.</p>
              <Textarea value={welcomeMessage} onChange={(e) => { setWelcomeMessage(e.target.value); setHasChanges(true); }} rows={3} />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {["{business}", "{ai_name}", "{hours}"].map((v) => (
                  <button key={v} onClick={() => { setWelcomeMessage((p) => p + " " + v); setHasChanges(true); }} className="rounded-full border bg-gray-50 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-100">
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <Separator />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Voicemail Message</label>
              <p className="text-xs text-gray-400 mb-2">Played when someone calls outside business hours or doesn't reach anyone.</p>
              <Textarea value={voicemailMessage} onChange={(e) => { setVoicemailMessage(e.target.value); setHasChanges(true); }} rows={3} />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Play className="h-3.5 w-3.5" /> Preview Welcome
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Play className="h-3.5 w-3.5" /> Preview Voicemail
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Advanced Tab */}
        <TabsContent value="advanced" className="mt-4 space-y-4">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Call Recording</p>
                <p className="text-xs text-gray-500">Record calls for quality and training purposes</p>
              </div>
              <Switch checked={recording} onCheckedChange={(v) => { setRecording(v); setHasChanges(true); }} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Transcription</p>
                <p className="text-xs text-gray-500">Transcribe calls to text for search and review</p>
              </div>
              <Switch checked={transcription} onCheckedChange={(v) => { setTranscription(v); setHasChanges(true); }} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Auto Follow-up SMS</p>
                <p className="text-xs text-gray-500">Send automatic text follow-ups after missed calls</p>
              </div>
              <Switch checked={autoSMS} onCheckedChange={(v) => { setAutoSMS(v); setHasChanges(true); }} />
            </div>
            <Separator />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Max Call Duration</label>
              <p className="text-xs text-gray-500 mb-2">Maximum length of a call before it auto-ends (minutes)</p>
              <Select value={maxDuration} onValueChange={(v) => { setMaxDuration(v); setHasChanges(true); }}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["5", "10", "15", "20", "30", "60"].map((t) => (
                    <SelectItem key={t} value={t}>{t} minutes</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save bar */}
      <AnimatePresence>
        {hasChanges && (
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
            <Card className="px-6 py-4 shadow-xl border-gray-200 flex items-center gap-4">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <span className="text-sm text-gray-700">You have unsaved changes</span>
              <Button variant="outline" size="sm" onClick={() => setHasChanges(false)} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
                {saving ? <span className="animate-spin">⏳</span> : <Save className="h-3.5 w-3.5" />}
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Test call dialog */}
      <Dialog open={testCallOpen} onOpenChange={setTestCallOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Test Call</DialogTitle>
            <DialogDescription>Testing your AI phone receptionist with a simulated call</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <AnimatePresence mode="wait">
              {testCallState === "calling" && (
                <motion.div key="calling" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center space-y-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
                    <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 1.5 }} className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                      <PhoneCall className="h-6 w-6 text-blue-600" />
                    </motion.div>
                  </div>
                  <p className="text-lg font-medium text-gray-900">Calling your AI receptionist...</p>
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <motion.div key={i} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }} className="h-2 w-2 rounded-full bg-blue-500" />
                    ))}
                  </div>
                </motion.div>
              )}
              {testCallState === "connected" && (
                <motion.div key="connected" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center space-y-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
                    <Mic className="h-8 w-8 text-green-600" />
                  </div>
                  <p className="text-lg font-medium text-gray-900">Connected!</p>
                  <div className="flex items-end gap-0.5 h-12">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <motion.div key={i} animate={{ height: [8, Math.random() * 32 + 8, 8] }} transition={{ repeat: Infinity, duration: 0.8 + Math.random() * 0.5, delay: i * 0.1 }} className="w-1.5 rounded-full bg-green-400" />
                    ))}
                  </div>
                </motion.div>
              )}
              {testCallState === "completed" && (
                <motion.div key="completed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center space-y-4">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }} className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                    <Check className="h-8 w-8 text-green-600" />
                  </motion.div>
                  <p className="text-lg font-medium text-gray-900">Test call completed!</p>
                  <p className="text-sm text-gray-500">Your AI receptionist answered and handled the call successfully.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="flex justify-center">
            <Button onClick={() => setTestCallOpen(false)} variant={testCallState === "completed" ? "default" : "outline"}>
              {testCallState === "completed" ? "Done" : "Cancel"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
