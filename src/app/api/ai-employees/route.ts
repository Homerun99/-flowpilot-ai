import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

// GET /api/ai-employees — list all for a workspace (or get single by id)
export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const workspaceId = searchParams.get("workspaceId");

  try {
    if (id) {
      const employee = await prisma.aIEmployee.findUnique({ where: { id } });
      if (!employee) {
        return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, data: employee });
    }

    if (!workspaceId) {
      return NextResponse.json(
        { success: false, error: "workspaceId query parameter is required" },
        { status: 400 }
      );
    }

    const employees = await prisma.aIEmployee.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, data: employees });
  } catch (error) {
    console.error("GET /api/ai-employees error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/ai-employees — create a new AI employee
export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, description, emoji, instructions, personality, temperature, tools, knowledge, workspaceId } = body;

    if (!name || !workspaceId) {
      return NextResponse.json(
        { success: false, error: "name and workspaceId are required" },
        { status: 400 }
      );
    }

    const employee = await prisma.aIEmployee.create({
      data: {
        name,
        description: description || null,
        emoji: emoji || "🤖",
        instructions: instructions || "",
        personality: personality || "professional",
        temperature: temperature ?? 0.7,
        tools: JSON.stringify(tools || []),
        knowledge: JSON.stringify(knowledge || []),
        workspaceId,
      },
    });

    return NextResponse.json({ success: true, data: employee }, { status: 201 });
  } catch (error) {
    console.error("POST /api/ai-employees error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

// PUT /api/ai-employees — update an AI employee
export async function PUT(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, name, description, emoji, instructions, personality, temperature, tools, knowledge, isActive } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "id is required" }, { status: 400 });
    }

    const existing = await prisma.aIEmployee.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }

    const employee = await prisma.aIEmployee.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(emoji !== undefined && { emoji }),
        ...(instructions !== undefined && { instructions }),
        ...(personality !== undefined && { personality }),
        ...(temperature !== undefined && { temperature }),
        ...(tools !== undefined && { tools: JSON.stringify(tools) }),
        ...(knowledge !== undefined && { knowledge: JSON.stringify(knowledge) }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json({ success: true, data: employee });
  } catch (error) {
    console.error("PUT /api/ai-employees error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/ai-employees — delete an AI employee
export async function DELETE(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "id query parameter is required" }, { status: 400 });
    }

    const existing = await prisma.aIEmployee.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }

    await prisma.aIEmployee.delete({ where: { id } });

    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("DELETE /api/ai-employees error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}