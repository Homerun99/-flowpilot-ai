import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 border-b border-gray-200/50 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">✈️</span>
            <span className="text-xl font-bold text-gray-900">FlowPilot AI</span>
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            <Link href="#features" className="text-sm font-medium text-gray-600 hover:text-gray-900">
              Features
            </Link>
            <Link href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-gray-900">
              How It Works
            </Link>
            <Link href="#pricing" className="text-sm font-medium text-gray-600 hover:text-gray-900">
              Pricing
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link
              href="/sign-in"
              className="text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-gray-800"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden px-6 pb-24 pt-16 sm:pb-32 sm:pt-24">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_40%_at_50%_60%,rgba(59,130,246,0.08),transparent)]" />
          <div className="mx-auto max-w-7xl text-center">
            <div className="mb-6 inline-flex items-center rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium text-gray-600 shadow-sm">
              🚀 Ship 10x faster with AI employees
            </div>
            <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-gray-900 sm:text-6xl">
              Your AI Team.
              <br />
              <span className="bg-gradient-to-r from-blue-600 to-green-500 bg-clip-text text-transparent">
                Working 24/7.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-gray-600">
              FlowPilot AI lets you create a team of AI employees that automate
              repetitive office work — from lead qualification and email
              responses to appointment scheduling and invoicing — using your
              business&apos;s own knowledge and workflows. No coding required.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Link
                href="/sign-up"
                className="rounded-xl bg-gray-900 px-8 py-3.5 text-base font-semibold text-white shadow-sm transition-all hover:bg-gray-800 hover:shadow-md"
              >
                Start Free Trial
              </Link>
              <Link
                href="#how-it-works"
                className="rounded-xl border border-gray-300 bg-white px-8 py-3.5 text-base font-semibold text-gray-700 shadow-sm transition-all hover:bg-gray-50 hover:shadow-md"
              >
                See How It Works
              </Link>
            </div>
            <div className="mt-16 grid grid-cols-3 gap-8 rounded-2xl border border-gray-100 bg-white/50 p-8 text-center backdrop-blur-sm">
              {[
                { value: "10x", label: "Faster Lead Response" },
                { value: "24/7", label: "Always On Duty" },
                { value: "Zero", label: "Coding Required" },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-3xl font-bold text-gray-900 sm:text-4xl">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-sm text-gray-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How It Works ── */}
        <section id="how-it-works" className="bg-gray-50 px-6 py-24">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-center text-3xl font-bold text-gray-900 sm:text-4xl">
              How It Works
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-gray-600">
              Set up your AI team in minutes. No technical skills needed.
            </p>
            <div className="mt-16 grid gap-8 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Create Your AI Employees",
                  desc: "Name them, give them personality, and define their expertise. Each one knows your business rules inside out.",
                },
                {
                  step: "02",
                  title: "Teach Them Your Workflows",
                  desc: "Upload documents, connect your tools, and design automation flows. Your AI team learns how your business works.",
                },
                {
                  step: "03",
                  title: "Sit Back & Monitor",
                  desc: "Your AI employees handle leads, emails, appointments, and invoices. You get reports and only step in when needed.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-gray-100 bg-white p-8"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-600">
                    {item.step}
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-gray-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section id="features" className="px-6 py-24">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-center text-3xl font-bold text-gray-900 sm:text-4xl">
              Everything You Need
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-gray-600">
              A complete AI workforce platform for your small business.
            </p>
            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: "🤖",
                  title: "AI Employee Builder",
                  desc: "Customize name, personality, instructions, and tool access for each AI team member.",
                },
                {
                  icon: "⚡",
                  title: "Automation Flows",
                  desc: "Design trigger-based workflows that run automatically — lead capture, email responses, and more.",
                },
                {
                  icon: "📚",
                  title: "Knowledge Base",
                  desc: "Upload documents, PDFs, and FAQs. Your AI employees reference your actual business knowledge.",
                },
                {
                  icon: "📋",
                  title: "Lead Management",
                  desc: "Qualify, score, and track leads. Automate follow-ups and nurture sequences.",
                },
                {
                  icon: "💰",
                  title: "Invoicing & Payments",
                  desc: "Generate invoices, track payments, and automate billing reminders.",
                },
                {
                  icon: "📅",
                  title: "Appointment Scheduling",
                  desc: "Let your AI handle booking, reminders, and rescheduling automatically.",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-md"
                >
                  <span className="text-3xl">{feature.icon}</span>
                  <h3 className="mt-4 text-lg font-semibold text-gray-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-gray-600">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Industries ── */}
        <section className="bg-gray-50 px-6 py-24">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-center text-3xl font-bold text-gray-900 sm:text-4xl">
              Built for Service Businesses
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-gray-600">
              FlowPilot AI adapts to your industry. Here are some of the
              businesses we serve.
            </p>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: "🏠", name: "Real Estate", desc: "Lead follow-up, listing inquiries, showing scheduling" },
                { icon: "🔧", name: "Roofing & HVAC", desc: "Estimates, scheduling, customer intake" },
                { icon: "⚖️", name: "Law Firms", desc: "Client intake, document summaries, billing" },
                { icon: "🏥", name: "Medical Offices", desc: "Appointments, patient FAQs, records" },
              ].map((industry) => (
                <div
                  key={industry.name}
                  className="rounded-2xl border border-gray-100 bg-white p-6 text-center"
                >
                  <span className="text-4xl">{industry.icon}</span>
                  <h3 className="mt-3 font-semibold text-gray-900">
                    {industry.name}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">{industry.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Pricing ── */}
        <section id="pricing" className="px-6 py-24">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-center text-3xl font-bold text-gray-900 sm:text-4xl">
              Simple, Transparent Pricing
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-gray-600">
              Start small, scale as you grow. All plans include a 14-day free
              trial.
            </p>
            <div className="mt-16 grid gap-8 lg:grid-cols-3">
              {[
                {
                  name: "Starter",
                  price: "$79",
                  desc: "For solo entrepreneurs and small teams getting started with AI automation.",
                  features: [
                    "2 AI employees",
                    "Basic automation flows",
                    "1 workspace",
                    "Knowledge base (up to 5 docs)",
                    "Lead tracking",
                    "Email support",
                  ],
                },
                {
                  name: "Growth",
                  price: "$199",
                  desc: "For growing teams ready to scale their AI workforce.",
                  popular: true,
                  features: [
                    "10 AI employees",
                    "Full automation builder",
                    "5 team seats",
                    "Knowledge base (up to 50 docs)",
                    "CRM & invoicing",
                    "Priority support",
                  ],
                },
                {
                  name: "Scale",
                  price: "$499",
                  desc: "For established businesses with advanced automation needs.",
                  features: [
                    "Unlimited AI employees",
                    "Advanced automations",
                    "25+ team seats",
                    "Unlimited knowledge base",
                    "Custom branding",
                    "Dedicated account manager",
                  ],
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`relative rounded-2xl border p-8 ${
                    plan.popular
                      ? "border-blue-200 bg-blue-50 shadow-lg"
                      : "border-gray-100 bg-white"
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-4 py-1 text-xs font-semibold text-white">
                      Most Popular
                    </div>
                  )}
                  <h3 className="text-xl font-bold text-gray-900">
                    {plan.name}
                  </h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-gray-900">
                      {plan.price}
                    </span>
                    <span className="text-gray-500">/month</span>
                  </div>
                  <p className="mt-2 text-sm text-gray-500">{plan.desc}</p>
                  <ul className="mt-8 space-y-3">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                        <span className="text-green-500">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/sign-up"
                    className={`mt-8 flex w-full items-center justify-center rounded-xl py-3 text-sm font-semibold shadow-sm transition-all ${
                      plan.popular
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    Get Started
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="bg-gray-900 px-6 py-24">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Ready to Build Your AI Team?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-300">
              Join thousands of businesses automating their repetitive work with
              FlowPilot AI. Start your free trial today — no credit card
              required.
            </p>
            <div className="mt-10">
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-gray-900 shadow-sm transition-all hover:bg-gray-100 hover:shadow-md"
              >
                Start Free Trial →
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 bg-white px-6 py-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-2">
              <span className="text-xl">✈️</span>
              <span className="font-bold text-gray-900">FlowPilot AI</span>
            </div>
            <div className="flex gap-8 text-sm text-gray-500">
              <Link href="#features" className="hover:text-gray-900">
                Features
              </Link>
              <Link href="#pricing" className="hover:text-gray-900">
                Pricing
              </Link>
              <Link href="/sign-in" className="hover:text-gray-900">
                Sign In
              </Link>
            </div>
            <p className="text-sm text-gray-400">
              &copy; {new Date().getFullYear()} FlowPilot AI. All rights
              reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}