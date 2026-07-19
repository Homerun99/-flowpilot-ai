import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const organizationId = searchParams.get("organizationId");

  try {
    if (id) {
      const workspace = await prisma.workspace.findUnique({ where: { id }, include: { _count: { select: { aiEmployees: true, automations: true, leads: true } } } });
      if (!workspace) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, data: workspace });
    }
    if (!organizationId) return NextResponse.json({ success: false, error: "organizationId required" }, { status: 400 });
    const workspaces = await prisma.workspace.findMany({
      where: { organizationId },
      include: { _count: { select: { aiEmployees: true, automations: true, leads: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, data: workspaces });
  } catch (error) {
    console.error("GET /api/workspaces error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { name, organizationId } = body;
    if (!name || !organizationId) return NextResponse.json({ success: false, error: "name and organizationId required" }, { status: 400 });

    const workspace = await prisma.workspace.create({ data: { name, organizationId } });
    return NextResponse.json({ success: true, data: workspace }, { status: 201 });
  } catch (error) {
    console.error("POST /api/workspaces error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const { id, name } = body;
    if (!id) return NextResponse.json({ success: false, error: "id required" }, { status: 400 });
    const existing = await prisma.workspace.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    const workspace = await prisma.workspace.update({ where: { id }, data: { name } });
    return NextResponse.json({ success: true, data: workspace });
  } catch (error) {
    console.error("PUT /api/workspaces error:", error);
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
    const existing = await prisma.workspace.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    await prisma.workspace.delete({ where: { id } });
    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("DELETE /api/workspaces error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}