import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { scoreLead, generateEmailReply } from "@/lib/openai";

const VALID_STATUSES = ["new", "contacted", "qualified", "proposal", "won", "lost"];

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const workspaceId = searchParams.get("workspaceId");
  const status = searchParams.get("status");
  const includeActivities = searchParams.get("includeActivities") === "true";
  const scoreMin = searchParams.get("scoreMin");

  try {
    if (id) {
      const lead = await prisma.lead.findUnique({
        where: { id },
        include: includeActivities
          ? { activities: { orderBy: { createdAt: "desc" } }, notes: { orderBy: { createdAt: "desc" } } }
          : undefined,
      });
      if (!lead) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, data: lead });
    }
    if (!workspaceId) return NextResponse.json({ success: false, error: "workspaceId required" }, { status: 400 });

    const where: Record<string, unknown> = { workspaceId };
    if (status && VALID_STATUSES.includes(status)) where.status = status;
    if (scoreMin) where.score = { gte: parseInt(scoreMin) };

    const leads = await prisma.lead.findMany({
      where,
      orderBy: [{ score: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ success: true, data: leads });
  } catch (error) {
    console.error("GET /api/leads error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { name, email, phone, company, source, status: leadStatus, customFields, workspaceId, assignedTo, skipScoring } = body;
    if (!name || !workspaceId) return NextResponse.json({ success: false, error: "name and workspaceId required" }, { status: 400 });

    const status = leadStatus && VALID_STATUSES.includes(leadStatus) ? leadStatus : "new";

    // AI lead scoring on creation (unless explicitly skipped)
    let aiScore = 0;
    let aiQualification = "";
    let suggestedNextAction = "";
    let suggestedStatus = status;

    if (!skipScoring) {
      try {
        const scoringResult = await scoreLead({
          name,
          company,
          email,
          phone,
          source,
          status,
          customFields: customFields || {},
        });

        aiScore = scoringResult.score;
        aiQualification = scoringResult.qualification;
        suggestedNextAction = scoringResult.suggestedNextAction;

        // Use AI-suggested status if the lead is new (no manual status set)
        if (!leadStatus && scoringResult.suggestedStatus && VALID_STATUSES.includes(scoringResult.suggestedStatus)) {
          suggestedStatus = scoringResult.suggestedStatus;
        }
      } catch (error) {
        console.error("AI lead scoring failed (non-blocking):", error);
      }
    }

    const lead = await prisma.lead.create({
      data: {
        name,
        email,
        phone,
        company,
        source,
        status: suggestedStatus,
        score: aiScore,
        customFields: JSON.stringify(customFields || {}),
        workspaceId,
        assignedTo,
      },
    });

    // Create initial activity with AI analysis
    const activitySummary = aiQualification
      ? `Lead created. AI Score: ${aiScore}/100. ${aiQualification}`
      : "Lead created";

    await prisma.leadActivity.create({
      data: {
        type: "note",
        summary: activitySummary,
        details: suggestedNextAction ? `AI suggested action: ${suggestedNextAction}` : undefined,
        leadId: lead.id,
      },
    });

    // Generate AI follow-up email suggestion if we have contact info
    let followUpSuggestion: string | null = null;
    if (email && !skipScoring) {
      try {
        followUpSuggestion = await generateEmailReply(
          {
            from: email,
            subject: `Welcome to ${company || "our service"}`,
            body: `New lead: ${name} from ${company || "unknown company"}. Source: ${source || "direct"}.`,
          },
          aiQualification ? `Lead qualification: ${aiQualification}. Score: ${aiScore}/100.` : undefined,
          "friendly"
        );
      } catch {
        // Non-blocking
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          ...lead,
          aiAnalysis: aiQualification
            ? {
                score: aiScore,
                qualification: aiQualification,
                suggestedNextAction,
                followUpSuggestion,
              }
            : undefined,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/leads error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { id, name, email, phone, company, source, score: newScore, customFields, assignedTo, status: newStatus, reScore } = body;
    if (!id) return NextResponse.json({ success: false, error: "id required" }, { status: 400 });

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name;
    if (email !== undefined) data.email = email;
    if (phone !== undefined) data.phone = phone;
    if (company !== undefined) data.company = company;
    if (source !== undefined) data.source = source;
    if (newScore !== undefined) data.score = newScore;
    if (customFields !== undefined) data.customFields = JSON.stringify(customFields);
    if (assignedTo !== undefined) data.assignedTo = assignedTo;

    // AI re-scoring if requested or if key fields changed
    if (reScore || (name || company || email || source) && !newScore) {
      try {
        const scoringResult = await scoreLead({
          name: name || existing.name,
          company: company || existing.company || undefined,
          email: email || existing.email || undefined,
          phone: phone || existing.phone || undefined,
          source: source || existing.source || undefined,
          status: newStatus || existing.status,
          customFields: customFields || (existing.customFields ? JSON.parse(existing.customFields) : {}),
        });
        data.score = scoringResult.score;
      } catch {
        // Non-blocking
      }
    }

    // Track status changes with AI suggestions
    if (newStatus && VALID_STATUSES.includes(newStatus) && newStatus !== existing.status) {
      data.status = newStatus;
      const activityDetails = [];

      // If moving to proposal or won, add AI suggestion
      if (newStatus === "proposal" || newStatus === "won") {
        activityDetails.push(`Status changed from ${existing.status} to ${newStatus}`);
        try {
          const scoringResult = await scoreLead({
            name: existing.name,
            company: existing.company || undefined,
            email: existing.email || undefined,
            source: existing.source || undefined,
            status: newStatus,
          });
          activityDetails.push(`AI suggestion: ${scoringResult.suggestedNextAction}`);
          data.score = scoringResult.score;
        } catch {
          // Non-blocking
        }
      }

      await prisma.leadActivity.create({
        data: {
          type: "status_change",
          summary: `Status changed from ${existing.status} to ${newStatus}`,
          details: activityDetails.length > 1 ? activityDetails.join("\n") : undefined,
          leadId: id,
        },
      });
    }

    const lead = await prisma.lead.update({ where: { id }, data });
    return NextResponse.json({ success: true, data: lead });
  } catch (error) {
    console.error("PUT /api/leads error:", error);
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
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    await prisma.lead.delete({ where: { id } });
    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("DELETE /api/leads error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}