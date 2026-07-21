"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  Rocket,
  Building2,
  Bot,
  Zap,
  BookOpen,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Loader2,
} from "lucide-react";

// ── Mock Data ──────────────────────────────────────────────────────────

const INDUSTRIES = [
  { value: "real-estate", label: "Real Estate", icon: "🏠" },
  { value: "roofing-hvac", label: "Roofing / HVAC", icon: "🔧" },
  { value: "law", label: "Law Firm", icon: "⚖️" },
  { value: "medical", label: "Medical Office", icon: "🏥" },
  { value: "marketing", label: "Marketing Agency", icon: "📢" },
  { value: "other", label: "Other", icon: "📋" },
];

const PREBUILT_EMPLOYEES = [
  { id: "lead-qualifier", name: "Lead Qualifier", icon: "🎯", description: "Qualifies inbound leads, sends follow-ups, and scores prospects" },
  { id: "email-agent", name: "Email Response Agent", icon: "📧", description: "Handles email triage, drafts replies, and auto-responds" },
  { id: "invoice-clerk", name: "Invoice Clerk", icon: "💰", description: "Generates invoices, tracks payments, sends reminders" },
  { id: "scheduler", name: "Appointment Scheduler", icon: "📅", description: "Books appointments, sends confirmations, handles rescheduling" },
  { id: "proposal-writer", name: "Proposal Writer", icon: "📄", description: "Creates proposals, estimates, and quotes from templates" },
  { id: "support-agent", name: "Support Agent", icon: "🎧", description: "Answers FAQs, resolves common issues, escalates complex cases" },
  { id: "phone-receptionist", name: "Phone Receptionist", icon: "📞", description: "Answers incoming calls, books appointments, captures leads, and answers questions 24/7" },
];

const PREBUILT_AUTOMATIONS = [
  { id: "lead-followup", name: "New Lead Follow-Up", icon: "📨", description: "Auto-send welcome email and schedule follow-up on new lead capture" },
  { id: "invoice-reminder", name: "Invoice Reminder", icon: "⏰", description: "Send payment reminders for overdue invoices every Monday" },
  { id: "appointment-confirm", name: "Appointment Confirmation", icon: "✅", description: "Send booking confirmation and reminder 24h before" },
  { id: "email-triage", name: "Email Triage", icon: "📬", description: "Auto-categorize incoming emails by urgency and type" },
  { id: "proposal-followup", name: "Proposal Follow-Up", icon: "📎", description: "Follow up on sent proposals after 3 days of no response" },
];

const INDUSTRY_DOCUMENTS: Record<string, { name: string; content: string }[]> = {
  "real-estate": [
    { name: "Real Estate FAQ", content: "Common questions about property listings, showings, and offers." },
    { name: "Listing Process", content: "Step-by-step guide for listing a property with our agency." },
  ],
  "roofing-hvac": [
    { name: "Service FAQ", content: "Common questions about roofing, HVAC installation, and repair services." },
    { name: "Estimate Process", content: "How we calculate estimates for roofing and HVAC projects." },
  ],
  "law": [
    { name: "Legal FAQ", content: "Common questions about legal services, consultations, and billing." },
    { name: "Intake Process", content: "Client intake process for new legal cases." },
  ],
  "medical": [
    { name: "Patient FAQ", content: "Common questions about appointments, insurance, and medical records." },
    { name: "New Patient Guide", content: "How to register as a new patient and what to bring." },
  ],
  "marketing": [
    { name: "Marketing FAQ", content: "Common questions about marketing services, campaigns, and reporting." },
    { name: "Onboarding Guide", content: "How we onboard new marketing clients." },
  ],
  "other": [
    { name: "General FAQ", content: "Frequently asked questions about our services." },
    { name: "Getting Started", content: "Quick start guide for new clients." },
  ],
};

// ── Steps Config ───────────────────────────────────────────────────────

const STEPS = [
  { id: "info", label: "Client Info", icon: Building2 },
  { id: "employees", label: "AI Employees", icon: Bot },
  { id: "automations", label: "Automations", icon: Zap },
  { id: "knowledge", label: "Knowledge", icon: BookOpen },
  { id: "review", label: "Review & Create", icon: Rocket },
];

// ── Component ──────────────────────────────────────────────────────────

