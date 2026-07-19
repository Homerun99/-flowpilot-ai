import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { scoreLead } from "@/lib/openai";

/**
 * POST /api/leads/[id]/score — Re-score a specific lead with AI
 */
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

    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) {
      return NextResponse.json({ success: false, error: "Lead not found" }, { status: 404 });
    }

    let customFields: Record<string, unknown> = {};
    try {
      customFields = JSON.parse(lead.customFields || "{}");
    } catch {
      // ignore
    }

    const result = await scoreLead({
      name: lead.name,
      company: lead.company || undefined,
      email: lead.email || undefined,
      phone: lead.phone || undefined,
      source: lead.source || undefined,
      status: lead.status,
      customFields,
    });

    // Update the lead's score
    await prisma.lead.update({
      where: { id },
      data: { score: result.score },
    });

    // Log the scoring activity
    await prisma.leadActivity.create({
      data: {
        type: "note",
        summary: `AI re-scored: ${result.score}/100. ${result.qualification}`,
        details: `Suggested next action: ${result.suggestedNextAction}`,
        leadId: id,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        score: result.score,
        qualification: result.qualification,
        suggestedNextAction: result.suggestedNextAction,
        suggestedStatus: result.suggestedStatus,
      },
    });
  } catch (error) {
    console.error("POST /api/leads/[id]/score error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}