import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";

export const maxDuration = 60;

interface ServiceItem {
  name: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
}

interface GenerateProposalBody {
  leadId?: string;
  leadName?: string;
  leadCompany?: string;
  leadEmail?: string;
  companyName: string;
  companyDetails?: string;
  serviceItems: ServiceItem[];
  additionalNotes?: string;
  tone?: string;
  workspaceId: string;
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body: GenerateProposalBody = await request.json();

    // Validate required fields
    if (!body.companyName || !body.serviceItems?.length || !body.workspaceId) {
      return NextResponse.json(
        {
          success: false,
          error: "companyName, serviceItems (non-empty array), and workspaceId are required",
        },
        { status: 400 }
      );
    }

    // If leadId is provided, fetch lead details for personalization
    let leadInfo = "";
    if (body.leadId) {
      const lead = await prisma.lead.findUnique({ where: { id: body.leadId } });
      if (lead) {
        leadInfo = `
Lead Name: ${lead.name}
Lead Email: ${lead.email || "N/A"}
Lead Company: ${lead.company || "N/A"}
Lead Source: ${lead.source || "N/A"}
Lead Status: ${lead.status}`;
      }
    } else if (body.leadName) {
      leadInfo = `
Lead Name: ${body.leadName}
Lead Company: ${body.leadCompany || "N/A"}
Lead Email: ${body.leadEmail || "N/A"}`;
    }

    // Build service items text
    const serviceItemsText = body.serviceItems
      .map(
        (item, i) =>
          `${i + 1}. ${item.name}${item.description ? ` - ${item.description}` : ""}${item.quantity ? ` (Qty: ${item.quantity})` : ""}${item.unitPrice ? ` - $${item.unitPrice.toFixed(2)}${item.quantity ? ` = $${(item.quantity * item.unitPrice).toFixed(2)}` : ""}` : ""}`
      )
      .join("\n");

    const totalAmount = body.serviceItems.reduce(
      (sum, item) => sum + (item.unitPrice || 0) * (item.quantity || 1),
      0
    );

    // Generate proposal using OpenAI
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === "sk-placeholder") {
      // Return a template-based proposal if no OpenAI key is configured
      const templateProposal = generateTemplateProposal(body, leadInfo, serviceItemsText, totalAmount);
      return NextResponse.json({
        success: true,
        data: {
          title: `Proposal for ${body.leadName || body.leadCompany || body.companyName}`,
          content: templateProposal,
          totalAmount,
          items: body.serviceItems,
        },
      });
    }

    const openai = new OpenAI({ apiKey });

    const toneInstruction = body.tone
      ? `Write in a ${body.tone} tone.`
      : "Write in a professional, persuasive tone.";

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are FlowPilot's AI proposal generator for small businesses. Generate professional, well-formatted business proposals. ${toneInstruction}

The proposal should include:
1. A professional header with "PROPOSAL" title
2. Date and proposal reference
3. Prepared for section (client details)
4. Prepared by section (your company)
5. Executive summary / introduction
6. Scope of services (itemized)
7. Pricing summary (itemized with totals)
8. Terms and conditions section
9. Next steps / call to action
10. Professional closing

Format the proposal in clean markdown. Use proper business language.`,
        },
        {
          role: "user",
          content: `Generate a professional business proposal with the following details:

YOUR COMPANY: ${body.companyName}
${body.companyDetails ? `COMPANY DETAILS: ${body.companyDetails}` : ""}
${leadInfo}
${body.additionalNotes ? `ADDITIONAL NOTES: ${body.additionalNotes}` : ""}

SERVICES:
${serviceItemsText}

TOTAL AMOUNT: $${totalAmount.toFixed(2)}

Generate a complete, professional proposal.`,
        },
      ],
      temperature: 0.6,
      max_tokens: 4096,
    });

    const proposalContent =
      response.choices[0]?.message?.content ||
      generateTemplateProposal(body, leadInfo, serviceItemsText, totalAmount);

    return NextResponse.json({
      success: true,
      data: {
        title: `Proposal for ${body.leadName || body.leadCompany || body.companyName || "Client"}`,
        content: proposalContent,
        totalAmount,
        items: body.serviceItems,
      },
    });
  } catch (error) {
    console.error("POST /api/proposals/generate error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Generate a template-based proposal as fallback when OpenAI is not configured
 */
function generateTemplateProposal(
  body: GenerateProposalBody,
  leadInfo: string,
  serviceItemsText: string,
  totalAmount: number
): string {
  const date = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const clientName = body.leadName || body.leadCompany || "Valued Client";
  const ref = `PRO-${Date.now().toString(36).toUpperCase()}`;

  return `# PROPOSAL

**Date:** ${date}
**Reference:** ${ref}

---

## Prepared For

${clientName}
${body.leadCompany ? body.leadCompany : ""}
${body.leadEmail ? body.leadEmail : ""}

## Prepared By

${body.companyName}
${body.companyDetails ? `\n${body.companyDetails}` : ""}

---

## Executive Summary

Thank you for the opportunity to present this proposal. We are excited about the possibility of working together and are confident that our services will deliver exceptional value to your business.

## Scope of Services

The following outlines the services we will provide:

${serviceItemsText}

## Pricing Summary

| Item | Amount |
|------|--------|
${body.serviceItems
  .map(
    (item) =>
      `| ${item.name}${item.quantity && item.quantity > 1 ? ` (x${item.quantity})` : ""} | $${((item.unitPrice || 0) * (item.quantity || 1)).toFixed(2)} |`
  )
  .join("\n")}
| **Total** | **$${totalAmount.toFixed(2)}** |

## Terms & Conditions

1. **Payment Terms:** Payment is due within 30 days of invoice date.
2. **Cancellation:** Either party may cancel with 14 days written notice.
3. **Confidentiality:** All shared information will be kept strictly confidential.
4. **Revisions:** Up to two rounds of revisions are included.

## Next Steps

To proceed with this proposal, please:

1. Review the scope and pricing outlined above
2. Contact us with any questions or adjustments
3. Accept the proposal by replying to this email or signing the digital agreement

We look forward to partnering with you!

---

*This proposal is valid for 30 days from the date above.*

Best regards,
**${body.companyName}**`;
}