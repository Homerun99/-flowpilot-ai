import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, data } = body;

    switch (type) {
      case "user.created": {
        const { id, email_addresses, first_name, last_name, image_url } = data;
        const primaryEmail = email_addresses?.[0]?.email_address;

        if (!primaryEmail) {
          return NextResponse.json({ error: "No email provided" }, { status: 400 });
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({ where: { clerkId: id } });
        if (existingUser) {
          return NextResponse.json({ received: true, user: existingUser });
        }

        // Create the user
        const user = await prisma.user.create({
          data: {
            clerkId: id,
            email: primaryEmail,
            firstName: first_name || null,
            lastName: last_name || null,
            avatarUrl: image_url || null,
          },
        });

        return NextResponse.json({ received: true, user });
      }

      case "user.updated": {
        const { id, email_addresses, first_name, last_name, image_url } = data;
        const primaryEmail = email_addresses?.[0]?.email_address;

        const user = await prisma.user.update({
          where: { clerkId: id },
          data: {
            email: primaryEmail,
            firstName: first_name || null,
            lastName: last_name || null,
            avatarUrl: image_url || null,
          },
        });

        return NextResponse.json({ received: true, user });
      }

      case "organization.created": {
        const { id, name, slug, image_url, created_by } = data;

        // Create the organization
        const org = await prisma.organization.create({
          data: {
            name,
            slug,
            logoUrl: image_url || null,
          },
        });

        // Find the user who created it
        if (created_by) {
          const user = await prisma.user.findUnique({ where: { clerkId: created_by } });
          if (user) {
            await prisma.orgMember.create({
              data: {
                role: "admin",
                organizationId: org.id,
                userId: user.id,
              },
            });

            // Create default workspace
            await prisma.workspace.create({
              data: {
                name: "Main Workspace",
                organizationId: org.id,
              },
            });
          }
        }

        return NextResponse.json({ received: true, org });
      }

      case "organizationMembership.created": {
        const { organization, public_user_data } = data;
        const clerkOrgId = organization?.id;
        const clerkUserId = public_user_data?.user_id;

        if (clerkOrgId && clerkUserId) {
          const org = await prisma.organization.findFirst({ where: { slug: organization.slug } });
          const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });

          if (org && user) {
            // Check if membership already exists
            const existing = await prisma.orgMember.findUnique({
              where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
            });
            if (!existing) {
              await prisma.orgMember.create({
                data: { role: "member", organizationId: org.id, userId: user.id },
              });
            }
          }
        }

        return NextResponse.json({ received: true });
      }

      default: {
        // Acknowledge other events
        return NextResponse.json({ received: true });
      }
    }
  } catch (error) {
    console.error("Clerk webhook error:", error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}