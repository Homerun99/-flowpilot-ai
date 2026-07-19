import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const { userId } = await auth();

  // Get the user's active workspace
  // Since Clerk is the auth layer, find org membership
  const user = await prisma.user.findUnique({ where: { clerkId: userId! }, include: { memberships: { include: { organization: { include: { workspaces: { take: 1 } } } } } } });
  const workspace = user?.memberships?.[0]?.organization?.workspaces?.[0];

  let aiEmployeesCount = 0;
  let activeAutomationsCount = 0;
  let newLeadsCount = 0;
  let pendingInvoicesCount = 0;
  let totalRevenue = 0;

  if (workspace) {
    const [aiCount, autoCount, leadCount, invoiceCount, revenueAgg] = await Promise.all([
      prisma.aIEmployee.count({ where: { workspaceId: workspace.id } }),
      prisma.automation.count({ where: { workspaceId: workspace.id, isActive: true } }),
      prisma.lead.count({ where: { workspaceId: workspace.id, createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
      prisma.invoice.count({ where: { workspaceId: workspace.id, status: { in: ["draft", "sent", "overdue"] } } }),
      prisma.invoice.aggregate({ where: { workspaceId: workspace.id, status: "paid" }, _sum: { total: true } }),
    ]);
    aiEmployeesCount = aiCount;
    activeAutomationsCount = autoCount;
    newLeadsCount = leadCount;
    pendingInvoicesCount = invoiceCount;
    totalRevenue = Number(revenueAgg._sum.total || 0);
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-gray-600">
          Welcome to FlowPilot AI. Here&apos;s your workspace overview.
        </p>
      </div>

      {/* Quick Start Card for Empty Workspace */}
      {aiEmployeesCount === 0 && (
        <div className="mt-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
                <span className="text-2xl">🚀</span>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Quick Start — Set Up Your Workspace</h2>
                <p className="mt-1 text-sm text-gray-600">
                  Your workspace is empty. Use the onboarding wizard to quickly set up AI employees, automations, and knowledge base for a new client.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/onboarding"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700"
            >
              Start Onboarding
              <span className="text-lg">→</span>
            </Link>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/dashboard/employees" className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-2xl">🤖</span>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900">{aiEmployeesCount}</div>
            <div className="mt-1 text-sm text-gray-500">AI Employees</div>
          </div>
        </Link>
        <Link href="/dashboard/automations" className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-2xl">⚡</span>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900">{activeAutomationsCount}</div>
            <div className="mt-1 text-sm text-gray-500">Active Automations</div>
          </div>
        </Link>
        <Link href="/dashboard/leads" className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-2xl">📋</span>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900">{newLeadsCount}</div>
            <div className="mt-1 text-sm text-gray-500">New Leads (7d)</div>
          </div>
        </Link>
        <Link href="/dashboard/invoices" className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-2xl">💰</span>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900">{pendingInvoicesCount}</div>
            <div className="mt-1 text-sm text-gray-500">Pending Invoices</div>
          </div>
        </Link>
      </div>

      {/* Revenue Card */}
      {totalRevenue > 0 && (
        <div className="mt-6 rounded-2xl border border-gray-100 bg-gradient-to-br from-indigo-50 to-white p-6">
          <div className="flex items-center justify-between">
            <span className="text-2xl">📈</span>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-gray-900">${totalRevenue.toLocaleString()}</div>
            <div className="mt-1 text-sm text-gray-500">Total Revenue</div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="mt-12">
        <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/dashboard/employees" className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-sm">
            <span className="text-2xl">🤖</span>
            <h3 className="mt-3 font-medium text-gray-900">Create AI Employee</h3>
            <p className="mt-1 text-sm text-gray-500">Set up your first AI team member</p>
          </Link>
          <Link href="/dashboard/automations" className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-sm">
            <span className="text-2xl">⚡</span>
            <h3 className="mt-3 font-medium text-gray-900">Build Automation</h3>
            <p className="mt-1 text-sm text-gray-500">Design your first workflow</p>
          </Link>
          <Link href="/dashboard/knowledge" className="rounded-2xl border border-gray-100 bg-white p-6 transition-all hover:border-gray-200 hover:shadow-sm">
            <span className="text-2xl">📚</span>
            <h3 className="mt-3 font-medium text-gray-900">Upload Knowledge</h3>
            <p className="mt-1 text-sm text-gray-500">Teach your AI your business</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
