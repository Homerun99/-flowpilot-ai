import { NextResponse } from "next/server";
import { getAllPrebuiltEmployees, getPrebuiltEmployee } from "@/lib/prebuilt-employees";

/**
 * GET /api/ai-employees/prebuilt
 *
 * Returns prebuilt AI employee templates for the "Create from template" UI.
 *
 * Query params:
 *   ?slug=phone-receptionist  → single template
 *   (no slug)                 → all templates
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const employee = getPrebuiltEmployee(slug);
      if (!employee) {
        return NextResponse.json(
          { success: false, error: `No prebuilt employee found with slug: ${slug}` },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: employee });
    }

    return NextResponse.json({ success: true, data: getAllPrebuiltEmployees() });
  } catch (error) {
    console.error("GET /api/ai-employees/prebuilt error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
