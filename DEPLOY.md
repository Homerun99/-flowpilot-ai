# FlowPilot AI — Deployment Guide

## Overview

FlowPilot AI is a Next.js 16 application using:
- **Next.js 16** (App Router + Turbopack)
- **Prisma 7** (PostgreSQL ORM)
- **Clerk** (Authentication)
- **Stripe** (Subscriptions)
- **OpenAI** (AI Features)
- **Uploadthing** (File Uploads)
- **Knock** (Notifications)

## Prerequisites

- Node.js 18+ (recommended: 20+)
- npm or bun
- A PostgreSQL database (Neon, Railway, Supabase, or AWS RDS)

---

## Step 1: Clone & Install

```bash
git clone <your-repo-url> flowpilot
cd flowpilot
npm install
```

## Step 2: Environment Variables

Copy the example env file and fill in each value:

```bash
cp .env.example .env.local
```

### 2a. Database (PostgreSQL)

Create a free database at [Neon](https://neon.tech) or your provider of choice:

1. Sign up at Neon → Create a project
2. Copy the connection string (starts with `postgresql://...`)
3. Set it as `DATABASE_URL` in `.env.local`

Then push the schema:
```bash
npx prisma db push
```

### 2b. Clerk (Authentication)

1. Go to [Clerk Dashboard](https://dashboard.clerk.com) → Create Application
2. Name: "FlowPilot AI"
3. Enable: Email/Password + Google OAuth
4. Copy values from the API Keys tab:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
5. (Optional) Set up webhook:
   - Clerk Dashboard → Webhooks → Add Endpoint
   - Endpoint URL: `https://your-domain.com/api/webhooks/clerk`
   - Events: `user.created`, `user.updated`, `organization.created`, `organizationMembership.created`
   - Copy the signing secret to `CLERK_WEBHOOK_SECRET`

### 2c. Stripe (Subscriptions)

1. Go to [Stripe Dashboard](https://dashboard.stripe.com) → Products
2. Create 3 subscription products:

| Product | Price | Interval |
|---------|-------|----------|
| Starter | $79/mo | Monthly |
| Growth | $199/mo | Monthly |
| Scale | $499/mo | Monthly |

3. For each product, click "Add pricing plan" → Recurring → Monthly
4. Copy the Price IDs (starts with `price_...`) to:
   - `STRIPE_STARTER_PRICE_ID`
   - `STRIPE_GROWTH_PRICE_ID`
   - `STRIPE_SCALE_PRICE_ID`
5. Copy your secret key from Developers → API Keys to `STRIPE_SECRET_KEY`
6. Copy your publishable key to `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
7. Set up webhook:
   - Stripe Dashboard → Developers → Webhooks → Add endpoint
   - Endpoint URL: `https://your-domain.com/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`
   - Copy the signing secret to `STRIPE_WEBHOOK_SECRET`

### 2d. OpenAI (AI Features)

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create a new API key
3. Set it as `OPENAI_API_KEY` in `.env.local`

### 2e. Uploadthing (File Uploads)

1. Go to [Uploadthing Dashboard](https://uploadthing.com/dashboard)
2. Create a new app
3. Copy the API key and App ID to `UPLOADTHING_SECRET` and `UPLOADTHING_APP_ID`

### 2f. Knock (Notifications)

1. Sign up at [Knock](https://knock.app)
2. Create a project
3. Copy the API keys to the `KNOCK_*` variables

---

## Step 3: Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# (Optional) Open Prisma Studio to view data
npx prisma studio
```

---

## Step 4: Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000` — you should see the landing page.

---

## Step 5: Deploy to Production

### Deploy to Vercel (Recommended)

1. Push your code to GitHub
2. Go to [Vercel](https://vercel.com) → Import repository
3. Set the following:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
4. Add all environment variables from `.env.example` in Vercel's dashboard
5. Deploy!

### Deploy to Railway

1. Push your code to GitHub
2. Go to [Railway](https://railway.app) → New Project → Deploy from GitHub repo
3. Add all environment variables
4. Railway provides PostgreSQL — add it as a plugin and the `DATABASE_URL` will be auto-injected

---

## Step 6: Post-Deployment

1. **Update Clerk webhook URLs** to point to your production domain
2. **Update Stripe webhook URLs** to point to your production domain
3. **Test sign-up flow** — create an account, verify the org is created
4. **Test subscription flow** — go to pricing, subscribe, verify webhook creates the subscription record
5. **Test AI features** — create an AI employee, verify OpenAI integration works

---

## Troubleshooting

### Build fails with "middleware" deprecation warning
The `middleware.ts` file convention is deprecated in Next.js 16. We use `proxy.ts` instead.

### Prisma generate fails
Ensure `prisma.config.ts` exists in the project root. The `url` field should NOT be in `schema.prisma` — it belongs in `prisma.config.ts`.

### Stripe checkout returns 500
Check `STRIPE_WEBHOOK_SECRET` is set correctly and the Price IDs match what's in Stripe.

### Clerk sign-in not working
Verify both `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` are set correctly.

### AI features not working
Check `OPENAI_API_KEY` is set. The app will fall back to rule-based analysis if OpenAI is not configured.
