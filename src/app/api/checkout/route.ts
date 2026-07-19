import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Stripe from "stripe";
import { stripe, PLANS } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { priceId, organizationId, successUrl, cancelUrl } = body;

    if (!priceId || !organizationId) {
      return NextResponse.json({ success: false, error: "priceId and organizationId required" }, { status: 400 });
    }

    // Find or create the plan
    let plan = await prisma.plan.findFirst({ where: { isActive: true } });
    if (!plan) {
      // Create default plans if none exist
      plan = await prisma.plan.create({
        data: { name: "Starter", slug: "starter", priceMonthly: 79, maxAiEmployees: 2, maxTeamSeats: 1, maxWorkspaces: 1 },
      });
    }

    // Check for existing subscription
    const existingSub = await prisma.subscription.findUnique({ where: { organizationId } });

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: body.email,
      metadata: { organizationId, planId: plan.id },
      success_url: successUrl || `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/pricing`,
      ...(existingSub?.stripeCustomerId ? { customer: existingSub.stripeCustomerId } : {}),
    };

    const session = await stripe.checkout.sessions.create(sessionParams);

    return NextResponse.json({ success: true, data: { url: session.url, sessionId: session.id } });
  } catch (error) {
    console.error("POST /api/checkout error:", error);
    return NextResponse.json({ success: false, error: "Failed to create checkout session" }, { status: 500 });
  }
}