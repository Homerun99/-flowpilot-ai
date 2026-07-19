import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-06-24.dahlia",
  typescript: true,
});

export const PLANS = {
  starter: { priceId: process.env.STRIPE_STARTER_PRICE_ID || "price_starter", name: "Starter", monthly: 7900 },
  growth: { priceId: process.env.STRIPE_GROWTH_PRICE_ID || "price_growth", name: "Growth", monthly: 19900 },
  scale: { priceId: process.env.STRIPE_SCALE_PRICE_ID || "price_scale", name: "Scale", monthly: 49900 },
} as const;

export type PlanSlug = keyof typeof PLANS;

export function getPriceAmount(priceId: string): number {
  for (const plan of Object.values(PLANS)) {
    if (plan.priceId === priceId) return plan.monthly;
  }
  return 0;
}

export function getPlanByPriceId(priceId: string): PlanSlug | null {
  for (const [slug, plan] of Object.entries(PLANS)) {
    if (plan.priceId === priceId) return slug as PlanSlug;
  }
  return null;
}