import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const workspaceId = searchParams.get("workspaceId");
  const status = searchParams.get("status");

  try {
    if (id) {
      const invoice = await prisma.invoice.findUnique({ where: { id }, include: { items: true, payments: true, lead: true } });
      if (!invoice) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, data: invoice });
    }
    if (!workspaceId) return NextResponse.json({ success: false, error: "workspaceId required" }, { status: 400 });

    const where: Record<string, unknown> = { workspaceId };
    if (status) where.status = status;

    const invoices = await prisma.invoice.findMany({ where, include: { items: true, payments: true, _count: { select: { payments: true } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ success: true, data: invoices });
  } catch (error) {
    console.error("GET /api/invoices error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { items, taxRate, dueDate, notes, workspaceId, leadId } = body;
    if (!items || !Array.isArray(items) || items.length === 0 || !workspaceId) {
      return NextResponse.json({ success: false, error: "items (array) and workspaceId required" }, { status: 400 });
    }

    const subtotal = items.reduce((sum: number, item: { quantity: number; unitPrice: number }) => sum + (item.quantity || 1) * (item.unitPrice || 0), 0);
    const tax = taxRate || 0;
    const taxAmount = subtotal * (tax / 100);
    const total = subtotal + taxAmount;

    // Generate invoice number
    const count = await prisma.invoice.count();
    const invoiceNumber = `INV-${String(count + 1).padStart(4, "0")}`;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        subtotal,
        taxRate: tax,
        taxAmount,
        total,
        dueDate: dueDate ? new Date(dueDate) : null,
        notes,
        workspaceId,
        leadId,
        items: {
          create: items.map((item: { description: string; quantity: number; unitPrice: number }) => ({
            description: item.description,
            quantity: item.quantity || 1,
            unitPrice: item.unitPrice || 0,
            amount: (item.quantity || 1) * (item.unitPrice || 0),
          })),
        },
      },
      include: { items: true },
    });

    return NextResponse.json({ success: true, data: invoice }, { status: 201 });
  } catch (error) {
    console.error("POST /api/invoices error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { id, status: newStatus, notes } = body;
    if (!id) return NextResponse.json({ success: false, error: "id required" }, { status: 400 });

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (newStatus) data.status = newStatus;
    if (newStatus === "paid") data.paidAt = new Date();
    if (notes !== undefined) data.notes = notes;

    const invoice = await prisma.invoice.update({ where: { id }, data });
    return NextResponse.json({ success: true, data: invoice });
  } catch (error) {
    console.error("PUT /api/invoices error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ success: false, error: "id required" }, { status: 400 });
    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    await prisma.invoice.delete({ where: { id } });
    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("DELETE /api/invoices error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}