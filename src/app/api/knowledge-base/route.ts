import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const workspaceId = searchParams.get("workspaceId");
  const includeDocs = searchParams.get("includeDocs") === "true";

  try {
    if (id) {
      const kb = await prisma.knowledgeBase.findUnique({ where: { id }, include: includeDocs ? { documents: { include: { chunks: true } } } : undefined });
      if (!kb) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, data: kb });
    }
    if (!workspaceId) return NextResponse.json({ success: false, error: "workspaceId required" }, { status: 400 });
    const records = await prisma.knowledgeBase.findMany({ where: { workspaceId }, include: { _count: { select: { documents: true } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ success: true, data: records });
  } catch (error) {
    console.error("GET /api/knowledge-base error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const { name, description, type, workspaceId } = body;
    if (!name || !workspaceId) return NextResponse.json({ success: false, error: "name and workspaceId required" }, { status: 400 });
    const kb = await prisma.knowledgeBase.create({ data: { name, description, type: type || "document", workspaceId } });
    return NextResponse.json({ success: true, data: kb }, { status: 201 });
  } catch (error) {
    console.error("POST /api/knowledge-base error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const { id, name, description, type } = body;
    if (!id) return NextResponse.json({ success: false, error: "id required" }, { status: 400 });
    const existing = await prisma.knowledgeBase.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    const kb = await prisma.knowledgeBase.update({ where: { id }, data: { ...(name !== undefined && { name }), ...(description !== undefined && { description }), ...(type !== undefined && { type }) } });
    return NextResponse.json({ success: true, data: kb });
  } catch (error) {
    console.error("PUT /api/knowledge-base error:", error);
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
    const existing = await prisma.knowledgeBase.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    await prisma.knowledgeBase.delete({ where: { id } });
    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("DELETE /api/knowledge-base error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}