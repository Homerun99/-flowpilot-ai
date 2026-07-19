import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...\n");

  const existingOrg = await prisma.organization.findUnique({ where: { slug: "flowpilot-demo" } });
  if (existingOrg) {
    console.log("⚠️  Database already seeded. Delete the 'flowpilot-demo' organization to re-seed.");
    return;
  }

  // ── Plans ──
  const starterPlan = await prisma.plan.create({
    data: { name: "Starter", slug: "starter", description: "For solo entrepreneurs.", priceMonthly: 79, maxAiEmployees: 2, maxTeamSeats: 1, maxWorkspaces: 1, features: JSON.stringify(["2 AI employees", "Basic automation", "1 workspace", "Lead tracking", "Email support"]), isActive: true },
  });
  console.log("  ✓ Starter plan");

  await prisma.plan.create({
    data: { name: "Growth", slug: "growth", description: "For growing teams.", priceMonthly: 199, maxAiEmployees: 10, maxTeamSeats: 5, maxWorkspaces: 1, features: JSON.stringify(["10 AI employees", "Full automation", "5 team seats", "CRM & invoicing", "Priority support"]), isActive: true },
  });
  console.log("  ✓ Growth plan");

  await prisma.plan.create({
    data: { name: "Scale", slug: "scale", description: "For established businesses.", priceMonthly: 499, maxAiEmployees: 999, maxTeamSeats: 99, maxWorkspaces: 5, features: JSON.stringify(["Unlimited AI employees", "Advanced automations", "25+ team seats", "Custom branding", "Dedicated manager"]), isActive: true },
  });
  console.log("  ✓ Scale plan");

  // ── Organization ──
  const org = await prisma.organization.create({ data: { name: "FlowPilot AI Demo", slug: "flowpilot-demo" } });
  console.log("  ✓ Organization");

  // ── Subscription ──
  await prisma.subscription.create({ data: { organizationId: org.id, planId: starterPlan.id, status: "active", currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } });
  console.log("  ✓ Subscription");

  // ── User ──
  const user = await prisma.user.create({ data: { clerkId: "demo-user-clerk-id", email: "demo@flowpilot.ai", firstName: "Alex", lastName: "Morgan" } });
  await prisma.orgMember.create({ data: { role: "admin", organizationId: org.id, userId: user.id } });
  console.log("  ✓ User + membership");

  // ── Workspace ──
  const workspace = await prisma.workspace.create({ data: { name: "Main Workspace", organizationId: org.id } });
  console.log("  ✓ Workspace");

  // ── AI Employees ──
  const salesBot = await prisma.aIEmployee.create({
    data: { name: "Sarah Sales", description: "Lead qualification and follow-ups.", emoji: "💼", instructions: "You are a professional sales rep. Qualify leads and send follow-ups.", personality: "professional", temperature: 0.7, tools: JSON.stringify(["send_email", "update_lead", "schedule_appointment"]), workspaceId: workspace.id },
  });
  await prisma.aIEmployee.create({
    data: { name: "Olivia Support", description: "Customer support inquiries.", emoji: "🎧", instructions: "You are a friendly support agent. Help customers resolve issues.", personality: "friendly", temperature: 0.6, tools: JSON.stringify(["send_email", "search_knowledge_base"]), workspaceId: workspace.id },
  });
  await prisma.aIEmployee.create({
    data: { name: "Max Invoicing", description: "Invoices and payments.", emoji: "💰", instructions: "You are a billing specialist. Generate invoices and track payments.", personality: "precise", temperature: 0.3, tools: JSON.stringify(["create_invoice", "send_invoice", "send_reminder"]), workspaceId: workspace.id },
  });
  console.log("  ✓ 3 AI Employees");

  // ── Automations ──
  await prisma.automation.create({
    data: { name: "New Lead Follow-Up", description: "Send welcome email on new lead.", trigger: "new_lead", triggerConfig: JSON.stringify({ delay: 0 }), actions: JSON.stringify([{ id: "1", type: "send_email", config: { template: "lead-welcome" } }, { id: "2", type: "update_lead", config: { status: "contacted" } }]), aiEmployeeId: salesBot.id, workspaceId: workspace.id, isActive: true },
  });
  await prisma.automation.create({
    data: { name: "Urgent Email Alert", description: "Flag urgent emails.", trigger: "email_received", triggerConfig: JSON.stringify({ category: "urgent" }), actions: JSON.stringify([{ id: "1", type: "ai_action", config: { action: "analyze_email" } }]), aiEmployeeId: null, workspaceId: workspace.id, isActive: true },
  });
  await prisma.automation.create({
    data: { name: "Weekly Invoice Reminder", description: "Monday morning invoice reminders.", trigger: "scheduled", triggerConfig: JSON.stringify({ cron: "0 9 * * 1" }), actions: JSON.stringify([{ id: "1", type: "send_email", config: { template: "invoice-reminder" } }]), aiEmployeeId: null, workspaceId: workspace.id, isActive: true },
  });
  console.log("  ✓ 3 Automations");

  // ── Leads ──
  const leadData = [
    { name: "Sarah Johnson", email: "sarah@abcrealty.com", company: "ABC Realty Group", source: "website", status: "new", score: 85 },
    { name: "Mike Torres", email: "mike@rooftech.com", company: "RoofTech Pro", source: "referral", status: "contacted", score: 72 },
    { name: "Jennifer Smith", email: "jennifer@smithlaw.com", company: "Smith & Associates Law", source: "website", status: "qualified", score: 91 },
    { name: "David Chen", email: "david@precisionroofing.com", company: "Precision Roofing", source: "email", status: "proposal", score: 78 },
    { name: "Emily Rodriguez", email: "emily@primehvac.com", company: "Prime HVAC Services", source: "referral", status: "won", score: 95 },
    { name: "Tom Wilson", email: "tom@wilsonmed.com", company: "Wilson Medical Group", source: "website", status: "lost", score: 35 },
  ];
  for (const ld of leadData) {
    const lead = await prisma.lead.create({ data: { ...ld, customFields: JSON.stringify({ industry: "Services" }), workspaceId: workspace.id, assignedTo: user.id } });
    await prisma.leadActivity.create({ data: { type: "note", summary: `Lead created from ${ld.source}`, leadId: lead.id } });
  }
  console.log("  ✓ 6 Leads with activities");

  // ── Invoices ──
  const inv1 = await prisma.invoice.create({
    data: { invoiceNumber: "INV-0001", status: "paid", subtotal: 1990, taxRate: 8.5, taxAmount: 169.15, total: 2159.15, paidAt: new Date(Date.now() - 2 * 86400000), workspaceId: workspace.id, items: { create: [{ description: "Growth Plan - Monthly", quantity: 1, unitPrice: 199, amount: 199 }, { description: "AI Employee Setup", quantity: 3, unitPrice: 497, amount: 1491 }, { description: "Custom Integration", quantity: 1, unitPrice: 300, amount: 300 }] } },
  });
  await prisma.payment.create({ data: { amount: 2159.15, method: "stripe", status: "completed", invoiceId: inv1.id } });
  await prisma.invoice.create({
    data: { invoiceNumber: "INV-0002", status: "sent", subtotal: 7900, taxRate: 8.5, taxAmount: 671.50, total: 8571.50, dueDate: new Date(Date.now() + 14 * 86400000), workspaceId: workspace.id, items: { create: [{ description: "Scale Plan - Annual", quantity: 1, unitPrice: 4990, amount: 4990 }, { description: "AI Training", quantity: 2, unitPrice: 1000, amount: 2000 }, { description: "Priority Support", quantity: 1, unitPrice: 910, amount: 910 }] } },
  });
  console.log("  ✓ 2 Invoices with items");

  // ── Proposals ──
  await prisma.proposal.create({ data: { title: "Growth Plan - Precision Roofing", content: JSON.stringify({ total: 1449, services: [{ name: "Growth Plan", price: 199 }, { name: "Onboarding", price: 500 }] }), status: "sent", workspaceId: workspace.id } });
  console.log("  ✓ 1 Proposal");

  // ── Appointments ──
  await prisma.appointment.create({ data: { title: "Demo - ABC Realty", description: "Product demo with Sarah Johnson", startTime: new Date(Date.now() + 3 * 86400000 + 10 * 3600000), endTime: new Date(Date.now() + 3 * 86400000 + 11 * 3600000), status: "scheduled", workspaceId: workspace.id } });
  await prisma.appointment.create({ data: { title: "Onboarding - Prime HVAC", description: "Customer onboarding session", startTime: new Date(Date.now() + 5 * 86400000 + 14 * 3600000), endTime: new Date(Date.now() + 5 * 86400000 + 15 * 3600000), status: "scheduled", workspaceId: workspace.id } });
  console.log("  ✓ 2 Appointments");

  // ── Knowledge Base ──
  const kb = await prisma.knowledgeBase.create({ data: { name: "Product Documentation", description: "Official docs and FAQs", type: "document", workspaceId: workspace.id } });
  await prisma.document.create({ data: { title: "Getting Started Guide", content: "# Getting Started\n\n## Quick Start\n1. Create an AI Employee\n2. Give them instructions\n3. Connect knowledge base\n4. Set up automations", fileType: "markdown", knowledgeBaseId: kb.id } });
  console.log("  ✓ Knowledge Base with document");

  // ── Audit Log ──
  await prisma.auditLog.create({ data: { action: "organization.created", entityType: "organization", entityId: org.id, details: "Demo org seeded", userId: user.id, organizationId: org.id } });
  console.log("  ✓ Audit log");

  console.log("\n✅ Database seeded!");
  console.log("   Org: flowpilot-demo | User: demo@flowpilot.ai");
  console.log("   3 AI Employees | 3 Automations | 6 Leads | 2 Invoices");
}

main()
  .catch((e) => {
    console.error("\n❌ Seed failed:", e.message);
    console.error("Ensure DATABASE_URL is set in .env and run: npm run db:push");
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());