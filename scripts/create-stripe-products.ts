/**
 * Stripe Product Creation Script
 *
 * Creates the 3 subscription tiers (Starter, Growth, Scale) as products
 * with monthly recurring prices in Stripe.
 *
 * Usage:
 *   1. Set STRIPE_SECRET_KEY in .env.local
 *   2. Run: npm run stripe:create-products
 *
 * The script will output the Price IDs you need to add to your .env.local:
 *   STRIPE_STARTER_PRICE_ID=price_xxx
 *   STRIPE_GROWTH_PRICE_ID=price_xxx
 *   STRIPE_SCALE_PRICE_ID=price_xxx
 */

import Stripe from "stripe";

async function main() {
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey || apiKey.startsWith("sk_test_YOUR")) {
    console.error("\n❌ STRIPE_SECRET_KEY is not set or still using the placeholder.");
    console.error("\nTo fix:");
    console.error("  1. Go to https://dashboard.stripe.com/apikeys");
    console.error("  2. Copy your Secret Key (starts with sk_test_ or sk_live_)");
    console.error("  3. Add it to .env.local as STRIPE_SECRET_KEY=sk_test_...");
    console.error("  4. Re-run: npm run stripe:create-products\n");
    process.exit(1);
  }

  const stripe = new Stripe(apiKey, { apiVersion: "2025-03-31.basil" });

  console.log("🚀 Creating Stripe products and prices...\n");

  const tiers = [
    { name: "Starter", description: "For solo entrepreneurs and small teams", monthlyPrice: 7900, features: ["2 AI employees", "Basic automation", "1 workspace", "Lead tracking"] },
    { name: "Growth", description: "For growing teams ready to scale", monthlyPrice: 19900, features: ["10 AI employees", "Full automation", "5 team seats", "CRM & invoicing"] },
    { name: "Scale", description: "For established businesses", monthlyPrice: 49900, features: ["Unlimited AI employees", "Advanced automations", "25+ team seats", "Custom branding"] },
  ];

  const results: Array<{ name: string; priceId: string; productId: string }> = [];

  for (const tier of tiers) {
    console.log(`  Creating "${tier.name}" product...`);

    const product = await stripe.products.create({
      name: tier.name,
      description: tier.description,
      metadata: { tier: tier.name.toLowerCase() },
      marketing_features: tier.features.map((f) => ({ name: f })),
    });

    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: tier.monthlyPrice,
      currency: "usd",
      recurring: { interval: "month" },
      metadata: { tier: tier.name.toLowerCase() },
    });

    results.push({ name: tier.name, priceId: price.id, productId: product.id });
    console.log(`    ✅ Product: ${product.id} | Price: ${price.id} ($${(tier.monthlyPrice / 100).toFixed(2)}/mo)\n`);
  }

  console.log("═══════════════════════════════════════════════");
  console.log("✅ All products created successfully!");
  console.log("═══════════════════════════════════════════════\n");
  console.log("Add these to your .env.local:\n");
  for (const r of results) {
    const envKey = `STRIPE_${r.name.toUpperCase()}_PRICE_ID`;
    console.log(`  ${envKey}=${r.priceId}`);
  }
  console.log("\nAlso add the publishable key:");
  console.log("  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...");
  console.log("\nAnd set up the webhook secret:");
  console.log("  STRIPE_WEBHOOK_SECRET=whsec_...\n");
}

main().catch((e) => {
  console.error("\n❌ Failed:", e.message);
  console.error("Check your STRIPE_SECRET_KEY and network connection.");
  process.exit(1);
});