export default function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);

  // Step 1: Client Info
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  // Step 2: AI Employees
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);

  // Step 3: Automations
  const [selectedAutomations, setSelectedAutomations] = useState<string[]>([]);

  // Step 4: Knowledge
  const [useIndustryDocs, setUseIndustryDocs] = useState(true);

  const totalSteps = STEPS.length;
  const isLastStep = step === totalSteps - 1;
  const isFirstStep = step === 0;

  function toggleEmployee(id: string) {
    setSelectedEmployees((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  }

  function toggleAutomation(id: string) {
    setSelectedAutomations((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  }

  function canProceed(): boolean {
    switch (step) {
      case 0: return companyName.trim().length > 0 && industry.length > 0;
      case 1: return selectedEmployees.length > 0;
      case 2: return true; // automations are optional
      case 3: return true; // knowledge is optional
      default: return true;
    }
  }

  async function handleCreate() {
    setSubmitting(true);
    try {
      // Simulate API call to create workspace, AI employees, automations, knowledge
      await new Promise((resolve) => setTimeout(resolve, 1500));
      setCreated(true);
    } catch (e) {
      console.error("Failed to create workspace:", e);
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Workspace Created! 🎉</h1>
          <p className="mt-3 text-gray-600">
            {companyName}&apos;s workspace is ready with {selectedEmployees.length} AI employee{selectedEmployees.length !== 1 ? "s" : ""} and {selectedAutomations.length} automation{selectedAutomations.length !== 1 ? "s" : ""}.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Button onClick={() => router.push("/dashboard")} className="gap-2">
              Go to Dashboard
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Client Onboarding</h1>
        <p className="mt-1 text-gray-600">
          Set up a new client workspace in minutes. Perfect for concierge calls.
        </p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = i === step;
            const isComplete = i < step;
            return (
              <div key={s.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all",
                      isComplete && "border-green-500 bg-green-50",
                      isActive && "border-blue-500 bg-blue-50 shadow-sm",
                      !isActive && !isComplete && "border-gray-200 bg-white"
                    )}
                  >
                    {isComplete ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : (
                      <Icon className={cn("h-5 w-5", isActive ? "text-blue-600" : "text-gray-400")} />
                    )}
                  </div>
                  <span className={cn("mt-1.5 text-xs font-medium", isActive ? "text-blue-600" : isComplete ? "text-green-600" : "text-gray-400")}>
                    {s.label}
                  </span>
                </div>
                {i < totalSteps - 1 && (
                  <div className={cn("mx-2 h-0.5 w-12 sm:w-20 lg:w-28", i < step ? "bg-green-500" : "bg-gray-200")} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="rounded-2xl border border-gray-100 bg-white p-8">
        {/* Step 1: Client Info */}
        {step === 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Client Information</h2>
            <p className="mt-1 text-sm text-gray-500">Enter the details of the client you&apos;re onboarding.</p>
            <div className="mt-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Company Name *</label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. ABC Realty Group" className="text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Industry *</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {INDUSTRIES.map((ind) => (
                    <button
                      key={ind.value}
                      onClick={() => setIndustry(ind.value)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all",
                        industry === ind.value
                          ? "border-blue-200 bg-blue-50 text-blue-700"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                      )}
                    >
                      <span className="text-lg">{ind.icon}</span>
                      {ind.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Contact Email</label>
                  <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="client@company.com" className="text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Contact Phone</label>
                  <Input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="(555) 123-4567" className="text-sm" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: AI Employees */}
        {step === 1 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Select AI Employees</h2>
            <p className="mt-1 text-sm text-gray-500">Choose which AI employees to clone into this workspace.</p>
            <div className="mt-6 space-y-2">
              {PREBUILT_EMPLOYEES.map((emp) => {
                const selected = selectedEmployees.includes(emp.id);
                return (
                  <button
                    key={emp.id}
                    onClick={() => toggleEmployee(emp.id)}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left transition-all",
                      selected
                        ? "border-blue-200 bg-blue-50"
                        : "border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50"
                    )}
                  >
                    <Checkbox checked={selected} className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600" />
                    <span className="text-2xl">{emp.icon}</span>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{emp.name}</div>
                      <div className="text-sm text-gray-500">{emp.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Automations */}
        {step === 2 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Select Automations</h2>
            <p className="mt-1 text-sm text-gray-500">Choose pre-built automations to activate. (Optional)</p>
            <div className="mt-6 space-y-2">
              {PREBUILT_AUTOMATIONS.map((auto) => {
                const selected = selectedAutomations.includes(auto.id);
                return (
                  <button
                    key={auto.id}
                    onClick={() => toggleAutomation(auto.id)}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left transition-all",
                      selected
                        ? "border-amber-200 bg-amber-50"
                        : "border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50"
                    )}
                  >
                    <Checkbox checked={selected} className="data-[state=checked]:bg-amber-600 data-[state=checked]:border-amber-600" />
                    <span className="text-2xl">{auto.icon}</span>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{auto.name}</div>
                      <div className="text-sm text-gray-500">{auto.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 4: Knowledge */}
        {step === 3 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Knowledge Base Setup</h2>
            <p className="mt-1 text-sm text-gray-500">Pre-populate your AI employees with industry knowledge.</p>
            <div className="mt-6 space-y-4">
              <button
                onClick={() => setUseIndustryDocs(true)}
                className={cn(
                  "flex w-full items-center gap-4 rounded-xl border px-4 py-4 text-left transition-all",
                  useIndustryDocs
                    ? "border-green-200 bg-green-50"
                    : "border-gray-100 bg-white hover:border-gray-200"
                )}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
                  <BookOpen className="h-5 w-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900">Use Industry Defaults</div>
                  <div className="text-sm text-gray-500">
                    Pre-populate with {INDUSTRY_DOCUMENTS[industry]?.length || 2} industry-specific documents
                  </div>
                </div>
                <div className={cn("h-5 w-5 rounded-full border-2 flex items-center justify-center", useIndustryDocs ? "border-green-500 bg-green-500" : "border-gray-300")}>
                  {useIndustryDocs && <CheckCircle2 className="h-3.5 w-3.5 text-white" />}
                </div>
              </button>
              <button
                onClick={() => setUseIndustryDocs(false)}
                className={cn(
                  "flex w-full items-center gap-4 rounded-xl border px-4 py-4 text-left transition-all",
                  !useIndustryDocs
                    ? "border-blue-200 bg-blue-50"
                    : "border-gray-100 bg-white hover:border-gray-200"
                )}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                  <Sparkles className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900">Start Fresh</div>
                  <div className="text-sm text-gray-500">Empty knowledge base — add documents later</div>
                </div>
                <div className={cn("h-5 w-5 rounded-full border-2 flex items-center justify-center", !useIndustryDocs ? "border-blue-500 bg-blue-500" : "border-gray-300")}>
                  {!useIndustryDocs && <CheckCircle2 className="h-3.5 w-3.5 text-white" />}
                </div>
              </button>
              {useIndustryDocs && industry && (
                <div className="rounded-xl border border-green-100 bg-green-50/50 p-4">
                  <p className="text-sm font-medium text-green-800">Will add these documents:</p>
                  <ul className="mt-2 space-y-1">
                    {INDUSTRY_DOCUMENTS[industry]?.map((doc) => (
                      <li key={doc.name} className="flex items-center gap-2 text-sm text-green-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                        {doc.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 5: Review & Create */}
        {step === 4 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Review & Create</h2>
            <p className="mt-1 text-sm text-gray-500">Review the configuration before creating the workspace.</p>
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <h3 className="text-sm font-semibold text-gray-700">Client</h3>
                <div className="mt-2 space-y-1 text-sm text-gray-600">
                  <p><span className="font-medium">Company:</span> {companyName}</p>
                  <p><span className="font-medium">Industry:</span> {INDUSTRIES.find((i) => i.value === industry)?.label}</p>
                  {contactEmail && <p><span className="font-medium">Email:</span> {contactEmail}</p>}
                  {contactPhone && <p><span className="font-medium">Phone:</span> {contactPhone}</p>}
                </div>
              </div>
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <h3 className="text-sm font-semibold text-gray-700">AI Employees ({selectedEmployees.length})</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedEmployees.map((id) => {
                    const emp = PREBUILT_EMPLOYEES.find((e) => e.id === id);
                    return emp ? <Badge key={id} variant="secondary" className="gap-1"><span>{emp.icon}</span>{emp.name}</Badge> : null;
                  })}
                </div>
              </div>
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <h3 className="text-sm font-semibold text-gray-700">Automations ({selectedAutomations.length})</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedAutomations.length === 0 ? (
                    <span className="text-sm text-gray-400">None selected</span>
                  ) : (
                    selectedAutomations.map((id) => {
                      const auto = PREBUILT_AUTOMATIONS.find((a) => a.id === id);
                      return auto ? <Badge key={id} variant="secondary" className="gap-1"><span>{auto.icon}</span>{auto.name}</Badge> : null;
                    })
                  )}
                </div>
              </div>
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <h3 className="text-sm font-semibold text-gray-700">Knowledge Base</h3>
                <p className="mt-1 text-sm text-gray-600">
                  {useIndustryDocs && industry
                    ? `Will add ${INDUSTRY_DOCUMENTS[industry]?.length || 0} industry documents`
                    : "Empty knowledge base (start fresh)"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between border-t border-gray-100 pt-6">
          <Button
            variant="outline"
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={isFirstStep}
            className="gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">
              Step {step + 1} of {totalSteps}
            </span>
            {isLastStep ? (
              <Button onClick={handleCreate} disabled={submitting || !canProceed()} className="gap-2">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Rocket className="h-4 w-4" />
                    Create Workspace
                  </>
                )}
              </Button>
            ) : (
              <Button onClick={() => setStep(step + 1)} disabled={!canProceed()} className="gap-2">
                Continue
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}