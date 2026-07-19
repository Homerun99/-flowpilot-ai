import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature") || "";

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const { organizationId, planId } = session.metadata || {};
        if (!organizationId || !planId) {
          console.error("Missing metadata in checkout session");
          break;
        }

        const existingSub = await prisma.subscription.findUnique({ where: { organizationId } });
        if (existingSub) {
          // Update existing subscription
          await prisma.subscription.update({
            where: { organizationId },
            data: {
              stripeSubscriptionId: session.subscription as string,
              stripeCustomerId: session.customer as string,
              status: "active",
              currentPeriodStart: new Date(),
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
          });
        } else {
          // Create new subscription
          await prisma.subscription.create({
            data: {
              organizationId,
              planId,
              stripeSubscriptionId: session.subscription as string,
              stripeCustomerId: session.customer as string,
              status: "active",
              currentPeriodStart: new Date(),
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
          });
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription & { current_period_start?: number; current_period_end?: number };
        const sub = await prisma.subscription.findUnique({ where: { stripeSubscriptionId: subscription.id } });
        if (sub) {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: {
              status: subscription.status === "active" ? "active" : subscription.status === "past_due" ? "past_due" : "canceled",
              currentPeriodStart: subscription.current_period_start ? new Date(subscription.current_period_start * 1000) : undefined,
              currentPeriodEnd: subscription.current_period_end ? new Date(subscription.current_period_end * 1000) : undefined,
              cancelAtPeriodEnd: subscription.cancel_at_period_end,
            },
          });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const deletedSub = event.data.object as Stripe.Subscription;
        const existing = await prisma.subscription.findUnique({ where: { stripeSubscriptionId: deletedSub.id } });
        if (existing) {
          await prisma.subscription.update({
            where: { id: existing.id },
            data: { status: "canceled", cancelAtPeriodEnd: false },
          });
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as unknown as Record<string, unknown>;
        const subId = invoice.subscription;
        if (subId && typeof subId === "string") {
          const sub = await prisma.subscription.findUnique({ where: { stripeSubscriptionId: subId } });
          if (sub) {
            await prisma.subscription.update({
              where: { id: sub.id },
              data: { status: "active" },
            });
          }
        }
        break;
      }

      case "invoice.payment_failed": {
        const failedInvoice = event.data.object as unknown as Record<string, unknown>;
        const failedSubId = failedInvoice.subscription;
        if (failedSubId && typeof failedSubId === "string") {
          const sub = await prisma.subscription.findUnique({ where: { stripeSubscriptionId: failedSubId } });
          if (sub) {
            await prisma.subscription.update({
              where: { id: sub.id },
              data: { status: "past_due" },
            });
          }
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook handler error:", error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}