import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { generateChatResponse } from "@/lib/openai";
import { searchKnowledgeBase } from "@/lib/knowledge";

// Allow longer processing time for AI responses
export const maxDuration = 60;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    // Fetch the AI employee
    const employee = await prisma.aIEmployee.findUnique({
      where: { id },
      include: {
        workspace: {
          select: { id: true },
        },
      },
    });

    if (!employee) {
      return NextResponse.json({ success: false, error: "AI employee not found" }, { status: 404 });
    }

    if (!employee.isActive) {
      return NextResponse.json({ success: false, error: "AI employee is deactivated" }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const { message, conversationHistory } = body as {
      message: string;
      conversationHistory?: { role: "user" | "assistant"; content: string }[];
    };

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { success: false, error: "message is required" },
        { status: 400 }
      );
    }

    // Parse knowledge source IDs from the employee's knowledge field
    let knowledgeSourceIds: string[] = [];
    try {
      knowledgeSourceIds = JSON.parse(employee.knowledge);
    } catch {
      // Knowledge might be stored differently, try as-is
      if (typeof employee.knowledge === "string" && employee.knowledge.length > 0) {
        knowledgeSourceIds = [employee.knowledge];
      }
    }

    // Search knowledge base for relevant context
    let knowledgeChunks: string[] = [];
    if (knowledgeSourceIds.length > 0) {
      try {
        const searchResults = await searchKnowledgeBase(
          message,
          knowledgeSourceIds,
          5
        );
        knowledgeChunks = searchResults.map((r) => r.content);
      } catch (error) {
        console.error("Knowledge base search error:", error);
        // Continue without knowledge if search fails
      }
    }

    // Build conversation history
    const messages: { role: "user" | "assistant"; content: string }[] = [
      ...(conversationHistory || []),
      { role: "user", content: message },
    ];

    // Parse tools to include in system prompt context
    let toolsList: string[] = [];
    try {
      toolsList = JSON.parse(employee.tools);
    } catch {
      // Tools might be stored differently
    }

    const toolsContext =
      toolsList.length > 0
        ? `\n\nEnabled tools: ${toolsList.join(", ")}`
        : "";

    const instructions = `${employee.instructions || "You are a helpful AI employee."}${toolsContext}\n\nYour name is ${employee.name}. Respond in character as this AI employee.`;

    // Generate AI response
    const response = await generateChatResponse(
      messages,
      instructions,
      knowledgeChunks.length > 0 ? knowledgeChunks : undefined,
      employee.personality,
      employee.temperature
    );

    return NextResponse.json({
      success: true,
      data: {
        response,
        employee: {
          name: employee.name,
          emoji: employee.emoji,
        },
        sources: knowledgeChunks.length > 0
          ? { used: true, count: knowledgeChunks.length }
          : { used: false },
      },
    });
  } catch (error) {
    console.error("POST /api/ai-employees/[id]/chat error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}