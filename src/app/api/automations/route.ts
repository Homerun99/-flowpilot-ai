import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const workspaceId = searchParams.get("workspaceId");

  try {
    if (id) {
      const automation = await prisma.automation.findUnique({ where: { id } });
      if (!automation) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, data: automation });
    }
    if (!workspaceId) return NextResponse.json({ success: false, error: "workspaceId required" }, { status: 400 });
    const automations = await prisma.automation.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ success: true, data: automations });
  } catch (error) {
    console.error("GET /api/automations error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { name, description, trigger, triggerConfig, actions, aiEmployeeId, workspaceId } = body;
    if (!name || !trigger || !workspaceId) return NextResponse.json({ success: false, error: "name, trigger, workspaceId required" }, { status: 400 });

    const automation = await prisma.automation.create({
      data: { name, description, trigger, triggerConfig: JSON.stringify(triggerConfig || {}), actions: JSON.stringify(actions || []), aiEmployeeId, workspaceId },
    });
    return NextResponse.json({ success: true, data: automation }, { status: 201 });
  } catch (error) {
    console.error("POST /api/automations error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const { id, name, description, trigger, triggerConfig, actions, aiEmployeeId, isActive } = body;
    if (!id) return NextResponse.json({ success: false, error: "id required" }, { status: 400 });
    const existing = await prisma.automation.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    const automation = await prisma.automation.update({
      where: { id },
      data: { ...(name !== undefined && { name }), ...(description !== undefined && { description }), ...(trigger !== undefined && { trigger }), ...(triggerConfig !== undefined && { triggerConfig: JSON.stringify(triggerConfig) }), ...(actions !== undefined && { actions: JSON.stringify(actions) }), ...(aiEmployeeId !== undefined && { aiEmployeeId }), ...(isActive !== undefined && { isActive }) },
    });
    return NextResponse.json({ success: true, data: automation });
  } catch (error) {
    console.error("PUT /api/automations error:", error);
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
    const existing = await prisma.automation.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    await prisma.automation.delete({ where: { id } });
    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("DELETE /api/automations error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}